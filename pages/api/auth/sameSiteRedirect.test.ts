import { sameOriginUrl, sameSitePath } from './sameSiteRedirect';

const site = 'https://mpdx.org';

// Spellings that browsers or the URL parser turn into another host
const outsideAddresses = [
  'https://evil.example.com/path',
  'http://evil.example.com',
  'https://evil.example.com/?next=https://mpdx.org',
  '//evil.example.com',
  '/\\evil.example.com',
  '/\t/evil.example.com',
  '/\n/evil.example.com',
  '/\r/evil.example.com',
  'https://mpdx.org.evil.example.com/',
  'https://mpdx.org@evil.example.com/',
  'evil.example.com',
];

// Paths on this site that normalize to `//evil.example.com`, which leaves the site when sent as a
// bare path
const dotSegmentPaths = [
  '/.//evil.example.com',
  '/%2e//evil.example.com',
  '/%2E//evil.example.com',
  '/x/..//evil.example.com',
  '/x/%2e%2e//evil.example.com',
];

const notOnThisSite = [
  'http://mpdx.org/accountLists',
  'https://mpdx.org:8443/accountLists',
  'foo://mpdx.org/accountLists',
  'accountLists',
  'javascript:alert(1)',
  'data:text/html,hello',
  'blob:https://mpdx.org/0b0c5d6e',
  'file:///etc/passwd',
  'mailto:help@mpdx.org',
  'about:blank',
  '//[',
  'https://[',
  '',
  ' ',
];

describe('sameSitePath', () => {
  describe('when the site is https://mpdx.org', () => {
    it.each([
      [
        '/accountLists/abc/contacts?filters=%7B%7D#top',
        '/accountLists/abc/contacts?filters=%7B%7D#top',
      ],
      ['/', '/'],
      [
        'https://mpdx.org/accountLists/abc/contacts?filters=%7B%7D',
        '/accountLists/abc/contacts?filters=%7B%7D',
      ],
      [
        'https://mpdx.org/accountLists/abc/contacts?filters=%7B%22a%22%3A1%7D',
        '/accountLists/abc/contacts?filters=%7B%22a%22%3A1%7D',
      ],
      ['HTTPS://MPDX.ORG:443/contacts', '/contacts'],
      ['https://user:secret@mpdx.org/contacts', '/contacts'],
    ])('returns the path of %j as %j', (value, expected) => {
      expect(sameSitePath(value, site)).toBe(expected);
    });

    it.each([
      ['/accountLists/abc/con\ttacts?x=1', '/accountLists/abc/contacts?x=1'],
      ['/con\r\ntacts?x=1', '/contacts?x=1'],
      ['https://mpdx.org/account\tLists/abc?x=1', '/accountLists/abc?x=1'],
    ])(
      'returns the parsed path of %j, without tabs or line breaks',
      (value, expected) => {
        expect(sameSitePath(value, site)).toBe(expected);
      },
    );

    it.each([
      ['/contacts/é', '/contacts/%C3%A9'],
      ['/%5C%5Cevil.com', '/%5C%5Cevil.com'],
      ['/%2F%2Fevil.example.com', '/%2F%2Fevil.example.com'],
      ['/%5Cevil.example.com', '/%5Cevil.example.com'],
    ])('keeps %j as the encoded path %j on this site', (value, expected) => {
      expect(sameSitePath(value, site)).toBe(expected);
    });

    it.each([
      ...outsideAddresses,
      ...dotSegmentPaths,
      'https://mpdx.org//evil.example.com',
      'https://mpdx.org/\\evil.example.com',
      'https://mpdx.org/.//evil.example.com',
    ])('refuses %j, which leaves this site', (value) => {
      expect(sameSitePath(value, site)).toBeUndefined();
    });

    it.each([
      '/.//mpdx.org/contacts',
      'https://mpdx.org//mpdx.org/contacts',
      'https://mpdx.org/.//mpdx.org/contacts',
    ])(
      'refuses %j, whose path starts with // even though it lands back on this site',
      (value) => {
        expect(sameSitePath(value, site)).toBeUndefined();
      },
    );

    it.each([...notOnThisSite, 'contacts'])(
      'refuses %j, which is not a page on this site',
      (value) => {
        expect(sameSitePath(value, site)).toBeUndefined();
      },
    );

    it('returns undefined when there is no value', () => {
      expect(sameSitePath(undefined, site)).toBeUndefined();
    });
  });

  describe.each([
    'https://mpdx.org/',
    'https://mpdx.org/app/login',
    'mpdx.org',
    'mpdx.org/app/login',
  ])('when the site URL is %j', (siteUrl) => {
    it('uses only its scheme, host and port', () => {
      expect(sameSitePath('https://mpdx.org/contacts?x=1', siteUrl)).toBe(
        '/contacts?x=1',
      );
      expect(
        sameSitePath('https://mpdx.org.evil.example.com/contacts', siteUrl),
      ).toBeUndefined();
    });
  });

  describe('when the site is http://localhost:3000', () => {
    const localSite = 'http://localhost:3000';

    it('returns the path of an address on that site', () => {
      expect(sameSitePath('http://localhost:3000/contacts', localSite)).toBe(
        '/contacts',
      );
    });

    it.each([
      'http://localhost/contacts',
      'https://localhost:3000/contacts',
      'https://mpdx.org/contacts',
    ])('refuses %j, which is another site', (value) => {
      expect(sameSitePath(value, localSite)).toBeUndefined();
    });
  });

  describe('when the site URL has no scheme', () => {
    it('reads it as https, the way next-auth reads NEXTAUTH_URL', () => {
      expect(sameSitePath('https://mpdx.org/contacts', 'mpdx.org')).toBe(
        '/contacts',
      );
      expect(
        sameSitePath('https://localhost:3000/contacts', 'localhost:3000'),
      ).toBe('/contacts');
      expect(
        sameSitePath('http://mpdx.org/contacts', 'mpdx.org'),
      ).toBeUndefined();
    });
  });

  describe.each([
    undefined,
    '',
    'not a url',
    'about:blank',
    'HTTPS://MPDX.ORG',
  ])('when the site URL is %j, which has no usable address', (siteUrl) => {
    it.each(['/contacts?x=1#y', '/accountLists'])(
      'still returns the path %j',
      (value) => {
        expect(sameSitePath(value, siteUrl)).toBe(value);
      },
    );

    it('returns the parsed path, without tabs', () => {
      expect(sameSitePath('/con\ttacts', siteUrl)).toBe('/contacts');
    });

    it.each([
      'https://mpdx.org/contacts',
      'https://evil.example.com/contacts',
      '//evil.example.com',
      '/\\evil.example.com',
      '/\t/evil.example.com',
      '/.//evil.example.com',
      '/%2e//evil.example.com',
      '/x/..//evil.example.com',
      '/.//placeholder.invalid/x',
      'contacts',
      '',
    ])('refuses %j', (value) => {
      expect(sameSitePath(value, siteUrl)).toBeUndefined();
    });
  });
});

describe('sameOriginUrl', () => {
  describe('when baseUrl is https://mpdx.org', () => {
    it.each([
      'https://mpdx.org/accountLists?x=1',
      'https://mpdx.org/login?redirect=%2FaccountLists',
      'https://mpdx.org/login?redirect=https%3A%2F%2Fmpdx.org%2FaccountLists%2Fabc%2Fcontacts',
    ])('returns the address %j unchanged', (url) => {
      expect(sameOriginUrl(url, site)).toBe(url);
    });

    it.each([
      ['/accountLists/abc?x=1#y', 'https://mpdx.org/accountLists/abc?x=1#y'],
      ['/account\tLists', 'https://mpdx.org/accountLists'],
      [
        'https://mpdx.org/account\tLists?x=1',
        'https://mpdx.org/accountLists?x=1',
      ],
      ['HTTPS://MPDX.ORG:443/accountLists', 'https://mpdx.org/accountLists'],
    ])('returns %j as the parsed address %j on this site', (url, expected) => {
      expect(sameOriginUrl(url, site)).toBe(expected);
    });

    it.each(dotSegmentPaths)(
      'returns %j as a full address that stays on this site',
      (url) => {
        expect(sameOriginUrl(url, site)).toBe(
          'https://mpdx.org//evil.example.com',
        );
      },
    );

    it('keeps a username in an address on this site, which does not change the host', () => {
      expect(sameOriginUrl('https://user@mpdx.org/accountLists', site)).toBe(
        'https://user@mpdx.org/accountLists',
      );
    });

    it.each([...outsideAddresses, ...notOnThisSite])('refuses %j', (url) => {
      expect(sameOriginUrl(url, site)).toBeUndefined();
    });
  });

  describe.each(['https://mpdx.org/', 'https://mpdx.org/app/login'])(
    'when baseUrl is %j',
    (baseUrl) => {
      it('uses only its scheme, host and port', () => {
        expect(sameOriginUrl('https://mpdx.org/contacts', baseUrl)).toBe(
          'https://mpdx.org/contacts',
        );
        expect(sameOriginUrl('/contacts', baseUrl)).toBe(
          'https://mpdx.org/contacts',
        );
        expect(
          sameOriginUrl('https://mpdx.org.evil.example.com/', baseUrl),
        ).toBeUndefined();
      });
    },
  );

  describe('when baseUrl is http://localhost:3000', () => {
    const localBase = 'http://localhost:3000';

    it.each([
      [
        'http://localhost:3000/login?redirect=%2Fcontacts',
        'http://localhost:3000/login?redirect=%2Fcontacts',
      ],
      ['/contacts', 'http://localhost:3000/contacts'],
    ])('returns %j as %j', (url, expected) => {
      expect(sameOriginUrl(url, localBase)).toBe(expected);
    });

    it.each([
      'http://localhost/contacts',
      'https://localhost:3000/contacts',
      'https://mpdx.org/contacts',
    ])('refuses %j, which is another site', (url) => {
      expect(sameOriginUrl(url, localBase)).toBeUndefined();
    });
  });

  it.each(['not a url', '', 'mpdx.org'])(
    'refuses everything when baseUrl is %j, which does not parse',
    (baseUrl) => {
      expect(sameOriginUrl('/contacts', baseUrl)).toBeUndefined();
      expect(
        sameOriginUrl('https://mpdx.org/contacts', baseUrl),
      ).toBeUndefined();
    },
  );

  it.each([
    ['data:text/html,a', 'data:text/html,b'],
    ['javascript:alert(1)', 'about:blank'],
    ['blob:https://mpdx.org/0b0c5d6e', 'blob:https://mpdx.org/1a2b3c4d'],
  ])('refuses %j when baseUrl %j has no host of its own', (url, baseUrl) => {
    expect(sameOriginUrl(url, baseUrl)).toBeUndefined();
  });
});
