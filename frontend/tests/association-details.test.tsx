import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AssociationDetails } from '../src/components/AssociationDetails.js';

const dataStatus = {
  mode: 'mock',
  quality: 'partial',
  source: 'Test fixture',
  lastSuccessfulUpdate: null,
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('association season detail tables', () => {
  it('shows transferred club rows, empty competitions and non-color state labels', async () => {
    const champions = { id: 'champions-league', name: 'UEFA Champions League' };
    const conference = { id: 'conference-league', name: 'UEFA Conference League' };
    const europa = { id: 'europa-league', name: 'UEFA Europa League' };
    const transferAward = {
      id: 'transfer-award',
      competition: champions,
      round: { id: 'qualifying', label: 'Qualifying', order: 0 },
      game: null,
      kind: 'bonus',
      status: 'pending',
      points: null,
      ruleId: 'pending-rule',
      sourceId: 'pending-source',
      label: 'Pending qualifying award',
    };
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({
      season: { id: '2026-27', label: '2026/27' },
      association: { id: 'albion', name: 'Albion' },
      groups: [
        { competition: champions, total: null, status: 'partial', clubs: [{
          clubId: 'albion-rovers', name: 'Albion Rovers', points: null, status: 'partial',
          entries: [transferAward],
        }] },
      ],
      tables: [
        {
          competition: champions, scheduleStatus: 'available', emptyMessage: null,
          columns: [{ id: 'q1', short: 'B', label: 'Qualifying award', kind: 'bonus' }],
          rows: [{
            clubId: 'albion-rovers', name: 'Albion Rovers',
            cells: [{ slotId: 'q1', state: 'pending', entries: [transferAward] }],
          }],
        },
        { competition: conference, scheduleStatus: 'available',
          columns: [], emptyMessage: 'No clubs are confirmed in this competition.', rows: [] },
        { competition: europa, scheduleStatus: 'available',
          columns: [], emptyMessage: 'No clubs are confirmed in this competition.', rows: [] },
      ],
      explanation: 'Competition subtotals are club-point totals, not association coefficients.',
      dataStatus,
    }))));
    const user = userEvent.setup();
    render(<AssociationDetails
      associationId="albion"
      associationName="Albion"
      seasonId="2026-27"
      panelId="albion-details"
    />);
    expect(await screen.findByText('UEFA Champions League')).toBeVisible();
    expect(screen.getAllByText('No clubs are confirmed in this competition.')).toHaveLength(2);
    expect(screen.getByText('Albion Rovers')).toBeVisible();
    await user.click(screen.getByText('Pending'));
    expect(screen.getByText(/Pending qualifying award/)).toBeVisible();
    expect(screen.getByText(/Club-point subtotal: Unavailable/)).toBeVisible();
    expect(within(screen.getByRole('region', { name: 'Albion 2026-27 competition details' }))
      .getByText(/not association coefficients/)).toBeVisible();
  });
});
