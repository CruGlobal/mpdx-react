import { ApolloError } from '@apollo/client';
import { GraphQLError } from 'graphql';
import { reportGraphQLError, reportNetworkError } from 'src/lib/dataDog';
import { suppressedErrorPatterns } from 'src/lib/error';
import { beforeSendSource, dataDogRumScript } from './_document.page';

interface RumEvent {
  type: string;
  view?: {
    url?: unknown;
    referrer?: unknown;
  };
  resource?: {
    url?: unknown;
  };
  error?: {
    message?: string;
    resource?: {
      url?: unknown;
    };
  };
}

interface RumEventContext {
  error?: unknown;
}

const operation = { operationName: 'ContactDetails' };

describe('dataDogRumScript', () => {
  it('is syntactically valid JavaScript', () => {
    // Function parses the script without executing it
    expect(() => new Function(dataDogRumScript)).not.toThrow();
  });

  describe('when run', () => {
    const init = jest.fn();

    beforeEach(() => {
      // The loader inserts the RUM agent before the page's first script
      document.head.appendChild(document.createElement('script'));
      window.DD_RUM = {
        onReady: (callback: () => void) => callback(),
        init,
      } as unknown as Window['DD_RUM'];
    });

    afterEach(() => {
      document.head.replaceChildren();
      delete (window as Partial<Window>).DD_RUM;
    });

    it('gives RUM a beforeSend that hides invite codes', () => {
      new Function(dataDogRumScript)();

      const event: RumEvent = {
        type: 'view',
        view: {
          url: 'https://mpdx.org/acceptInvite?orgId=org-1&orgInviteId=invite-1&inviteCode=test-invite-code',
          referrer: '',
        },
      };
      expect(init.mock.calls[0][0].beforeSend(event, {})).toBe(true);
      expect(event.view?.url).toBe(
        'https://mpdx.org/acceptInvite?orgId=org-1&orgInviteId=invite-1&inviteCode=[REDACTED]',
      );
    });
  });
});

describe('beforeSendSource', () => {
  // The RUM SDK receives source text, so evaluate it the way the browser will
  const beforeSend: (event: RumEvent, context?: RumEventContext) => boolean =
    new Function(`return ${beforeSendSource}`)();

  const errorEvent = (message: string): RumEvent => ({
    type: 'error',
    error: { message },
  });

  it.each(suppressedErrorPatterns)(
    'drops errors containing "%s"',
    (pattern) => {
      expect(
        beforeSend(errorEvent(`${pattern}; visit https://react.dev`)),
      ).toBe(false);
    },
  );

  it('keeps other errors', () => {
    expect(
      beforeSend(
        errorEvent("Cannot read properties of undefined (reading 'name')"),
      ),
    ).toBe(true);
  });

  it('keeps non-error events even when they match', () => {
    expect(
      beforeSend({
        type: 'view',
        error: { message: suppressedErrorPatterns[0] },
      }),
    ).toBe(true);
  });

  it('keeps error events with a missing error or message', () => {
    expect(beforeSend({ type: 'error' })).toBe(true);
    expect(beforeSend({ type: 'error', error: {} })).toBe(true);
  });

  it('drops GraphQL errors the error link already reported', () => {
    const graphQLError = new GraphQLError('SAA Error');
    reportGraphQLError(graphQLError, operation);

    expect(
      beforeSend(errorEvent('SAA Error'), {
        error: new ApolloError({ graphQLErrors: [graphQLError] }),
      }),
    ).toBe(false);
  });

  it('drops network errors the error link already reported', () => {
    const networkError = new Error('Failed to fetch');
    reportNetworkError(networkError, operation);

    expect(
      beforeSend(errorEvent('Failed to fetch'), {
        error: new ApolloError({ networkError }),
      }),
    ).toBe(false);
  });

  it('keeps GraphQL errors the error link did not report', () => {
    expect(
      beforeSend(errorEvent('Boom'), {
        error: new ApolloError({ graphQLErrors: [new GraphQLError('Boom')] }),
      }),
    ).toBe(true);
  });

  it('keeps unreported errors and errors without a context', () => {
    expect(
      beforeSend(errorEvent('Boom'), { error: new TypeError('Boom') }),
    ).toBe(true);
    expect(beforeSend(errorEvent('Boom'), {})).toBe(true);
    expect(beforeSend(errorEvent('Boom'))).toBe(true);
  });

  it('keeps errors whose graphQLErrors is not an array', () => {
    expect(
      beforeSend(errorEvent('Boom'), { error: { graphQLErrors: 'Boom' } }),
    ).toBe(true);
  });

  describe('invite codes', () => {
    const pageWithCode =
      'https://mpdx.org/acceptInvite?accountListId=list-1&accountInviteId=invite-1&inviteCode=test-invite-code';
    const pageRedacted =
      'https://mpdx.org/acceptInvite?accountListId=list-1&accountInviteId=invite-1&inviteCode=[REDACTED]';

    it.each([
      ['hides a raw code', pageWithCode, pageRedacted],
      [
        'hides a raw code that a # follows',
        'https://mpdx.org/acceptInvite?orgId=org-1&inviteCode=test-invite-code#top',
        'https://mpdx.org/acceptInvite?orgId=org-1&inviteCode=[REDACTED]#top',
      ],
      [
        'hides an empty code',
        'https://mpdx.org/acceptInvite?inviteCode=&orgId=org-1',
        'https://mpdx.org/acceptInvite?inviteCode=[REDACTED]&orgId=org-1',
      ],
      [
        'hides a code in a sign-in redirect, lower-case hex',
        'https://mpdx.org/login?redirect=%2facceptInvite%3finviteCode%3dtest-invite-code%26orgId%3dorg-1',
        'https://mpdx.org/login?redirect=%2facceptInvite%3finviteCode%3d[REDACTED]%26orgId%3dorg-1',
      ],
      [
        'hides a code encoded twice',
        'https://www.google-analytics.com/g/collect?dr=https%3A%2F%2Fmpdx.org%2Flogin%3Fredirect%3D%252FacceptInvite%253FinviteCode%253Dtest-invite-code%2526orgId%253Dorg-1&dt=x',
        'https://www.google-analytics.com/g/collect?dr=https%3A%2F%2Fmpdx.org%2Flogin%3Fredirect%3D%252FacceptInvite%253FinviteCode%253D[REDACTED]%2526orgId%253Dorg-1&dt=x',
      ],
      [
        'hides a raw code and one inside an encoded redirect',
        'https://mpdx.org/login?inviteCode=test-code-a&redirect=%2FacceptInvite%3FinviteCode%3Dtest-code-b%23top',
        'https://mpdx.org/login?inviteCode=[REDACTED]&redirect=%2FacceptInvite%3FinviteCode%3D[REDACTED]%23top',
      ],
      [
        'leaves an address with no invite code unchanged',
        'https://mpdx.org/acceptInvite?accountListId=list-1&accountInviteId=invite-1',
        'https://mpdx.org/acceptInvite?accountListId=list-1&accountInviteId=invite-1',
      ],
      [
        'leaves a code setting that is not an invite code unchanged',
        'https://mpdx.org/api/auth/callback/okta?code=abc&state=xyz',
        'https://mpdx.org/api/auth/callback/okta?code=abc&state=xyz',
      ],
    ])('%s', (_, address, expected) => {
      const event: RumEvent = { type: 'view', view: { url: address } };

      expect(beforeSend(event)).toBe(true);
      expect(event.view?.url).toBe(expected);
    });

    it('uses no regex lookbehind, which older Safari cannot parse', () => {
      expect(beforeSendSource).not.toContain('(?<');
    });

    it.each(['view', 'resource', 'action', 'long_task', 'vital', 'error'])(
      'hides codes in every address field of %s events',
      (type) => {
        const event: RumEvent = {
          type,
          view: { url: pageWithCode, referrer: pageWithCode },
          resource: { url: pageWithCode },
          error: { message: 'Boom', resource: { url: pageWithCode } },
        };

        expect(beforeSend(event)).toBe(true);
        expect(event).toEqual({
          type,
          view: { url: pageRedacted, referrer: pageRedacted },
          resource: { url: pageRedacted },
          error: { message: 'Boom', resource: { url: pageRedacted } },
        });
      },
    );

    it('leaves address fields that are null, numbers or missing alone', () => {
      const events: RumEvent[] = [
        { type: 'view' },
        { type: 'view', view: {} },
        { type: 'view', view: { url: null, referrer: 42 } },
        { type: 'action', view: { url: 'https://mpdx.org/' } },
        { type: 'resource', resource: { url: 7 } },
        { type: 'resource', view: { url: 'https://mpdx.org/' }, resource: {} },
        { type: 'error', error: { message: 'Boom', resource: { url: null } } },
        { type: 'error', error: { message: 'Boom', resource: {} } },
      ];

      events.forEach((event) => {
        const before = JSON.parse(JSON.stringify(event));
        expect(beforeSend(event)).toBe(true);
        // Strict, so a missing field does not come back as an undefined key
        expect(event).toStrictEqual(before);
      });
    });
  });
});
