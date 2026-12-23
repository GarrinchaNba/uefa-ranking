import { readFile } from 'node:fs/promises';
import { parse } from 'csv-parse/sync';
import type { DataStatus, RankingSnapshot } from '@uefa-ranking/contracts';
import type { RankingDataProvider } from './provider.js';

const seasonId = '2024-25';
const sourceFile = new URL('../../../data/matches/openfootball-2024-25.csv', import.meta.url);
const sourceBase = 'https://github.com/openfootball/champions-league/blob/abfaeddc2ee3d14f99ecc163c9ddb46cb4d67cef/2024-25/';
const competitions: RankingSnapshot['competitions'] = [
  { id: 'champions-league', name: 'UEFA Champions League' },
  { id: 'europa-league', name: 'UEFA Europa League' },
  { id: 'conference-league', name: 'UEFA Conference League' },
];
const fields = ['season', 'competition', 'phase', 'round', 'source_date', 'home_club',
  'home_association_label', 'away_club', 'away_association_label', 'home_score', 'away_score',
  'home_penalties', 'away_penalties', 'extra_time', 'result_status', 'source_url', 'source_line'];
const sourceNames: Record<string, string> = {
  'champions-league/main': 'cl.txt', 'champions-league/qualifying': 'clq.txt',
  'europa-league/main': 'el.txt', 'europa-league/qualifying': 'elq.txt',
  'conference-league/main': 'conf.txt', 'conference-league/qualifying': 'confq.txt',
};

function sourceClubId(name: string, label: string): string {
  return `openfootball-${Buffer.from(JSON.stringify([name, label])).toString('hex')}`;
}

export function historicalSnapshot(csv: string): RankingSnapshot {
  const rows: string[][] = parse(csv, { bom: true, skip_empty_lines: true });
  if (!rows.length || rows[0].length !== fields.length || rows[0].some((value, i) => value !== fields[i])) {
    throw new Error('Invalid historical match CSV header');
  }
  const clubs = new Map<string, RankingSnapshot['clubs'][number]>();
  const clubSeasons = new Map<string, RankingSnapshot['clubSeasons'][number]>();
  const participations = new Map<string, RankingSnapshot['participations'][number]>();
  const stages = new Map<string, RankingSnapshot['stages'][number]>();
  const games: RankingSnapshot['games'] = [];
  const ids = new Set<string>();

  for (const [index, values] of rows.slice(1).entries()) {
    if (values.length !== fields.length) throw new Error(`Invalid historical CSV row ${index + 2}`);
    const [season, competition, phase, round, date, home, homeAssociation, away, awayAssociation,
      homeScore, awayScore, , , , resultStatus, sourceUrl, sourceLine] = values;
    const comp = competitions.find((entry) => entry.id === competition);
    const sourceName = sourceUrl.startsWith(sourceBase) ? sourceUrl.slice(sourceBase.length) : '';
    if (season !== seasonId || !comp || !['main', 'qualifying'].includes(phase) || !round || !date
      || !home || !away || !/^[A-Z]{3}$/.test(homeAssociation) || !/^[A-Z]{3}$/.test(awayAssociation)
      || !/^\d+$/.test(homeScore) || !/^\d+$/.test(awayScore)
      || !Number.isSafeInteger(Number(homeScore)) || !Number.isSafeInteger(Number(awayScore))
      || !['reported', 'awarded'].includes(resultStatus)
      || sourceNames[`${competition}/${phase}`] !== sourceName || !/^[1-9]\d*$/.test(sourceLine)) {
      throw new Error(`Invalid historical CSV row ${index + 2}`);
    }
    const homeId = sourceClubId(home, homeAssociation);
    const awayId = sourceClubId(away, awayAssociation);
    if (homeId === awayId) throw new Error(`Identical clubs in historical CSV row ${index + 2}`);
    const gameId = `openfootball-${sourceName.slice(0, -4)}-${sourceLine}`;
    if (ids.has(gameId)) throw new Error(`Duplicate historical match ${gameId}`);
    ids.add(gameId);
    const stageId = `openfootball-${comp.id}-${Buffer.from(`${phase}:${round}`).toString('hex')}`;
    if (!stages.has(stageId)) stages.set(stageId, {
      id: stageId, seasonId, competitionId: comp.id, order: stages.size,
      group: 'unverified', label: round,
    });
    for (const [id, name] of [[homeId, home], [awayId, away]]) {
      clubs.set(id, { id, name });
      clubSeasons.set(id, {
        clubId: id, seasonId, associationId: null, leagueId: null, domesticPosition: null,
        participation: 'participated', points: null, status: 'missing', detailStatus: 'partial',
        provenance: 'source', sourceId: 'openfootball-2024-25',
      });
      participations.set(`${id}/${comp.id}`, { clubId: id, seasonId, competitionId: comp.id });
    }
    games.push({
      id: gameId, seasonId, competitionId: comp.id, stageId, homeClubId: homeId, awayClubId: awayId,
      status: resultStatus === 'reported' ? 'completed' : 'unknown',
      homeScore: resultStatus === 'reported' ? Number(homeScore) : null,
      awayScore: resultStatus === 'reported' ? Number(awayScore) : null,
    });
  }
  if (!games.length) throw new Error('Historical match CSV contains no observations');
  const seasons = Array.from({ length: 6 }, (_, index) => {
    const year = 2019 + index;
    const end = String((year + 1) % 100).padStart(2, '0');
    return { id: `${year}-${end}`, label: `${year}/${end}` };
  });
  return {
    activeSeasonId: seasonId, seasons, selectableSeasonIds: [seasonId],
    ruleSupport: seasons.map(({ id }) => ({
      seasonId: id, clubScoring: 'unsupported', associationScoring: 'unsupported',
      ranking: 'unsupported', sourceId: 'openfootball-2024-25',
    })),
    clubs: [...clubs.values()], clubSeasons: [...clubSeasons.values()],
    participations: [...participations.values()], stages: [...stages.values()], games,
    associations: [], leagues: [], competitions, clubAwards: [], associationAwards: [], associationSeasons: [],
    detailSchedules: [], detailGameSlots: [], detailAwardSlots: [], detailEliminations: [],
  };
}

export class HistoricalRankingDataProvider implements RankingDataProvider {
  readonly dataStatus: DataStatus = {
    mode: 'historical', quality: 'partial',
    source: 'Openfootball 2024/25 archive; non-official and unverified',
    lastSuccessfulUpdate: null,
  };

  async getActiveSeasonSnapshot(): Promise<RankingSnapshot> {
    return historicalSnapshot(await readFile(sourceFile, 'utf8'));
  }
}
