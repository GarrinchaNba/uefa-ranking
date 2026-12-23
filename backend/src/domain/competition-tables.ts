import type { CompetitionTable, RankingSnapshot } from '@uefa-ranking/contracts';
import { scoreClubSeason } from './scoring.js';

type TableRow = CompetitionTable['rows'][number];
type TableEntry = TableRow['cells'][number]['entries'][number];

export function competitionTables(
  snapshot: RankingSnapshot,
  seasonId: string,
  clubIds: string[],
  scope: 'club' | 'association',
  coverageComplete = false,
  attributedEntries?: Map<string, TableEntry[]>,
): CompetitionTable[] {
  const allEntries = new Map(clubIds.map((id) => {
    const scored = scoreClubSeason(snapshot, id, seasonId).entries;
    if (!attributedEntries) return [id, scored];
    const attributed = attributedEntries.get(id) ?? [];
    const extraMatches = scored.filter((entry) => entry.kind === 'match'
      && !attributed.some((item) => item.game?.id === entry.game?.id))
      .map((entry): TableEntry => entry.status === 'awarded'
        ? { ...entry, status: 'unknown', points: null, label: 'Club-point attribution unavailable' } : entry);
    return [id, [...attributed, ...extraMatches]];
  }));
  return snapshot.competitions.map((competition) => {
    const schedule = snapshot.detailSchedules.find((item) =>
      item.seasonId === seasonId && item.competitionId === competition.id);
    const participating = clubIds.filter((clubId) => snapshot.participations.some((item) =>
      item.clubId === clubId && item.seasonId === seasonId && item.competitionId === competition.id)
      || (allEntries.get(clubId) ?? []).some((entry) => entry.competition.id === competition.id));
    const entrySlot = (entry: TableEntry) => entry.game
      ? snapshot.detailGameSlots.find(({ gameId }) => gameId === entry.game!.id)?.slotId
      : snapshot.detailAwardSlots.find(({ awardId }) => awardId === entry.id)?.slotId;
    const entries = participating.flatMap((id) =>
      (allEntries.get(id) ?? []).filter((entry) => entry.competition.id === competition.id));
    const unmapped = entries.some((entry) => !entrySlot(entry));
    const columns = [...(schedule?.columns ?? [])];
    if (unmapped) columns.push({ id: 'unmapped', short: '?', label: 'Unmapped entries', kind: 'adjustment' });
    const rows: TableRow[] = participating.map((clubId) => {
      const club = snapshot.clubs.find(({ id }) => id === clubId)!;
      const clubEntries = (allEntries.get(clubId) ?? []).filter((entry) => entry.competition.id === competition.id);
      const elimination = snapshot.detailEliminations.find((item) => item.clubId === clubId
        && item.seasonId === seasonId && item.competitionId === competition.id);
      const lastIndex = columns.findIndex(({ id }) => id === elimination?.lastSlotId);
      return {
        clubId, name: club.name,
        cells: columns.map((column, index) => {
          const matches = clubEntries.filter((entry) => (entrySlot(entry) ?? 'unmapped') === column.id);
          const state: TableRow['cells'][number]['state'] = matches.length
            ? matches.some((entry) => entry.status === 'unknown') ? 'unknown'
              : matches.some((entry) => entry.status === 'pending') ? 'pending'
                : matches.every((entry) => entry.status === 'inapplicable') ? 'inapplicable' : 'awarded'
            : elimination && lastIndex >= 0 && index > lastIndex && column.kind === 'match' ? 'eliminated' : 'unknown';
          return { slotId: column.id, state, entries: matches };
        }),
      };
    });
    const knownAbsence = (scope === 'association' ? coverageComplete : clubIds.length > 0) && clubIds.every((clubId) => {
      const record = snapshot.clubSeasons.find((item) => item.clubId === clubId && item.seasonId === seasonId);
      return record?.participation === 'did-not-participate'
        || (record?.participation === 'participated' && record.detailStatus === 'available');
    });
    return {
      competition, scheduleStatus: schedule ? 'available' : 'unavailable', columns, rows,
      emptyMessage: rows.length ? null : knownAbsence
        ? scope === 'club' ? 'The club did not play this competition.' : 'No clubs played this competition.'
        : 'Competition participation is unavailable.',
    };
  });
}
