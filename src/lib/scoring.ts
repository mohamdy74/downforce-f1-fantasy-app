// Scoring values — the single source of truth for the UI.
// Every number traces to docs/SCORING.md (verified against the website's
// scoring code, 2026-11-28). Change a value here and both screens update;
// never edit the numbers in App.tsx or RulesScreen.tsx directly.
// `home` = compact label for the Home "How scoring works" grid;
// `rules` = full label for the Rules screen cards.

export interface ScoringRow {
  home: string
  rules: string
  pts: string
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
  { home: 'Pole position', rules: 'Pole position', pts: '+3' },
  { home: 'Fastest lap', rules: 'Fastest lap', pts: '+3' },
  { home: 'DNF pick', rules: 'DNF pick', pts: '+1' },
  { home: 'Perfect Top 10', rules: 'Perfect top 10', pts: '+10' },
  { home: 'Perfect weekend', rules: 'Perfect weekend (total bonus)', pts: '+15' },
  { home: 'No submission', rules: 'No predictions submitted', pts: '−15' },
]

/** All 12 scoring rows, Top 10 first, in Home grid order. */
export const SCORING_ROWS: ScoringRow[] = [...SCORING_TOP10, ...SCORING_BONUSES]
