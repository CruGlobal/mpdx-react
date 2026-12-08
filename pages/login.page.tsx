import { GetServerSideProps } from 'next';
import Head from 'next/head';
import React, { ReactElement, useEffect } from 'react';
import SubjectIcon from '@mui/icons-material/Subject';
import { Button, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { getSession, signIn } from 'next-auth/react';
import { useTranslation } from 'react-i18next';
import { sameSitePath } from 'pages/api/auth/sameSiteRedirect';
import BaseLayout from 'src/components/Layouts/Basic';
import Loading from 'src/components/Loading';
import Welcome from 'src/components/Welcome';
import { extractCookie } from 'src/lib/extractCookie';
import { getAppName } from 'src/lib/getAppName';
import { getQueryParam } from 'src/lib/queryParam';

const SignUpBox = styled('div')(({ theme }) => ({
  marginBlock: theme.spacing(2),
}));

export interface LoginProps {
  immediateSignIn: boolean;
}

const OKTA_PROVIDER_ID = 'okta';

const Login = ({ immediateSignIn }: LoginProps): ReactElement => {
  const { t } = useTranslation();
  const appName = getAppName();

  const signInButtonText = t('Sign In');

  useEffect(() => {
    if (immediateSignIn) {
      signIn(OKTA_PROVIDER_ID);
    }
  }, []);

  const helpUrl =
    process.env.HELPJUICE_KNOWLEDGE_BASE_URL || process.env.HELPJUICE_ORIGIN;

  return (
    <>
      <Head>
        <title>{`${appName} | Home`}</title>
      </Head>
      {immediateSignIn && <Loading loading={true} />}
      <Welcome
        title={
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={process.env.NEXT_PUBLIC_MEDIA_LOGO}
            alt="logo"
            height={50}
          />
        }
        subtitle={`${appName} is fundraising software from Cru that helps you grow and maintain your ministry
  partners in a quick and easy way.`}
      >
        <Button
          id="sign-in-button"
          size="large"
          variant="contained"
          onClick={() => signIn(OKTA_PROVIDER_ID)}
          color="inherit"
        >
          {signInButtonText}
        </Button>
        {helpUrl && (
          <Button
            size="large"
            startIcon={<SubjectIcon />}
            href={helpUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: '#fff' }}
          >
            Find help
          </Button>
        )}
        <SignUpBox>
          <Typography>
            Don&apos;t have an Okta account?
            <br />
            Click the <strong>Sign in</strong> button above, then{' '}
            <strong>Sign up</strong>.
          </Typography>
        </SignUpBox>
      </Welcome>
    </>
  );
};

Login.layout = BaseLayout;

export const getServerSideProps: GetServerSideProps = async (context) => {
  const session = await getSession(context);

  const redirectCookie = extractCookie(
    context.req.headers?.cookie,
    'mpdx-handoff.redirect-url',
  );
  const impersonateCookie = !!extractCookie(
    context.req.headers?.cookie,
    'mpdx-handoff.impersonate',
  );
  const immediateSignIn = !!redirectCookie;

  if (immediateSignIn && !impersonateCookie) {
    context.res.setHeader(
      'Set-Cookie',
      `mpdx-handoff.redirect-url=; HttpOnly; path=/; Max-Age=0`,
    );
  }
  if (session && !impersonateCookie) {
    const siteUrl = process.env.NEXTAUTH_URL;
    const queryRedirectUrl = getQueryParam(context.query, 'redirect');
    return {
      redirect: {
        destination:
          sameSitePath(redirectCookie, siteUrl) ??
          sameSitePath(queryRedirectUrl, siteUrl) ??
          '/accountLists',
        permanent: false,
      },
    };
  }

  return {
    props: {
      immediateSignIn,
    },
  };
};

export default Login;
