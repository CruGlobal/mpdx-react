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
});
