import { HistoricalRankingDataProvider } from './historical-provider.js';
import { MockRankingDataProvider } from './mock-provider.js';
import type { RankingDataProvider } from './provider.js';

export function selectProvider(mode: string | undefined): RankingDataProvider {
  if (mode === undefined || mode === 'real') return new HistoricalRankingDataProvider();
  if (mode === 'fake') return new MockRankingDataProvider();
  throw new Error(`Invalid UEFA_DATA_MODE ${JSON.stringify(mode)}; use real or fake`);
}
