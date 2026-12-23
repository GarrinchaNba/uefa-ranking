import type { CompetitionTable } from '@uefa-ranking/contracts';

type Props = {
  table: CompetitionTable;
  subtotal?: { points: string | null; status: 'complete' | 'partial' | 'missing' };
};

export function CompetitionDetailsTable({ table, subtotal }: Props) {
  return (
    <section aria-label={table.competition.name} className="detail-group">
      <h3>{table.competition.name}</h3>
      {subtotal && <p>Club-point subtotal: {subtotal.points ?? 'Unavailable'}
        {subtotal.status === 'partial' ? ' (partial)' : subtotal.status === 'missing' ? ' (unavailable)' : ''}
      </p>}
      {table.scheduleStatus === 'unavailable' && <p>Competition schedule unavailable.</p>}
      <div className="detail-table-scroll" tabIndex={0} role="region" aria-label={`${table.competition.name} table scroll area`}>
        <table className="detail-table">
          <caption>{table.competition.name} points by match and award</caption>
          <thead>
            <tr>
              <th scope="col">Club</th>
              {table.columns.map((column) => <th scope="col" key={column.id}>
                <abbr title={column.label} aria-label={column.label}>{column.short}</abbr>
              </th>)}
            </tr>
          </thead>
          <tbody>
            {table.rows.length === 0 && <tr><td colSpan={table.columns.length + 1}>{table.emptyMessage}</td></tr>}
            {table.rows.map((row) => <tr key={row.clubId}>
              <th scope="row">{row.name}</th>
              {row.cells.map((cell) => <td key={cell.slotId} className={`detail-cell detail-cell-${cell.state}`}>
                {cell.entries.length === 0
                  ? cell.state === 'eliminated' ? <span>Eliminated</span> : <span aria-label="Unknown">-</span>
                  : cell.entries.map((entry) => <details key={entry.id}>
                    <summary aria-label={entry.status === 'unknown'
                      ? entry.game
                        ? `Unknown points for ${entry.game.homeClub.name} vs ${entry.game.awayClub.name}`
                        : `Unknown points for ${entry.label}`
                      : undefined}>{entry.status === 'awarded' ? `${entry.points} points`
                      : entry.status === 'pending' ? 'Pending'
                        : entry.status === 'inapplicable' ? 'Not scored'
                          : '-'}</summary>
                    <div>{entry.kind === 'match' ? 'Match' : entry.kind === 'bonus' ? 'Bonus' : 'Adjustment'}: {entry.label}
                      {entry.game && <span> ({entry.game.homeClub.name} {entry.game.homeScore ?? '–'}–{entry.game.awayScore ?? '–'} {entry.game.awayClub.name})</span>}
                      <span className="detail-provenance"> Rule: {entry.ruleId}; source: {entry.sourceId}</span>
                    </div>
                  </details>)}
              </td>)}
            </tr>)}
          </tbody>
        </table>
      </div>
    </section>
  );
}
