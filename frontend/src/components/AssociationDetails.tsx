import { useEffect, useState } from 'react';
import type { AssociationSeasonDetailsResponse } from '@uefa-ranking/contracts';
import { getAssociationSeasonDetails } from '../api/client.js';
import { CompetitionDetailsTable } from './CompetitionDetailsTable.js';

type Props = { associationId: string; associationName: string; seasonId: string; panelId: string };

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unable to load association season details';
}

export function AssociationDetails({ associationId, associationName, seasonId, panelId }: Props) {
  const [detail, setDetail] = useState<AssociationSeasonDetailsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setDetail(null);
    setLoading(true);
    setError(null);
    getAssociationSeasonDetails(associationId, seasonId).then((response) => {
      if (!active) return;
      if (response.season.id !== seasonId || response.association.id !== associationId) {
        throw new Error('The server returned details for a different association or season');
      }
      setDetail(response);
      setLoading(false);
    }).catch((failure: unknown) => {
      if (!active) return;
      setError(errorMessage(failure));
      setLoading(false);
    });
    return () => { active = false; };
  }, [associationId, seasonId]);

  return (
    <section
      id={panelId}
      className="detail-panel"
      aria-busy={loading}
      aria-label={`${associationName} ${seasonId} competition details`}
    >
      {loading && <p role="status">Loading association details...</p>}
      {error && <p role="alert">{error}</p>}
      {detail && (
        <>
          <p>{detail.explanation}</p>
          {detail.dataStatus.mode === 'mock' && <p>Competition schedules and bonus placements are illustrative and may be incomplete.</p>}
          {detail.tables.map((table) => {
            const group = detail.groups.find(({ competition }) => competition.id === table.competition.id);
            return <CompetitionDetailsTable key={table.competition.id} table={table}
              subtotal={group ? { points: group.total, status: group.status } : undefined} />;
          })}
        </>
      )}
    </section>
  );
}
