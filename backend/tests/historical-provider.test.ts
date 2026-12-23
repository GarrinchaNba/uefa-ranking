import { readFile } from 'node:fs/promises';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { RankingSnapshotSchema } from '@uefa-ranking/contracts';
import { createApp } from '../src/api/app.js';
import { HistoricalRankingDataProvider, historicalSnapshot } from '../src/providers/historical-provider.js';
import { selectProvider } from '../src/providers/select-provider.js';

describe('historical match provider', () => {
  it('uses the archived observations without treating them as ratified or inventing associations', async () => {
    const provider = new HistoricalRankingDataProvider();
    const snapshot = RankingSnapshotSchema.parse(await provider.getActiveSeasonSnapshot());
    expect(snapshot.games).toHaveLength(957);
    expect(snapshot.games.every((game) => game.status !== 'ratified')).toBe(true);
    expect(snapshot.games.filter((game) => game.status === 'unknown')).toHaveLength(2);
    expect(snapshot.games.find(({ id }) => id === 'openfootball-cl-12')).toMatchObject({
      homeScore: 0, awayScore: 3, status: 'completed',
    });
    expect(snapshot.clubSeasons.every((record) => record.associationId === null && record.points === null)).toBe(true);
    expect(snapshot.associations).toEqual([]);
  });

  it('exposes historical scores but leaves all coefficients and rankings unavailable', async () => {
    const app = createApp(new HistoricalRankingDataProvider());
    const seasons = await request(app).get('/api/v1/seasons').expect(200);
    expect(seasons.body).toMatchObject({ activeSeasonId: '2024-25', dataStatus: { mode: 'historical', quality: 'partial' } });
    const ranking = await request(app).get('/api/v1/club-rankings?seasonId=2024-25').expect(200);
    expect(ranking.body.provisional).toBe(false);
    expect(ranking.body.clubs.length).toBeGreaterThan(0);
    expect(ranking.body.clubs.every((club: { rank: unknown; coefficient: unknown }) =>
      club.rank === null && club.coefficient === null)).toBe(true);
    const youngBoys = ranking.body.clubs.find((club: { name: string }) => club.name === 'BSC Young Boys');
    expect(youngBoys).toBeDefined();
    const detail = await request(app).get(`/api/v1/clubs/${youngBoys.clubId}/season-details?seasonId=2024-25`).expect(200);
    expect(detail.body).toMatchObject({ status: 'missing', total: null });
    expect(detail.body.entries.some((entry: { game: { homeScore: number; awayScore: number } | null }) =>
      entry.game?.homeScore === 0 && entry.game?.awayScore === 3)).toBe(true);
    const associations = await request(app).get('/api/v1/association-rankings?seasonId=2024-25').expect(200);
    expect(associations.body.associations).toEqual([]);
  });

  it('rejects invalid archives and invalid modes without falling back', async () => {
    const csv = await readFile(new URL('../../data/matches/openfootball-2024-25.csv', import.meta.url), 'utf8');
    expect(() => historicalSnapshot(csv.replace('season,competition', 'wrong,competition'))).toThrow('header');
    expect(() => historicalSnapshot(csv.replace(',reported,', ',invalid,'))).toThrow('row');
    expect(selectProvider(undefined).dataStatus.mode).toBe('historical');
    expect(selectProvider('real').dataStatus.mode).toBe('historical');
    expect(selectProvider('fake').dataStatus.mode).toBe('mock');
    expect(() => selectProvider('live')).toThrow('Invalid UEFA_DATA_MODE');
  });
});
