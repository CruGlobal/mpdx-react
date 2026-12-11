import { beforeSendSource } from 'pages/_document.page';
import { suppressedErrorPatterns } from 'src/lib/error';

// MPDX-10483: Datadog RUM must never store a working invite code.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type RumEvent = Record<string, any>;

// The RUM SDK receives source text, so evaluate it the way the browser will
const beforeSend: (event: RumEvent, context?: unknown) => boolean =
  new Function(`return ${beforeSendSource}`)();

const code = 'secret-code-1';

// [address with the code, the same address as Datadog should store it]
const addresses: Array<[string, string]> = [
  [
    'https://mpdx.org/acceptInvite?accountListId=al-1&accountInviteId=inv-1&inviteCode=secret-code-1',
    'https://mpdx.org/acceptInvite?accountListId=al-1&accountInviteId=inv-1&inviteCode=[REDACTED]',
  ],
  [
    'https://mpdx.org/acceptInvite?inviteCode=secret-code-1&orgId=org-1&orgInviteId=inv-1',
    'https://mpdx.org/acceptInvite?inviteCode=[REDACTED]&orgId=org-1&orgInviteId=inv-1',
  ],
  [
    'https://mpdx.org/acceptInvite?orgId=org-1&inviteCode=secret-code-1#top',
    'https://mpdx.org/acceptInvite?orgId=org-1&inviteCode=[REDACTED]#top',
  ],
  [
    'https://mpdx.org/login?redirect=%2FacceptInvite%3FaccountListId%3Dal-1%26accountInviteId%3Dinv-1%26inviteCode%3Dsecret-code-1',
    'https://mpdx.org/login?redirect=%2FacceptInvite%3FaccountListId%3Dal-1%26accountInviteId%3Dinv-1%26inviteCode%3D[REDACTED]',
  ],
  [
    'https://mpdx.org/login?redirect=%2FacceptInvite%3FinviteCode%3Dsecret-code-1%26orgId%3Dorg-1',
    'https://mpdx.org/login?redirect=%2FacceptInvite%3FinviteCode%3D[REDACTED]%26orgId%3Dorg-1',
  ],
  [
    'https://mpdx.org/login?redirect=%2facceptInvite%3finviteCode%3dsecret-code-1%26orgId%3dorg-1',
    'https://mpdx.org/login?redirect=%2facceptInvite%3finviteCode%3d[REDACTED]%26orgId%3dorg-1',
  ],
  [
    'https://www.google-analytics.com/g/collect?v=2&dl=https%3A%2F%2Fmpdx.org%2FacceptInvite%3ForgId%3Dorg-1%26inviteCode%3Dsecret-code-1&dt=MPDX',
    'https://www.google-analytics.com/g/collect?v=2&dl=https%3A%2F%2Fmpdx.org%2FacceptInvite%3ForgId%3Dorg-1%26inviteCode%3D[REDACTED]&dt=MPDX',
  ],
  [
    'https://www.google-analytics.com/g/collect?dr=https%3A%2F%2Fmpdx.org%2Flogin%3Fredirect%3D%252FacceptInvite%253FinviteCode%253Dsecret-code-1%2526orgId%253Dorg-1&dt=x',
    'https://www.google-analytics.com/g/collect?dr=https%3A%2F%2Fmpdx.org%2Flogin%3Fredirect%3D%252FacceptInvite%253FinviteCode%253D[REDACTED]%2526orgId%253Dorg-1&dt=x',
  ],
];

const unchangedAddresses = [
  'https://mpdx.org/accountLists/al-1?redirect=x',
  'https://mpdx.org/acceptInvite?accountListId=al-1&accountInviteId=inv-1',
  // A look-alike setting that is not an invite code
  'https://mpdx.org/api/auth/callback/okta?code=abc123&state=s1',
];

const pageWithCode =
  'https://mpdx.org/acceptInvite?accountListId=al-1&accountInviteId=inv-1&inviteCode=secret-code-1';
const pageRedacted =
  'https://mpdx.org/acceptInvite?accountListId=al-1&accountInviteId=inv-1&inviteCode=[REDACTED]';

describe('MPDX-10483 invite codes in Datadog RUM', () => {
  describe('AC1: the page address shows the code as [REDACTED]', () => {
    it.each(addresses)('%s', (address, expected) => {
      const event: RumEvent = {
        type: 'view',
        view: { url: address, referrer: '' },
      };

      expect(beforeSend(event)).toBe(true);
      expect(event.view.url).toBe(expected);
      expect(event.view.url).not.toContain(code);
    });
  });

  it('AC2: the next page\'s "came from" address shows the code as [REDACTED]', () => {
    const event: RumEvent = {
      type: 'view',
      view: {
        url: 'https://mpdx.org/accountLists/al-1',
        referrer: pageWithCode,
      },
    };

    expect(beforeSend(event)).toBe(true);
    expect(event.view.referrer).toBe(pageRedacted);
    expect(event.view.url).toBe('https://mpdx.org/accountLists/al-1');
  });

  describe('AC3: request addresses show the code as [REDACTED]', () => {
    it.each(addresses)('%s', (address, expected) => {
      const event: RumEvent = {
        type: 'resource',
        view: { url: pageWithCode, referrer: '' },
        resource: { url: address, type: 'fetch' },
      };

      expect(beforeSend(event)).toBe(true);
      expect(event.resource.url).toBe(expected);
      expect(event.view.url).toBe(pageRedacted);
    });
  });

  it('AC4: the sign-in page address hides the code inside its come-back-to part', () => {
    // The same encoding the server-side sign-in redirect uses
    const signIn = `https://mpdx.org/login?redirect=${encodeURIComponent(
      '/acceptInvite?accountListId=al-1&accountInviteId=inv-1&inviteCode=secret-code-1',
    )}`;
    const event: RumEvent = {
      type: 'view',
      view: { url: signIn, referrer: '' },
    };

    expect(beforeSend(event)).toBe(true);
    expect(event.view.url).not.toContain(code);
    expect(event.view.url).toContain('inviteCode%3D[REDACTED]');
    expect(event.view.url).toContain('accountInviteId%3Dinv-1');
  });

  it('AC1, AC3: every code in one address is hidden, not just the first', () => {
    // A Google Analytics hit carries the page address and the address before it
    const hit =
      'https://www.google-analytics.com/g/collect?dl=https%3A%2F%2Fmpdx.org%2FacceptInvite%3FinviteCode%3Dsecret-code-1%26orgId%3Dorg-1&dr=https%3A%2F%2Fmpdx.org%2Flogin%3Fredirect%3D%252FacceptInvite%253FinviteCode%253Dsecret-code-2&dt=x';
    const event: RumEvent = {
      type: 'resource',
      view: { url: `${pageWithCode}&inviteCode=secret-code-2`, referrer: '' },
      resource: { url: hit },
    };

    expect(beforeSend(event)).toBe(true);
    expect(event.resource.url).toBe(
      'https://www.google-analytics.com/g/collect?dl=https%3A%2F%2Fmpdx.org%2FacceptInvite%3FinviteCode%3D[REDACTED]%26orgId%3Dorg-1&dr=https%3A%2F%2Fmpdx.org%2Flogin%3Fredirect%3D%252FacceptInvite%253FinviteCode%253D[REDACTED]&dt=x',
    );
    expect(event.view.url).toBe(`${pageRedacted}&inviteCode=[REDACTED]`);
  });

  describe('AC5: addresses with no code are unchanged', () => {
    it.each(unchangedAddresses)('%s', (address) => {
      const event: RumEvent = {
        type: 'resource',
        view: { url: address, referrer: address },
        resource: { url: address },
      };

      expect(beforeSend(event)).toBe(true);
      expect(event).toEqual({
        type: 'resource',
        view: { url: address, referrer: address },
        resource: { url: address },
      });
    });
  });

  describe('every event type gets the scrub', () => {
    it.each(['action', 'long_task', 'vital'])('%s events', (type) => {
      const event: RumEvent = { type, view: { url: pageWithCode } };

      expect(beforeSend(event)).toBe(true);
      expect(event.view.url).toBe(pageRedacted);
    });

    it('error events that are kept', () => {
      const event: RumEvent = {
        type: 'error',
        view: { url: pageWithCode, referrer: pageWithCode },
        error: { message: 'Boom', resource: { url: pageWithCode } },
      };

      expect(beforeSend(event)).toBe(true);
      expect(event.view.url).toBe(pageRedacted);
      expect(event.view.referrer).toBe(pageRedacted);
      expect(event.error.resource.url).toBe(pageRedacted);
    });
  });

  describe('AC6: error filtering is unchanged', () => {
    it('still drops an error Datadog drops today', () => {
      const event: RumEvent = {
        type: 'error',
        view: { url: pageWithCode },
        error: { message: `${suppressedErrorPatterns[0]} and more` },
      };

      expect(beforeSend(event)).toBe(false);
    });

    it('still keeps an error Datadog keeps today', () => {
      expect(
        beforeSend({ type: 'error', error: { message: 'Boom' } }, {}),
      ).toBe(true);
      expect(beforeSend({ type: 'error' })).toBe(true);
    });
  });

  it('events missing the address fields do not throw or gain fields', () => {
    const shapes: RumEvent[] = [
      { type: 'view' },
      { type: 'view', view: {} },
      { type: 'resource', view: { url: 'https://mpdx.org/' } },
      { type: 'error', error: { message: 'Boom' } },
      { type: 'action', view: { url: 'https://mpdx.org/', referrer: null } },
    ];

    shapes.forEach((shape) => {
      const event = JSON.parse(JSON.stringify(shape));
      expect(() => beforeSend(event)).not.toThrow();
      expect(event).toEqual(shape);
    });
  });

  it('runs in older browsers: no regex lookbehind in the browser script', () => {
    expect(beforeSendSource).not.toContain('(?<');
  });
});
