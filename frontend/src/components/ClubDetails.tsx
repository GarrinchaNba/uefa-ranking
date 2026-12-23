import { useEffect, useState } from 'react';
import type { ClubSeasonDetailsResponse } from '@uefa-ranking/contracts';
import { getClubSeasonDetails } from '../api/client.js';
import { CompetitionDetailsTable } from './CompetitionDetailsTable.js';

type Props = { clubId: string; clubName: string; seasonId: string; panelId: string };

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unable to load club season details';
}

export function ClubDetails({ clubId, clubName, seasonId, panelId }: Props) {
  const [detail, setDetail] = useState<ClubSeasonDetailsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setDetail(null);
    setLoading(true);
    setError(null);
    getClubSeasonDetails(clubId, seasonId).then((response) => {
      if (!active) return;
      if (response.season.id !== seasonId || response.club.id !== clubId) {
        throw new Error('The server returned details for a different club or season');
      }
      setDetail(response);
      setLoading(false);
    }).catch((failure: unknown) => {
      if (!active) return;
      setError(errorMessage(failure));
      setLoading(false);
    });
    return () => { active = false; };
  }, [clubId, seasonId]);

  return (
    <section
      id={panelId}
      className="detail-panel"
      aria-busy={loading}
      aria-label={`${clubName} ${seasonId} season details`}
    >
      {loading && <p role="status">Loading season details...</p>}
      {error && <p role="alert">{error}</p>}
      {detail && (
        <>
          <p>{detail.explanation}</p>
          <p>
            Season points: {detail.total ?? 'Unavailable'}
            {detail.status === 'partial' ? ' (partial)' : ''}
          </p>
          {detail.dataStatus.mode === 'mock' && <p>Competition schedules and bonus placements are illustrative and may be incomplete.</p>}
          {detail.tables.map((table) => <CompetitionDetailsTable key={table.competition.id} table={table} />)}
        </>
      )}
    </section>
  );
}
