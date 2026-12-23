# Quickstart and Validation: UEFA Club Rankings

The application provides global club and association rankings for selectable seasons `2023-24` and `2026-27`, with expanded club and association details. Historical coefficient inputs are synthetic and not verified UEFA data; active-season values remain provisional and incomplete inputs are shown as partial or unavailable.

## Prerequisites

- Node.js 22.22.1 and npm 9.2.0, matching the versions pinned in `package-lock.json`.
- No MongoDB, provider credentials, or network access are needed after dependencies are installed. Dependency installation requires package-registry access.

## Install, build, and run

From the project root:

```sh
npm ci
npm run build
npm test
npm run dev
```

`npm run dev` starts the backend and Vite frontend together. The Vite server proxies `/api` requests to the backend. Mock data is fixed, synthetic where historical, and explicitly labelled; it is not live or verified UEFA data.

## Current validation scope

`npm run build` type-checks and builds the contracts, backend, and frontend. `npm test` runs shared contract, backend, and frontend tests, including club/association scoring, ranking, API and view. `npm run test:e2e` runs the smoke, cross-ranking, responsive, theme and accessibility journeys in Chromium, Firefox and Brave. Install Playwright's Chromium and Firefox with `npx playwright install chromium firefox`, then install Brave; set `PLAYWRIGHT_BRAVE_PATH` if its executable is not at `/usr/bin/brave-browser` or `/usr/bin/brave`. Some Linux installations may additionally require Playwright's system dependencies.

The API response shapes and error conditions are specified in [contracts/api.md](contracts/api.md), the domain states in [data-model.md](data-model.md), and the visual direction in [ui-design.md](ui-design.md). Synthetic MVP acceptance journeys and responsive/theme behavior are covered by unit, API and browser tests; official-data verification remains open.

## Implemented MVP journey

1. Open the club ranking; confirm the active season, five labelled contributions, global rank, movement, mock/provisional status and synthetic-assumption disclosure.
2. Switch to Countries; confirm the selected season is retained, five association contributions are shown, and incomplete competitors prevent definitive active ranks.
3. Sort contribution columns; confirm row ordering can change without rewriting global rank.
4. Select `2023-24`; confirm its window is `2019-20`–`2023-24` and the historical view is not labelled as the active provisional ranking.
5. Expand club and association details; scroll the competition tables and open a point cell to inspect its match or award and provenance. Confirm subtotals are club points, not association coefficients. Schedules are synthetic and their full season-specific bonus placement remains unverified.
6. Confirm exact ties remain unresolved, missing non-fixture competitors do not receive definite ranks, and API errors do not become successful empty rankings.

## Follow-on acceptance scenarios

Real-data reconstruction and official UEFA coefficient comparisons remain open in [tasks.md](tasks.md). Their exact evidence requirements are listed in [missing-requirements.md](missing-requirements.md).

### Phase 10 evidence and fixture inputs

The current provider is synthetic. To finish the competition-detail work, provide attributable season- and competition-specific round/leg and matchday schedules, plus the rules and placement for each applicable bonus and adjustment. Implement those in `backend/src/providers/fixtures/mock-snapshot.ts` under `detailSchedules`, with schedule provenance represented in `packages/contracts/src/ranking-domain.ts` before claiming the format is verified. Current generic bonus columns are placeholders.

For each covered club, supply season membership and competition participation, match opponents, dates or slot identity, result/status and source, club-point awards and their rule/source, and evidence of elimination when known. The corresponding fixture structures are `clubSeasons`, `participations`, `games`, `clubAwards`, `detailGameSlots`, `detailAwardSlots`, and `detailEliminations` in `backend/src/providers/fixtures/mock-snapshot.ts`. Unknown or incomplete evidence must remain unknown; do not enter fabricated results or assume elimination. The applicable category-specific scoring evidence and rules belong in `backend/src/domain/rules/`, while the provider boundary and constraints live in `packages/contracts/src/ranking-domain.ts`.

Phase 10 competition-table work is implemented and checked through T115–T126. Synthetic slot mappings, empty-participation messages, pending/eliminated/unknown states and responsive containment are not official UEFA schedules. T056 and T097–T102 remain open for primary-rule and real-data verification.
