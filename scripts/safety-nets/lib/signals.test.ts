import { SIGNALS, signalByKey } from './signals';

describe('SIGNALS', () => {
  it('failedApi counts GraphQL errors but not dropped connections', () => {
    const { searchQuery } = signalByKey('failedApi');

    expect(searchQuery).toContain('@context.mpdxErrorType:graphql)');
    expect(searchQuery).not.toContain('graphql_network');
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
