import { NextApiRequest, NextApiResponse } from 'next';
import NextAuth, { NextAuthOptions } from 'next-auth';
import OktaProvider from 'next-auth/providers/okta';
import rollbar, { isRollBarEnabled } from 'pages/api/utils/rollBar';
import {
  GetUserAccessDocument,
  GetUserAccessQuery,
  GetUserAccessQueryVariables,
} from 'src/components/Shared/MultiPageLayout/MultiPageMenu/MultiPageMenuItems.generated';
import makeSsrClient from 'src/lib/apollo/ssrClient';
import { isJwtExpired, setUserInfo } from './helpers';
import {
  OktaSignInDocument,
  OktaSignInMutation,
  OktaSignInMutationVariables,
} from './oktaSignIn.generated';

declare module 'next-auth' {
  interface Session {
    user: {
      name: string;
      email: string;
      admin: boolean;
      developer: boolean;
      apiToken: string;
      userID: string;
      impersonating?: boolean;
      impersonatorApiToken?: string;
      isImpersonatorDeveloper?: boolean;
    };
  }

  interface User {
    apiToken?: string;
    userID?: string;
    impersonating?: boolean;
    impersonatorApiToken?: string;
    isImpersonatorDeveloper?: boolean;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    admin: boolean;
    developer: boolean;
    apiToken: string;
    userID?: string;
    impersonating?: boolean;
    impersonatorApiToken?: string;
    isImpersonatorDeveloper?: boolean;
  }
}

const AUTH_PROVIDER = process.env.AUTH_PROVIDER,
  OKTA_CLIENT_ID = process.env.OKTA_CLIENT_ID,
  OKTA_CLIENT_SECRET = process.env.OKTA_CLIENT_SECRET,
  OKTA_ISSUER = process.env.OKTA_ISSUER;

if (AUTH_PROVIDER !== 'OKTA') {
  throw new Error('AUTH_PROVIDER environment variable needs to equal "OKTA"');
}

if (
  AUTH_PROVIDER === 'OKTA' &&
  (!OKTA_CLIENT_ID || !OKTA_CLIENT_SECRET || !OKTA_ISSUER)
) {
  throw new Error(
    'OKTA_CLIENT_ID, OKTA_CLIENT_SECRET or OKTA_ISSUER envs not defined',
  );
}

const providersArray: NextAuthOptions['providers'] = [];

if (AUTH_PROVIDER === 'OKTA') {
  providersArray.push(
    OktaProvider({
      clientId: OKTA_CLIENT_ID ?? '',
      clientSecret: OKTA_CLIENT_SECRET ?? '',
      issuer: OKTA_ISSUER ?? '',
      authorization: { params: { scope: 'openid email profile' } },
      token: { params: { scope: 'openid email profile' } },
      userinfo: { params: { scope: 'openid email profile' } },
    }),
  );
}

const Auth = (req: NextApiRequest, res: NextApiResponse): Promise<void> => {
  const options: NextAuthOptions = {
    providers: providersArray,
    secret: process.env.JWT_SECRET,
    callbacks: {
      signIn: async ({ user, account }) => {
        const access_token = account?.access_token;

        if (!access_token) {
          throw new Error(
            `${account?.provider} sign in failed to return an access_token`,
          );
        }

        const handleSettingUserInfo = async (
          access_token: string,
          userId: string,
        ) => {
          const { user: userInfo, cookies } = setUserInfo(
            access_token,
            userId,
            req.headers?.cookie,
          );
          user.apiToken = userInfo.apiToken;
          user.userID = userInfo.userID;
          user.impersonating = userInfo.impersonating;
          user.impersonatorApiToken = userInfo.impersonatorApiToken;
          user.isImpersonatorDeveloper = userInfo.isImpersonatorDeveloper;

          if (cookies) {
            res.setHeader('Set-Cookie', cookies);
          }
        };

        // An API token is not required for the oktaSignIn mutation
        const ssrClient = makeSsrClient(null);

        const { data } = await ssrClient.mutate<
          OktaSignInMutation,
          OktaSignInMutationVariables
        >({
          mutation: OktaSignInDocument,
          variables: {
            accessToken: access_token,
          },
        });
        if (data?.oktaSignIn?.token && data?.oktaSignIn?.user) {
          await handleSettingUserInfo(
            data.oktaSignIn.token,
            data.oktaSignIn.user.id,
          );
          return true;
        }
        throw new Error('oktaSignIn mutation failed to return a token');
      },
      jwt: async ({ token, user }) => {
        // Despite the type being User | AdapterUser, user is undefined during the "update" trigger
        if (user?.apiToken) {
          const ssrClient = makeSsrClient(user.apiToken);
          const { data } = await ssrClient.query<
            GetUserAccessQuery,
            GetUserAccessQueryVariables
          >({
            query: GetUserAccessDocument,
          });

          return {
            ...token,
            admin: data.user.admin,
            developer: data.user.developer,
            apiToken: user.apiToken,
            userID: user.userID,
            impersonating: user.impersonating,
            impersonatorApiToken: user.impersonatorApiToken,
            isImpersonatorDeveloper: user.isImpersonatorDeveloper,
          };
        } else {
          return token;
        }
      },
      session: ({ session, token }) => {
        const {
          admin,
          developer,
          apiToken,
          userID,
          impersonating,
          isImpersonatorDeveloper,
        } = token;

        // Check the expiration of the API token JWT without verifying its signature
        // Throwing an exception here will cause a redirect to the login page
        if (isJwtExpired(apiToken)) {
          throw new Error('Expired API token');
        }

        return {
          ...session,
          user: {
            ...session.user,
            admin,
            developer,
            apiToken,
            userID,
            impersonating,
            isImpersonatorDeveloper,
          },
        };
      },
      redirect({ url, baseUrl }) {
        if (url.startsWith(baseUrl)) {
          return url;
        }
        if (url === 'signOut' && AUTH_PROVIDER === 'OKTA') {
          return `https://signon.okta.com/login/signout?fromURI=${encodeURIComponent(
            process.env.OKTA_SIGNOUT_REDIRECT_URL ?? '',
          )}`;
        }
        if (url.startsWith('/')) {
          return new URL(url, baseUrl).toString();
        }
        return baseUrl;
      },
    },
    logger: {
      error(code, metadata) {
        const errorMsg: Error | string =
          metadata instanceof Error
            ? metadata
            : metadata?.error instanceof Error
              ? metadata?.error
              : code;
        const customData = { code, ...metadata };
        if (isRollBarEnabled) {
          rollbar.error(errorMsg, customData);
        } else {
          // eslint-disable-next-line no-console
          console.error('NextAuth error :', customData);
        }
      },
    },
  };
  return NextAuth(req, res, options);
};

export default Auth;
