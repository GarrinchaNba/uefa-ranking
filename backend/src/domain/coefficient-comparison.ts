import { SeasonIdSchema } from '@uefa-ranking/contracts';
import { decimalToMilli } from './decimal.js';

type Measure = 'club-season' | 'association-season' | 'club-five-season' | 'association-five-season';

export type CoefficientObservation = {
  entityId: string;
  measure: Measure;
  periodStart: string;
  periodEnd: string;
  snapshot: string;
  value: string;
};

export type CoefficientReference = CoefficientObservation & {
  authority: 'uefa' | 'third-party';
  source: string;
  precision: 0 | 1 | 2 | 3;
};

export type CoefficientComparison =
  | { state: 'unavailable'; reason: string }
  | { state: 'incomparable'; reason: string }
  | { state: 'match' | 'different'; authority: CoefficientReference['authority']; source: string;
      precision: CoefficientReference['precision'] };

const DECIMAL = /^(0|[1-9]\d*)(\.\d{1,3})?$/;
const MEASURES: Measure[] = ['club-season', 'association-season', 'club-five-season', 'association-five-season'];

export function compareCoefficient(
  observation: CoefficientObservation | null,
  reference: CoefficientReference | null,
): CoefficientComparison {
  if (!observation || !reference) return { state: 'unavailable', reason: 'Observation or reference is unavailable' };
  const expectedSpan = observation.measure.endsWith('five-season') ? 4 : 0;
  const periodsValid = SeasonIdSchema.safeParse(observation.periodStart).success
    && SeasonIdSchema.safeParse(observation.periodEnd).success
    && Number(observation.periodEnd.slice(0, 4)) - Number(observation.periodStart.slice(0, 4)) === expectedSpan;
  if (!observation.entityId.trim() || !observation.snapshot.trim() || !reference.source.trim()
    || !periodsValid || !MEASURES.includes(observation.measure)
    || !['uefa', 'third-party'].includes(reference.authority)
    || !Number.isInteger(reference.precision)
    || reference.precision < 0 || reference.precision > 3
    || !DECIMAL.test(observation.value) || !DECIMAL.test(reference.value)) {
    return { state: 'incomparable', reason: 'Observation or reference metadata is invalid' };
  }
  if (observation.entityId !== reference.entityId || observation.measure !== reference.measure
    || observation.periodStart !== reference.periodStart || observation.periodEnd !== reference.periodEnd
    || observation.snapshot !== reference.snapshot) {
    return { state: 'incomparable', reason: 'Entity, measure, period or snapshot differs' };
  }
  const factor = 10n ** BigInt(3 - reference.precision);
  const observed = decimalToMilli(observation.value) / factor;
  const expected = decimalToMilli(reference.value) / factor;
  return {
    state: observed === expected ? 'match' : 'different',
    authority: reference.authority,
    source: reference.source,
    precision: reference.precision,
  };
}
