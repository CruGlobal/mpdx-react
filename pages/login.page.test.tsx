import { GetServerSidePropsContext } from 'next';
import { ThemeProvider } from '@mui/material/styles';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getSession, signIn } from 'next-auth/react';
import TestRouter from '__tests__/util/TestRouter';
import { GqlMockedProvider } from '__tests__/util/graphqlMocking';
import theme from 'src/theme';
import Login, { LoginProps, getServerSideProps } from './login.page';

process.env.HELPJUICE_KNOWLEDGE_BASE_URL = 'help.mpdx.org';
jest.mock('next-auth/react', () => ({
  getSession: jest.fn(),
  signIn: jest.fn(),
}));

interface GetServerSidePropsReturn {
  props: LoginProps;
  redirect: unknown;
}

interface ComponentsProps {
  props: LoginProps;
  mutationSpy?: () => void;
}

const Components = ({ props, mutationSpy }: ComponentsProps) => (
  <ThemeProvider theme={theme}>
    <TestRouter>
      <GqlMockedProvider onCall={mutationSpy}>
        <Login {...props} />
      </GqlMockedProvider>
    </TestRouter>
  </ThemeProvider>
);

describe('Login - OKTA', () => {
  const setHeaderMock = jest.fn();
  const context = {
    query: {
      accountListId: 'accountListId',
    },
    res: {
      setHeader: setHeaderMock,
    },
    req: {
      headers: {
        cookie: '',
      },
    },
  } as unknown as GetServerSidePropsContext;

  beforeEach(() => {
    setHeaderMock.mockClear();
  });

  describe('Active session', () => {
    beforeEach(() => {
      (getSession as jest.Mock).mockResolvedValue({
        apiToken: 'apiToken',
      });
    });

    it('should redirect user to account list page', async () => {
      const { props, redirect } = (await getServerSideProps(
        context,
      )) as GetServerSidePropsReturn;

      expect(props).toBeUndefined();
      expect(redirect).toEqual({
        destination: '/accountLists',
        permanent: false,
      });
    });

    it('should not redirect user to account list page if impersonate cookie present', async () => {
      context.req.headers.cookie =
        'mpdx-handoff.impersonate=11111;cookieTwo=valueTwo;';

      const { props, redirect } = (await getServerSideProps(
        context,
      )) as GetServerSidePropsReturn;

      expect(props).toEqual({
        immediateSignIn: false,
      });
      expect(redirect).toBeUndefined();
    });
  });

  describe('Inactive session', () => {
    beforeEach(() => {
      (getSession as jest.Mock).mockResolvedValue(null);
    });

    it('should pass down props and render login', async () => {
      const { props, redirect } = (await getServerSideProps(
        context,
      )) as GetServerSidePropsReturn;

      expect(props).toEqual({
        immediateSignIn: false,
      });
      expect(redirect).toBeUndefined();
    });

    it('should immediate sign in if cookie present', async () => {
      context.req.headers.cookie =
        'cookieOne=valueOne;mpdx-handoff.redirect-url=http://URL.org;cookieTwo=valueTwo;';
      const { props, redirect } = (await getServerSideProps(
        context,
      )) as GetServerSidePropsReturn;

      expect(props).toEqual({
        immediateSignIn: true,
      });
      expect(redirect).toBeUndefined();
      expect(setHeaderMock).toHaveBeenCalledWith(
        'Set-Cookie',
        `mpdx-handoff.redirect-url=; HttpOnly; path=/; Max-Age=0`,
      );

      const { getByTestId } = render(<Components props={props} />);

      await waitFor(() => expect(getByTestId('Loading')).toBeInTheDocument());
      expect(signIn).toHaveBeenCalledWith('okta');
    });

    it('calls signin() on button click', async () => {
      context.req.headers.cookie = '';
      const { props } = (await getServerSideProps(
        context,
      )) as GetServerSidePropsReturn;

      const { queryByTestId, getByRole } = render(<Components props={props} />);

      await waitFor(() =>
        expect(queryByTestId('Loading')).not.toBeInTheDocument(),
      );

      const loginButton = getByRole('button', { name: 'Sign In' });
      await waitFor(() => expect(loginButton).toBeInTheDocument());
      userEvent.click(loginButton);

      await waitFor(() => {
        expect(signIn).toHaveBeenCalledTimes(1);
        expect(signIn).toHaveBeenCalledWith('okta');
      });
    });

    it('should have correct href on help link', async () => {
      context.req.headers.cookie =
        'cookieOne=valueOne;mpdx-handoff.redirect-url=http://URL.org;';
      const { props } = (await getServerSideProps(
        context,
      )) as GetServerSidePropsReturn;

      const { getByRole } = render(<Components props={props} />);

      const findHelpLink = getByRole('link', {
        name: /find help/i,
      });
      await waitFor(() => {
        expect(findHelpLink).toHaveAttribute('href', 'help.mpdx.org');
      });
    });
  });

  describe('Active session, where to send the person', () => {
    const originalNextAuthUrl = process.env.NEXTAUTH_URL;

    const setNextAuthUrl = (value: string | undefined) => {
      if (value === undefined) {
        delete process.env.NEXTAUTH_URL;
      } else {
        process.env.NEXTAUTH_URL = value;
      }
    };

    const redirectFor = async (
      query: Record<string, string | string[]>,
      cookie = '',
    ) => {
      const result = (await getServerSideProps({
        query,
        res: { setHeader: jest.fn() },
        req: { headers: { cookie } },
      } as unknown as GetServerSidePropsContext)) as GetServerSidePropsReturn;
      return result.redirect;
    };

    const redirectTo = (destination: string) => ({
      destination,
      permanent: false,
    });

    beforeEach(() => {
      setNextAuthUrl('https://mpdx.org');
      (getSession as jest.Mock).mockResolvedValue({
        apiToken: 'apiToken',
      });
    });

    afterAll(() => {
      setNextAuthUrl(originalNextAuthUrl);
    });

    it('sends the person to a ?redirect= path with its query and hash', async () => {
      expect(
        await redirectFor({
          redirect: '/accountLists/abc/contacts?filters=%7B%7D#top',
        }),
      ).toEqual(redirectTo('/accountLists/abc/contacts?filters=%7B%7D#top'));
    });

    it('sends the person to the path of a full MPDX address', async () => {
      expect(
        await redirectFor({
          redirect: 'https://mpdx.org/accountLists/abc/contacts?filters=%7B%7D',
        }),
      ).toEqual(redirectTo('/accountLists/abc/contacts?filters=%7B%7D'));
    });

    it.each([
      'https://evil.example.com/path',
      '//evil.example.com',
      '/\\evil.example.com',
      'https://mpdx.org.evil.example.com/',
      'https://mpdx.org//evil.example.com',
      '/.//mpdx.org/contacts',
    ])(
      'sends the person to the account list for ?redirect=%j',
      async (redirect) => {
        expect(await redirectFor({ redirect })).toEqual(
          redirectTo('/accountLists'),
        );
      },
    );

    it('checks only the first of two ?redirect= values', async () => {
      expect(
        await redirectFor({
          redirect: ['/contacts', 'https://evil.example.com'],
        }),
      ).toEqual(redirectTo('/contacts'));
      expect(
        await redirectFor({
          redirect: ['https://evil.example.com', '/contacts'],
        }),
      ).toEqual(redirectTo('/accountLists'));
    });

    it('prefers a same-site redirect-url cookie over ?redirect=', async () => {
      expect(
        await redirectFor(
          { redirect: '/contacts' },
          'mpdx-handoff.redirect-url=/',
        ),
      ).toEqual(redirectTo('/'));
    });

    it.each([
      'https://evil.example.com',
      '//evil.example.com',
      'https://mpdx.org.evil.example.com/',
      '',
    ])(
      'ignores a redirect-url cookie of %j and uses ?redirect=',
      async (cookieValue) => {
        const cookie = `mpdx-handoff.redirect-url=${cookieValue};other=value`;

        expect(await redirectFor({ redirect: '/contacts' }, cookie)).toEqual(
          redirectTo('/contacts'),
        );
        expect(await redirectFor({}, cookie)).toEqual(
          redirectTo('/accountLists'),
        );
      },
    );

    it('reads NEXTAUTH_URL on each request', async () => {
      setNextAuthUrl('http://localhost:3000');

      expect(
        await redirectFor({ redirect: 'http://localhost:3000/contacts' }),
      ).toEqual(redirectTo('/contacts'));
      expect(
        await redirectFor({ redirect: 'https://mpdx.org/contacts' }),
      ).toEqual(redirectTo('/accountLists'));
    });

    it('reads a NEXTAUTH_URL with no scheme as https, like next-auth', async () => {
      setNextAuthUrl('mpdx.org');

      expect(
        await redirectFor({ redirect: 'https://mpdx.org/contacts' }),
      ).toEqual(redirectTo('/contacts'));
    });

    it('accepts only paths when NEXTAUTH_URL is not set', async () => {
      setNextAuthUrl(undefined);

      expect(await redirectFor({ redirect: '/contacts' })).toEqual(
        redirectTo('/contacts'),
      );
      expect(
        await redirectFor({ redirect: 'https://mpdx.org/contacts' }),
      ).toEqual(redirectTo('/accountLists'));
    });
  });

  it('renders create account help text', () => {
    const { getByText } = render(
      <Components
        props={{
          immediateSignIn: false,
        }}
      />,
    );

    expect(getByText(/Don't have an Okta account\?/)).toBeInTheDocument();
  });
});
