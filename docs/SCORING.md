# Scoring — Downforce F1 Fantasy (2027 app)

**Design rule (carried over from the website): scoring lives ONLY on the
server, applied during results sync. The client never decides points.**
Point values below were verified by reading the website's
`src/lib/scoring.ts`, `sprintScoring.ts` and `roundScoring.ts` (read-only,
28 Nov 2026) and restated here in plain language — no values were invented.
If the league changes the rules for 2027, change them in the server scoring
code and in this file together; the app's UI text must match.

## GP prediction (Top 10 + Pole + Fastest Lap + DNF)

For each driver in the predicted Top 10, compare predicted vs actual
finishing position (`diff = |actual − predicted|`):

| diff | Points per driver |
|---:|---:|
| 0 (exact) | **+3** |
| 1 | **+2** |
| 2 | **+1** |
| 3 | **−1** |
| 4 | **−2** |
| 5 or more (incl. predicted driver not classified) | **−3** |

Bonuses (each at most once per race):

| Pick | Correct → |
|---|---:|
| Pole position (Q3 winner) | **+3** |
| Fastest lap | **+3** |
| DNF pick (driver does not finish) | **+1** |

DNF pick excludes Cadillac and Aston Martin drivers.

Perfect bonuses:

| Condition | Bonus |
|---|---:|
| All 10 Top-10 positions exactly right | **+10** |
| Perfect Top 10 **and** pole **and** fastest lap **and** DNF all correct | **+15** (instead of +10, not in addition) |

**Stacking rule (user decision 2026-12-04):** the +10 BECOMES +15 when
everything is correct. The two bonuses are never added together
(never +25). A perfect Top 10 with any bonus wrong still earns +10.
Enforced in the client display by `perfectBonus()` in
`src/lib/scoring.ts`; the server scorer must apply the same rule.

Maximum GP score (before sprint): Top 10 exact = 10 × 3 = 30, + pole 3,
+ fastest lap 3, + DNF 1, + perfect weekend 15 = **52 points**.

Maximum on a sprint weekend: **61 points** (52 GP + 9 sprint).

## No submission / incomplete prediction

- **No prediction at all:** **−15 points** for that round.
- **Top 10 with fewer than 10 drivers:** treated as no submission for
  the −15 — **−15** applies — but each saved pick still earns its own
  points if correct: pole +3, fastest lap +3, DNF +1, plus sprint
  points (below). Unfilled Top 10 slots score 0. Perfect Top 10 /
  perfect weekend bonuses need a complete Top 10 by definition.
- Players who joined after a race started do not get scored for that race
  (profile created after `race_at` is skipped).

## Sprint prediction (Top 8 + sprint pole)

- **+1 point per exact position** in the Sprint Top 8 (no partial credit
  for being 1–2 places off — exact only).
- Sprint pole correct: **+1**.
- Maximum sprint score: **9 points** (8 exact + pole).
- No sprint prediction submitted: 0 sprint points (the −15 GP penalty
  still applies if the GP Top 10 is also not submitted).

## 2027 context

- 10 sprint weekends (up from 6): sprint points pool is 10 × 36 = **360**
  (was 216). A driver winning all 10 sprints scores 80 F1 sprint points.
- Official F1 points (for standings, not fantasy scoring) are unchanged
  per the research: GP 25-18-15-12-10-8-6-4-2-1; sprint 8-7-6-5-4-3-2-1.
  Re-verify against the final 2027 Sporting Regulations before launch.

## Lock deadlines (server-side)

- Picks lock before the session. The exact lock instant per race is a
  server/DB concern: enforce it with a database trigger
  (`predictions_lock_guard` in `supabase/schema.sql`), not just the UI
  countdown. The UI must never be the only lock — a late client request
  must be rejected by the database.
- Steward overrides: a steward-corrected score is marked
  (`stewardOverride: true` in the breakdown) and is not overwritten by
  later automatic syncs.
