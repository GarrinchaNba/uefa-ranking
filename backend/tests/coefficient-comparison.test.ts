import { describe, expect, it } from 'vitest';
import { compareCoefficient, type CoefficientReference } from '../src/domain/coefficient-comparison.js';

const reference: CoefficientReference = {
  entityId: 'example-club', measure: 'club-five-season',
  periodStart: '2019-20', periodEnd: '2023-24', snapshot: '2024-06-01',
  value: '12.345', authority: 'third-party', source: 'synthetic-reference', precision: 3,
};
const observation = {
  entityId: 'example-club', measure: 'club-five-season' as const,
  periodStart: '2019-20', periodEnd: '2023-24', snapshot: '2024-06-01', value: '12.345',
};

describe('coefficient comparison', () => {
  it('distinguishes a third-party match from UEFA verification and detects differences', () => {
    expect(compareCoefficient(observation, reference))
      .toEqual({ state: 'match', authority: 'third-party', source: 'synthetic-reference', precision: 3 });
    expect(compareCoefficient({ ...observation, value: '12.346' }, reference))
      .toEqual({ state: 'different', authority: 'third-party', source: 'synthetic-reference', precision: 3 });
    expect(compareCoefficient(observation, { ...reference, authority: 'uefa' }))
      .toMatchObject({ state: 'match', authority: 'uefa' });
  });

  it('requires an exact entity, measure, period and snapshot', () => {
    for (const change of [
      { entityId: 'other' }, { measure: 'club-season' as const },
      { periodStart: '2020-21' }, { periodEnd: '2024-25' }, { snapshot: '2024-06-02' },
    ]) {
      expect(compareCoefficient({ ...observation, ...change }, reference).state).toBe('incomparable');
    }
    expect(compareCoefficient(observation, null).state).toBe('unavailable');
    expect(compareCoefficient(null, reference).state).toBe('unavailable');
  });

  it('uses the reference precision without rounding and rejects malformed values', () => {
    expect(compareCoefficient({ ...observation, value: '12.349' }, { ...reference, precision: 2 }))
      .toMatchObject({ state: 'match', precision: 2 });
    expect(compareCoefficient({ ...observation, value: '12.350' }, { ...reference, precision: 2 }).state).toBe('different');
    expect(compareCoefficient({ ...observation, value: '12.0009' }, reference).state).toBe('incomparable');
    expect(compareCoefficient(observation, { ...reference, source: '' }).state).toBe('incomparable');
    expect(compareCoefficient({ ...observation, periodStart: '2020-21' },
      { ...reference, periodStart: '2020-21' }).state).toBe('incomparable');
  });
});
