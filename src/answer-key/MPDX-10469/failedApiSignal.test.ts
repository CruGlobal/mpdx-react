import { SIGNALS, signalByKey } from '../../../scripts/safety-nets/lib/signals';

const SCOPE = 'env:production service:mpdx-react @session.type:user';

describe('MPDX-10469 failed API calls signal', () => {
  it('counts GraphQL errors and 5xx responses exactly as the live monitor does', () => {
    expect(signalByKey('failedApi').searchQuery).toBe(
      `${SCOPE} ((@type:error @context.mpdxErrorType:graphql) OR (@type:resource @resource.status_code:>=500))`,
    );
  });

  it('does not count dropped connections', () => {
    expect(signalByKey('failedApi').searchQuery).not.toContain(
      'graphql_network',
    );
  });

  it('leaves the other signals unchanged', () => {
    const others = Object.fromEntries(
      SIGNALS.filter((signal) => signal.key !== 'failedApi').map((signal) => [
        signal.key,
        signal.searchQuery,
      ]),
    );
    expect(others).toEqual({
      errorImpact: `@type:error ${SCOPE} -@error.message:(*ydration* OR *server-rendered* OR *Script\\ error* OR *ResizeObserver*) -@error.type:AbortError`,
      frustration: `@type:action ${SCOPE} @action.frustration.type:(rage_click OR error_click)`,
      perf: `@type:view ${SCOPE}`,
    });
  });
});
