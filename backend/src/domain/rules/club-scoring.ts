import type { RankingSnapshot } from '@uefa-ranking/contracts';

export type ClubScoringRule = {
  id: string;
  sourceId: string;
  support: 'verified' | 'provisional';
  pointsForWin: string;
  pointsForDraw: string;
  pointsForLoss: string;
  excludedStageGroups: readonly string[];
};

const verifiedRules: Record<string, Omit<ClubScoringRule, 'sourceId' | 'support'>> = {
  '2021-22': {
    id: 'club-match-points-2021-22',
    pointsForWin: '2',
    pointsForDraw: '1',
    pointsForLoss: '0',
    excludedStageGroups: ['qualifying', 'knockout-play-off', 'knockout-phase-play-off'],
  },
  '2023-24': {
    id: 'club-match-points-2023-24',
    pointsForWin: '2',
    pointsForDraw: '1',
    pointsForLoss: '0',
    excludedStageGroups: ['qualifying', 'knockout-play-off', 'knockout-phase-play-off'],
  },
  '2026-27': {
    id: 'club-match-points-2026-27',
    pointsForWin: '2',
    pointsForDraw: '1',
    pointsForLoss: '0',
    excludedStageGroups: ['qualifying', 'knockout-play-off', 'knockout-phase-play-off'],
  },
};

// FIXME(T131): These match-point mappings are inferred from the same-format
// neighbouring seasons; bonus schedules, exceptions and tie-breaks are not inferred.
const provisionalRuleSeasons: Record<string, string> = {
  '2022-23': '2021-22',
  '2025-26': '2026-27',
};

export function getClubScoringRule(
  snapshot: RankingSnapshot,
  seasonId: string,
): ClubScoringRule | null {
  const support = snapshot.ruleSupport.find((entry) => entry.seasonId === seasonId);
  if (support?.clubScoring === 'verified') {
    const rule = verifiedRules[seasonId];
    return rule ? { ...rule, sourceId: support.sourceId, support: 'verified' } : null;
  }
  if (support?.clubScoring === 'provisional') {
    const baseSeason = provisionalRuleSeasons[seasonId];
    const rule = verifiedRules[baseSeason];
    return rule ? { ...rule, id: `club-match-points-${seasonId}-provisional`,
      sourceId: support.sourceId, support: 'provisional' } : null;
  }
  return null;
}
