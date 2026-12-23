import { Fragment, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ClubRankingResponse, SeasonsResponse } from '@uefa-ranking/contracts';
import { getClubRanking, getSeasons } from '../api/client.js';
import { ClubDetails } from './ClubDetails.js';
import { DataStatus } from './DataStatus.js';
import { RankMovement } from './RankMovement.js';
import { activateRow, isRowAction } from './row-interaction.js';

type SortState = { seasonId: string; direction: 'asc' | 'desc' } | null;
type Props = {
  availableSeasons?: SeasonsResponse;
  selectedSeasonId?: string;
  onSelectedSeasonChange?: (seasonId: string) => void;
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unable to load club rankings';
}

function contributionOrder(left: string | null, right: string | null, direction: 'asc' | 'desc'): number {
  if (left === null || right === null) return left === right ? 0 : left === null ? 1 : -1;
  const toMilli = (value: string) => {
    const [whole, fraction = ''] = value.split('.');
    return BigInt(whole) * 1000n + BigInt((fraction + '000').slice(0, 3));
  };
  const a = toMilli(left);
  const b = toMilli(right);
  return (a < b ? -1 : a > b ? 1 : 0) * (direction === 'asc' ? 1 : -1);
}

type ClubRow = ClubRankingResponse['clubs'][number];

function AssociationAssumption({ club }: { club: ClubRow }) {
  const assumption = club.assumptions.find(({ code }) => code === 'missing-or-partial-association-coefficient');
  const id = useId();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pinned, setPinned] = useState(false);
  const anchor = useRef<HTMLSpanElement>(null);
  const tooltip = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ left: 8, top: 8 });
  const open = !!assumption && (hovered || focused || pinned);
  useLayoutEffect(() => {
    if (!open) return undefined;
    const update = () => {
      if (!anchor.current || !tooltip.current) return;
      const rect = anchor.current.getBoundingClientRect();
      const box = tooltip.current.getBoundingClientRect();
      const left = Math.max(8, Math.min(rect.left, window.innerWidth - box.width - 8));
      const top = rect.bottom + 8 + box.height <= window.innerHeight
        ? rect.bottom + 8 : Math.max(8, rect.top - box.height - 8);
      setPosition({ left, top });
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open]);
  if (!assumption) return <span className="coefficient-value">{club.coefficient ?? 'Unavailable'}</span>;
  return (
    <>
      <span
        ref={anchor}
        className="coefficient-value assumption-indicator"
        data-row-ignore
        role="button"
        tabIndex={0}
        aria-label={`${club.coefficient ?? 'Unavailable'}, association coefficient assumption for ${club.name}`}
        aria-describedby={open ? id : undefined}
        onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHovered(true); }}
        onPointerLeave={(event) => { if (event.pointerType === 'mouse') setHovered(false); }}
        onFocus={() => setFocused(true)}
        onBlur={() => { setFocused(false); setPinned(false); }}
        onClick={(event) => {
          event.stopPropagation();
          if (pinned) {
            setHovered(false);
            setFocused(false);
            setPinned(false);
          } else {
            setPinned(true);
          }
        }}
        onKeyDown={(event) => {
          event.stopPropagation();
          if (event.key === 'Escape') {
            setHovered(false);
            setFocused(false);
            setPinned(false);
          } else if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            setPinned((value) => !value);
          }
        }}
      >{club.coefficient ?? 'Unavailable'}*</span>
      {open && createPortal(<div ref={tooltip} id={id} role="tooltip" className="assumption-tooltip"
        style={{ left: position.left, top: position.top }}>
        {assumption.message} Missing values use zero; known partial values use their reported fixture value.
      </div>, document.body)}
    </>
  );
}

function visibleReasons(club: ClubRow): string[] {
  return [
    ...club.reasons,
    ...club.assumptions
      .filter(({ code }) => code !== 'missing-or-partial-association-coefficient' && code !== 'partial-club-total')
      .map(({ message }) => message),
  ];
}

export function ClubRanking({ availableSeasons, selectedSeasonId, onSelectedSeasonChange }: Props) {
  const [loadedSeasons, setLoadedSeasons] = useState<SeasonsResponse | null>(null);
  const [localSeasonId, setLocalSeasonId] = useState('');
  const seasons = availableSeasons ?? loadedSeasons;
  const seasonId = selectedSeasonId ?? localSeasonId;
  const chooseSeason = (id: string) => {
    setLocalSeasonId(id);
    onSelectedSeasonChange?.(id);
  };
  const [ranking, setRanking] = useState<ClubRankingResponse | null>(null);
  const [sort, setSort] = useState<SortState>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const toggle = (id: string) => setExpanded((current) => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  useEffect(() => {
    let active = true;
    if (availableSeasons) return undefined;
    getSeasons().then((response) => {
      if (!active) return;
      setLoadedSeasons(response);
      if (selectedSeasonId === undefined) setLocalSeasonId(response.activeSeasonId);
    }).catch((failure: unknown) => {
      if (!active) return;
      setError(errorMessage(failure));
      setLoading(false);
    });
    return () => { active = false; };
  }, [availableSeasons, selectedSeasonId]);

  useEffect(() => {
    if (!seasonId) return;
    let active = true;
    setLoading(true);
    setError(null);
    setRanking(null);
    setSort(null);
    setExpanded(new Set());
    getClubRanking(seasonId).then((response) => {
      if (!active) return;
      if (response.season.id !== seasonId) throw new Error('The server returned a different ranking period');
      setRanking(response);
      setLoading(false);
    }).catch((failure: unknown) => {
      if (!active) return;
      setError(errorMessage(failure));
      setLoading(false);
    });
    return () => { active = false; };
  }, [seasonId]);

  const rows = useMemo(() => {
    if (!ranking) return [];
    if (!sort) return ranking.clubs;
    const index = ranking.seasons.findIndex((season) => season.id === sort.seasonId);
    return [...ranking.clubs].sort((left, right) =>
      contributionOrder(left.contributions[index]?.points ?? null, right.contributions[index]?.points ?? null, sort.direction)
      || left.name.localeCompare(right.name) || left.clubId.localeCompare(right.clubId));
  }, [ranking, sort]);

  const status = ranking?.dataStatus ?? seasons?.dataStatus;
  const partialClubNote = rows.flatMap(({ assumptions }) => assumptions)
    .find(({ code }) => code === 'partial-club-total')?.message;
  return (
    <section aria-labelledby="club-ranking-heading" aria-busy={loading} className="ranking-section space-y-4">
      <h2 id="club-ranking-heading" className="text-xl font-semibold">Global club ranking</h2>
      <p className="ranking-intro">Five-season club coefficients, with the applicable association minimum shown separately.</p>
      <DataStatus dataStatus={status} />
      {loading && <DataStatus loading />}
      {error && <DataStatus error={error} />}
      {seasons && (
        <label className="season-picker">
          Season
          <select value={seasonId} onChange={(event) => {
            setRanking(null);
            chooseSeason(event.target.value);
          }}>
            {seasons.seasons.map((season) => <option key={season.id} value={season.id}>{season.label}</option>)}
          </select>
        </label>
      )}
      {ranking && (
        <>
          <p role="status" className="ranking-note">{ranking.explanation}</p>
          {ranking.provisional && <p className="ranking-note"><strong>Provisional:</strong> current-season rolling ranking, not UEFA's fixed seeding ranking.</p>}
          {rows.length === 0 ? <p>No eligible clubs in this five-season period.</p> : (
            <>
            <div className="mobile-sort-controls" aria-label="Sort club ranking">
              <label>
                Sort by season contribution
                <select
                  aria-label="Sort by season contribution"
                  value={sort?.seasonId ?? ranking.seasons[4].id}
                  onChange={(event) => setSort({ seasonId: event.target.value, direction: 'desc' })}
                >
                  {ranking.seasons.map((season) => <option key={season.id} value={season.id}>{season.label}</option>)}
                </select>
              </label>
              <button
                type="button"
                aria-label={`Sort ${sort?.direction === 'asc' ? 'descending' : 'ascending'}`}
                onClick={() => setSort((current) => ({
                  seasonId: current?.seasonId ?? ranking.seasons[4].id,
                  direction: current?.direction === 'asc' ? 'desc' : 'asc',
                }))}
              >
                {sort?.direction === 'asc' ? 'Ascending' : 'Descending'}
              </button>
            </div>
            {partialClubNote && <p className="ranking-note">{partialClubNote}</p>}
            <div className="table-scroll">
              <table className="ranking-table">
                <caption className="text-left font-semibold">
                  Club coefficients, {ranking.seasons[0].label}–{ranking.season.label}
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Rank</th>
                    <th scope="col">Movement</th>
                    <th scope="col">Club</th>
                    <th scope="col">Association</th>
                    {ranking.seasons.map((season) => {
                      const activeSort = sort?.seasonId === season.id;
                      return (
                        <th key={season.id} scope="col" aria-sort={activeSort ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'}>
                          <button type="button" className="underline" onClick={() => setSort({
                            seasonId: season.id,
                            direction: activeSort && sort.direction === 'desc' ? 'asc' : 'desc',
                          })}>
                            {season.label} contribution{activeSort ? (sort.direction === 'asc' ? ' ascending' : ' descending') : ''}
                          </button>
                        </th>
                      );
                    })}
                    <th scope="col">Club sum</th>
                    <th scope="col">Association minimum</th>
                    <th scope="col">Final coefficient</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((club) => (
                    <Fragment key={club.clubId}>
                    <tr className="border-t align-top ranking-row" tabIndex={0}
                      aria-expanded={expanded.has(`table:${club.clubId}`)}
                      aria-controls={expanded.has(`table:${club.clubId}`) ? `club-details-${club.clubId}-table` : undefined}
                      onClick={(event) => { if (isRowAction(event)) toggle(`table:${club.clubId}`); }}
                      onKeyDown={(event) => activateRow(event, () => toggle(`table:${club.clubId}`))}>
                        <td>{club.rank ?? (club.rankStatus === 'unresolved' ? 'Tie unresolved' : 'Unavailable')}</td>
                        <td><RankMovement movement={club.movement} /></td>
                        <th scope="row">
                          <span className="block">{club.name}</span>
                        </th>
                        <td>{club.association?.name ?? <span aria-label="Unknown association">-</span>}</td>
                        {club.contributions.map((contribution) => (
                          <td key={contribution.seasonId}>
                            {contribution.points ?? 'Unavailable'}
                              {contribution.status === 'partial' ? <span className="partial-label"> (partial)</span> : ''}
                          </td>
                        ))}
                        <td>{club.clubPointsSum ?? 'Unavailable'}</td>
                        <td>
                          {club.associationMinimum ?? 'Unavailable'}
                            {club.minimumApplied === true ? <span className="partial-label"> (applied)</span>
                              : club.minimumApplied === false ? <span className="partial-label"> (not applied)</span> : ''}
                          </td>
                          <td>
                            <AssociationAssumption club={club} />
                            {visibleReasons(club).map((reason) => <p className="reason-text" key={reason}>{reason}</p>)}
                            {club.status === 'incomplete' && <span className="partial-label">Incomplete</span>}
                          </td>
                      </tr>
                      {expanded.has(`table:${club.clubId}`) && <tr className="ranking-detail-row"><td colSpan={ranking.seasons.length + 7}>
                        <ClubDetails clubId={club.clubId} clubName={club.name} seasonId={ranking.season.id}
                          panelId={`club-details-${club.clubId}-table`} />
                      </td></tr>}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="ranking-cards">
              {rows.map((club) => (
                <article className="ranking-card" key={club.clubId} aria-label={`${club.name} ranking details`}
                  onClick={(event) => { if (isRowAction(event)) toggle(`card:${club.clubId}`); }}>
                  <div className="ranking-card-heading">
                    <div className="ranking-card-identity">
                      <h3><button className="card-row-toggle" type="button" aria-expanded={expanded.has(`card:${club.clubId}`)}
                        aria-controls={expanded.has(`card:${club.clubId}`) ? `club-details-${club.clubId}-card` : undefined}
                        onClick={() => toggle(`card:${club.clubId}`)}>{club.name}</button></h3>
                      <p>{club.association?.name ?? <span aria-label="Unknown association">-</span>}</p>
                    </div>
                    <div className="ranking-card-rank">
                      <strong>{club.rank ?? '—'}</strong>
                      <span>{club.rankStatus === 'unresolved' ? 'Tie unresolved' : club.rank === null ? 'Rank unavailable' : 'Rank'}</span>
                    </div>
                    <div className="ranking-card-movement">
                      Movement: <RankMovement movement={club.movement} />
                    </div>
                  </div>
                  <dl className="contribution-list">
                    {club.contributions.map((contribution) => (
                      <div className="contribution-item" key={contribution.seasonId}>
                          <dt>{ranking.seasons.find((season) => season.id === contribution.seasonId)?.label} contribution</dt>
                          <dd>
                            {contribution.points ?? 'Unavailable'}
                            {contribution.status === 'partial' && <span className="partial-label"> (partial)</span>}
                          </dd>
                      </div>
                    ))}
                    <div className="contribution-item">
                      <dt>Club sum</dt>
                      <dd>{club.clubPointsSum ?? 'Unavailable'}</dd>
                    </div>
                    <div className="contribution-item">
                      <dt>Association minimum</dt>
                      <dd>
                          {club.associationMinimum ?? 'Unavailable'}
                          {club.minimumApplied === true ? ' (applied)' : club.minimumApplied === false ? ' (not applied)' : ''}
                      </dd>
                    </div>
                    <div className="contribution-item contribution-item-primary">
                      <dt>Final coefficient</dt>
                      <dd><AssociationAssumption club={club} /></dd>
                    </div>
                  </dl>
                  <p className="partial-label">Status: {club.status}</p>
                  {visibleReasons(club).map((reason) => <p className="reason-text" key={reason}>{reason}</p>)}
                  {expanded.has(`card:${club.clubId}`) && <div className="card-detail-action" data-row-ignore>
                    <ClubDetails clubId={club.clubId} clubName={club.name} seasonId={ranking.season.id}
                      panelId={`club-details-${club.clubId}-card`} />
                  </div>}
                </article>
              ))}
            </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
