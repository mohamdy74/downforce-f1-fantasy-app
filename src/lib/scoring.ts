// Scoring values — the single source of truth for the UI.
// Every number traces to docs/SCORING.md (verified against the website's
// scoring code, 2026-11-28). Change a value here and both screens update;
// never edit the numbers in App.tsx or RulesScreen.tsx directly.
// `home` = compact label for the Home "How scoring works" grid;
// `rules` = full label for the Rules screen cards.
//
// STACKING RULE (user decision 2026-12-04): Perfect Top 10 is +10 even
// if a bonus (pole / fastest lap / DNF) is wrong. If EVERYTHING is
// correct the +10 BECOMES +15 — the two bonuses never stack and are
// never added. Max stays 52 on a normal weekend, 61 on a sprint
// weekend (52 + 9 sprint points). See perfectBonus() below and
// docs/SCORING.md.

export interface ScoringRow {
  home: string
  rules: string
  pts: string
}

/** Points per driver for an exact Top 10 position. */
export const TOP10_EXACT_POINTS = 3
/** Bonus points for a correct pole pick. */
export const POLE_POINTS = 3
/** Bonus points for a correct fastest-lap pick. */
export const FASTEST_LAP_POINTS = 3
/** Bonus points for a correct DNF pick. */
export const DNF_POINTS = 1
/** Perfect Top 10 bonus (all 10 positions exactly right). */
export const PERFECT_TOP10_POINTS = 10
/** Perfect weekend bonus — REPLACES the +10, never added to it. */
export const PERFECT_WEEKEND_POINTS = 15
/** Penalty when the Top 10 is not submitted by lock (points lost). */
export const NO_TOP10_PENALTY = 15

/** Maximum GP score: 10 exact × 3 + pole 3 + fastest lap 3 + DNF 1 + perfect weekend 15. */
export const MAX_GP_POINTS =
  10 * TOP10_EXACT_POINTS + POLE_POINTS + FASTEST_LAP_POINTS + DNF_POINTS + PERFECT_WEEKEND_POINTS
/** Maximum sprint score: 8 exact × 1 + sprint pole 1. */
export const SPRINT_EXACT_POINTS = 1
export const SPRINT_POLE_POINTS = 1
export const MAX_SPRINT_POINTS = 8 * SPRINT_EXACT_POINTS + SPRINT_POLE_POINTS
/** Maximum on a sprint weekend: GP max + sprint max. */
export const MAX_SPRINT_WEEKEND_POINTS = MAX_GP_POINTS + MAX_SPRINT_POINTS

/**
 * The perfect bonus for a round. `perfectTop10` = all 10 Top-10
 * positions exactly right; `allBonusesCorrect` = pole, fastest lap
 * and DNF all correct as well. Returns 15 when everything is
 * correct, 10 for a perfect Top 10 alone, 0 otherwise — the +10 and
 * +15 are never added together.
 */
export function perfectBonus(perfectTop10: boolean, allBonusesCorrect: boolean): number {
  if (perfectTop10 && allBonusesCorrect) return PERFECT_WEEKEND_POINTS
  if (perfectTop10) return PERFECT_TOP10_POINTS
  return 0
}

/** Maximum points for a weekend: 61 on sprint weekends, 52 otherwise. */
export function maxPointsForWeekend(isSprint: boolean): number {
  return isSprint ? MAX_SPRINT_WEEKEND_POINTS : MAX_GP_POINTS
}

export const SCORING_TOP10: ScoringRow[] = [
  { home: 'Exact Top 10', rules: 'Exact position', pts: '+3' },
  { home: '1 place off', rules: '1 position off', pts: '+2' },
  { home: '2 places off', rules: '2 positions off', pts: '+1' },
  { home: '3 places off', rules: '3 positions off', pts: '−1' },
  { home: '4 places off', rules: '4 positions off', pts: '−2' },
  { home: '5+ places off', rules: '5 or more off', pts: '−3' },
]

export const SCORING_BONUSES: ScoringRow[] = [
  { home: 'Pole position', rules: 'Pole position', pts: `+${POLE_POINTS}` },
  { home: 'Fastest lap', rules: 'Fastest lap', pts: `+${FASTEST_LAP_POINTS}` },
  { home: 'DNF pick', rules: 'DNF pick', pts: `+${DNF_POINTS}` },
  { home: 'Perfect Top 10', rules: 'Perfect top 10', pts: `+${PERFECT_TOP10_POINTS}` },
  // NOT "+10 and +15": the perfect-weekend bonus REPLACES the +10.
  { home: 'Perfect weekend', rules: 'Perfect weekend (replaces the +10 — never added)', pts: `+${PERFECT_WEEKEND_POINTS}` },
  /* The −15 is tied ONLY to the Top 10 (user decision 2026-12-01):
     it applies whenever the Top 10 is not submitted by lock — even if
     the pole and/or bonuses were saved. A partial save earns its own
     points if correct, but does NOT avoid the −15. Only a submitted
     Top 10 avoids it. (docs/SCORING.md states the same rule.) */
  { home: 'Top 10 not submitted', rules: 'Top 10 not submitted by lock', pts: `−${NO_TOP10_PENALTY}` },
]

/** Sprint scoring rows (previously hardcoded in RulesScreen). */
export const SCORING_SPRINT: ScoringRow[] = [
  { home: 'Exact sprint position', rules: 'Exact position in the sprint top 8', pts: `+${SPRINT_EXACT_POINTS} each` },
  { home: 'Sprint pole', rules: 'Sprint pole position', pts: `+${SPRINT_POLE_POINTS}` },
  { home: 'Any other position', rules: 'Any other position', pts: '0' },
  { home: 'Maximum per sprint', rules: 'Maximum per sprint', pts: `${MAX_SPRINT_POINTS}` },
  { home: 'No sprint picks', rules: 'No sprint picks submitted', pts: '0 (no penalty)' },
]

