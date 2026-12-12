import { SIGNALS, signalByKey } from './signals';

describe('SIGNALS', () => {
  it('errorImpact leaves out React hydration messages, including "hydrating"', () => {
    expect(signalByKey('errorImpact').searchQuery).toBe(
      '@type:error env:production service:mpdx-react @session.type:user -@error.message:(*ydration* OR *ydrating* OR *server-rendered* OR *Script\\ error* OR *ResizeObserver*) -@error.type:AbortError',
    );
  });

  it('failedApi counts GraphQL errors but not dropped connections', () => {
    expect(signalByKey('failedApi').searchQuery).toBe(
      'env:production service:mpdx-react @session.type:user ((@type:error @context.mpdxErrorType:graphql) OR (@type:resource @resource.status_code:>=500))',
    );
  });

  it.each(SIGNALS.map((signal) => [signal.key, signal] as const))(
    '%s caps recalibration above its floor',
    (_key, signal) => {
      expect(signal.thresholdConfig.maxCritical).toBeGreaterThan(
        signal.thresholdConfig.minCritical,
      );
    },
  );
});
