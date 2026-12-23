# Missing data for the real-data ranking

This is a search checklist for the currently selectable **2024/25** ranking.
Real mode loads non-official match observations, not a coefficient feed. It
does not currently calculate or import any annual club or association points.
The fake mode is a separate synthetic fixture and must not fill these gaps.

The displayed five-season window is **2020/21–2024/25**. To calculate the
previous ranking and rank movement, the application also needs **2019/20**.
The earlier seasons named in the provider are period labels, not evidence that
their results or coefficients have been loaded.

## What to find

| Missing input | Search for | Sources already used or examined | Why it is missing |
|---|---|---|---|
| Annual club points for 2020/21–2024/25 | Each club's annual points for each season, including confirmed non-participation, with the measure and season clearly identified. Alternatively, find complete results and the awards needed to reconstruct them. | [RSSSF season archives](#rsssf-season-pages); [openfootball 2024/25](#openfootball-202425); [UEFA coefficient pages](#uefa-coefficients-and-rules). | The provider loads only 2024/25 match observations. It has no annual club point values or bonus awards, and it does not calculate points from those observations. RSSSF's earlier pages are retained but not converted, reconciled, or loaded. Missing participation is not a confirmed zero. |
| Club-to-association membership | Each club's UEFA association for each relevant season, including changes and a way to match club names across sources. | [openfootball 2024/25](#openfootball-202425); [RSSSF season archives](#rsssf-season-pages); [Kassies match archive](#kassies-match-archive). | The sources contain names and country labels, but the provider does not establish their UEFA association or cross-season identity. Country labels cannot automatically be treated as verified UEFA membership. |
| Annual association coefficients for 2020/21–2024/25 | Each association's annual coefficient, or its eligible points, participating-club divisor and any applicable non-replacement exception for each season. | [UEFA coefficient pages](#uefa-coefficients-and-rules); [third-party coefficient leads](#third-party-coefficient-leads). | No association coefficients, membership records, eligible association awards or divisors are loaded. Club points are not interchangeable with association points. |
| 2024/25 match outcomes, progression and awards | Complete qualifying and main-competition results, settled or awarded status, advancement, final league positions and all applicable bonuses and guarantees for each club. | [openfootball 2024/25](#openfootball-202425); [RSSSF 2024/25](https://www.rsssf.org/ec/ec202425.html). | The 957 openfootball rows are source-reported observations, not independently ratified results or a completeness audit. Two awarded results are retained as unknown in the provider; bonuses, placement and advancement are not imported as awards. The sources disagree on Santa Coloma–Ballkani qualifying leg scores; see T133. |
| Applicable scoring and floor rules | Season-specific official rules covering club points, association points and divisors, qualifying, bonuses, guarantees, the association floor, precision and exceptional cases. | [UEFA coefficient pages and supplied rules](#uefa-coefficients-and-rules); [Kassies calculation method](https://kassiesa.net/uefa/calc.html) as a secondary historical explanation. | The provider marks 2024/25 club scoring, association scoring and ranking as unsupported. Some rule evidence exists, but it has not all been authenticated, mapped to the correct season/window, implemented and connected to this provider. In particular, parts of the supplied 2024/25 copy explicitly describe 2023/24; do not assume every provision applies to 2024/25. |
| Ranking tie-breaks and previous rank | Applicable tie-break rules and inputs for the selected window; for movement, the complete previous window **2019/20–2023/24** and its own club population. | [Supplied rules](#uefa-coefficients-and-rules); [RSSSF season archives](#rsssf-season-pages); [third-party coefficient leads](#third-party-coefficient-leads). | Historical rolling-ranking tie-break mapping is not verified, and the previous window is not loaded. Tie-break support affects rank resolution; it is separate from the missing inputs needed to calculate a coefficient. |
| Comparable official reference | UEFA club and association values for the same entity, measure, season or five-season window, snapshot date and published precision. | [UEFA coefficient pages](#uefa-coefficients-and-rules); [third-party coefficient leads](#third-party-coefficient-leads). | The previously fetched UEFA pages exposed explanatory text but no readable coefficient rows. No official reference values have been imported; the standalone comparison code is not connected to the provider. |

For each potential dataset, capture the source URL, author, retrieval date,
license or permission, coverage, exact measure and season, snapshot date,
precision and club/association identifiers. Confirm whether the project may
retain and redistribute it. Do not equate an omitted entity with zero, bypass
access controls, or describe a third-party observation as UEFA-verified.

## Sources and their current status

### Openfootball 2024/25

- [Pinned 2024/25 source files](https://github.com/openfootball/champions-league/tree/abfaeddc2ee3d14f99ecc163c9ddb46cb4d67cef/2024-25)
  and [CC0 license](https://github.com/openfootball/champions-league/blob/abfaeddc2ee3d14f99ecc163c9ddb46cb4d67cef/LICENSE.md).
  Local copies: [`data/openfootball/`](../../data/openfootball/) and
  [`data/matches/openfootball-2024-25.csv`](../../data/matches/openfootball-2024-25.csv).
- **Used by real mode:** 957 rows across main and qualifying files for all
  three competitions, of which 955 are represented as completed observations
  and two awarded matches as unknown. Source-declared counts reconcile with the
  conversion; that is not proof of completeness or accuracy.
- **Limit:** This is a non-official match source. Scores, source labels and
  rounds alone do not establish coefficient totals, UEFA association
  membership, eligibility, bonuses or verified rankings.

### RSSSF season pages

The [RSSSF European Cups Archive](https://www.rsssf.org/ec/ecomp.html) was
retained locally under [`data/rsssf/html/`](../../data/rsssf/html/). Individual
URLs and authors are recorded in [`data/rsssf/sources.csv`](../../data/rsssf/sources.csv);
the pages permit copying with proper author acknowledgement. Relevant pages:

- [2019/20](https://www.rsssf.org/ec/ec201920.html) (previous-ranking window)
- [2020/21](https://www.rsssf.org/ec/ec202021.html)
- [2021/22](https://www.rsssf.org/ec/ec202122.html)
- [2022/23](https://www.rsssf.org/ec/ec202223.html)
- [2023/24](https://www.rsssf.org/ec/ec202324.html)
- [2024/25](https://www.rsssf.org/ec/ec202425.html)

**Not used by the real provider:** These are raw match archives, not imported
annual coefficient tables. They need parsing, source-specific score and
exception handling, completeness checks, identity reconciliation and
independent verification. Some association labels are known to be incorrect;
see [research](research.md).

### UEFA coefficients and rules

- [UEFA club coefficient page](https://www.uefa.com/nationalassociations/uefarankings/club/)
  and [association season page](https://www.uefa.com/nationalassociations/uefarankings/country/seasons/?year=2024):
  investigated as official comparison sources, but the fetched HTML did not
  expose coefficient rows; the season/snapshot of the latter URL was not
  independently confirmed.
- [UEFA association coefficient overview](https://www.uefa.com/nationalassociations/uefarankings/country/about/):
  examined for current rules, not as evidence of all historical season rules.
- User-supplied readable copies:
  [2021/22](../uefa_rules_regulation_21_22.txt),
  [2023/24](../uefa_rules_regulation_23_24.txt) and
  [2024/25](../uefa_rules_regulation_24_25.txt). Their transcription has not
  been independently checked against the online editions. Rule support and
  season mapping remain incomplete; see T056 and T131 in [tasks](tasks.md).

### Third-party coefficient leads

- Kassies: [2023/24 association table](https://kassiesa.net/uefa/data/method5/crank2024.html)
  and [2023/24 annual club table](https://kassiesa.net/uefa/data/method5/tcoef2024.html).
  These are non-official leads, not imported official references. Identity,
  snapshot comparability, provenance and redistribution rights remain unresolved.
- Footballseeding: [2021/22 association table](https://www.footballseeding.com/uefa/country-ranking/2021-22/)
  and [2024/25 club table](https://www.footballseeding.com/uefa/club-ranking/2024-25/).
  Per the user's earlier direction, only seasons through **2023/24** may be
  considered from this source; the 2024/25 link is an example of a rejected
  lead, not an input or validation source. The pages are dynamic, archived
  statuses need checking, and no explicit reuse license was established.

### Kassies match archive

The user supplied [2025/26 matches](https://kassiesa.net/uefa/data/method5/match2026.html),
locally converted to [`data/matches/2025-26.csv`](../../data/matches/2025-26.csv),
and a local snapshot of [2026/27 matches](https://kassiesa.net/uefa/data/method5/match2027.html).
Neither is used by the 2024/25 real provider. These non-official sources do
not resolve the currently selected five-season window, and their redistribution
rights, completeness, match status and cross-source identities remain unresolved.
Do not add further copies without establishing permission.

For detailed evidence and outstanding implementation tasks, see
[missing requirements](missing-requirements.md), [research](research.md) and
[tasks T056, T097–T102 and T131–T133](tasks.md#real-data-reconstruction-and-reference-verification).
