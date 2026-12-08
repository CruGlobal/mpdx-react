// The real next-auth pulls in ESM-only dependencies that Jest cannot load, and the guards run
// before either export is used
jest.mock('next-auth', () => jest.fn());
jest.mock('next-auth/providers/okta', () => jest.fn(() => ({ id: 'okta' })));

describe('NextAuth startup guards', () => {
  const originalEnv = process.env;

  const loadAuth = () => {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    require('./[...nextauth].page');
  };

  beforeEach(() => {
    jest.resetModules();
    process.env = {
      ...originalEnv,
      AUTH_PROVIDER: 'OKTA',
      OKTA_CLIENT_ID: 'okta-client-id',
      OKTA_CLIENT_SECRET: 'okta-client-secret',
      OKTA_ISSUER: 'https://example.okta.com',
    };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('loads when AUTH_PROVIDER is OKTA and the Okta envs are set', () => {
    expect(loadAuth).not.toThrow();
  });

  it.each(['API_OAUTH', 'okta', '', undefined])(
    'throws when AUTH_PROVIDER is %p',
    (authProvider) => {
      process.env.AUTH_PROVIDER = authProvider;

      expect(loadAuth).toThrow(
        'AUTH_PROVIDER environment variable needs to equal "OKTA"',
      );
    },
  );

  it.each(['OKTA_CLIENT_ID', 'OKTA_CLIENT_SECRET', 'OKTA_ISSUER'])(
    'throws when %s is missing',
    (envName) => {
      delete process.env[envName];

      expect(loadAuth).toThrow(
        'OKTA_CLIENT_ID, OKTA_CLIENT_SECRET or OKTA_ISSUER envs not defined',
      );
    },
  );

  describe('options', () => {
    const getOptions = () => {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { default: Auth } = require('./[...nextauth].page');
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const NextAuth = require('next-auth') as jest.Mock;
      Auth({}, {});
      return NextAuth.mock.calls[0][2];
    };

    it('configures only the Okta provider', () => {
      expect(getOptions().providers).toEqual([{ id: 'okta' }]);
    });

    it('sends sign out to the Okta sign-out URL', () => {
      process.env.OKTA_SIGNOUT_REDIRECT_URL = 'https://mpdx.org/login';

      expect(
        getOptions().callbacks.redirect({
          url: 'signOut',
          baseUrl: 'https://mpdx.org',
        }),
      ).toBe(
        'https://signon.okta.com/login/signout?fromURI=https%3A%2F%2Fmpdx.org%2Flogin',
      );
    });

    describe('redirect after sign-in', () => {
      const redirect = (url: string, baseUrl = 'https://mpdx.org') =>
        getOptions().callbacks.redirect({ url, baseUrl });

      it('returns an address on this site', () => {
        expect(redirect('https://mpdx.org/login?redirect=%2Fcontacts')).toBe(
          'https://mpdx.org/login?redirect=%2Fcontacts',
        );
      });

      it('joins a path to baseUrl', () => {
        expect(redirect('/accountLists/abc?x=1#y')).toBe(
          'https://mpdx.org/accountLists/abc?x=1#y',
        );
      });

      it.each([
        'https://mpdx.org.evil.example.com/',
        'https://mpdx.org@evil.example.com/',
        '//evil.example.com',
        '/\\evil.example.com',
        'https://mpdx.org:8443/accountLists',
        '//[',
        '',
      ])('returns baseUrl for %j', (url) => {
        expect(redirect(url)).toBe('https://mpdx.org');
      });

      it('compares against the baseUrl it is given', () => {
        expect(
          redirect('http://localhost:3000/login', 'http://localhost:3000'),
        ).toBe('http://localhost:3000/login');
        expect(
          redirect('https://mpdx.org/login', 'http://localhost:3000'),
        ).toBe('http://localhost:3000');
      });
    });
  });
});
