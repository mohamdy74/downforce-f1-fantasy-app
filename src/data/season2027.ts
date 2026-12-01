// Downforce F1 Fantasy — 2027 season data (fresh file, built from
// research/2027-season-research.md, 28 Nov 2026).
// Confirmed: 24/24 rounds, 10/10 sprints, 11/11 teams, 22/22 drivers.
// Anything unconfirmed is TBD / null — never invented.
// Caveats preserved in the data itself:
//  - Türkiye (R17): subject to FIA circuit homologation.
//  - Middle East rounds (R1, R2, R23, R24): contingency flag (see research).
//  - Antonelli #12 vs #1: TBD pending the 2026 title outcome.
//  - Câmara #50 per his own announcement; some databases list #51 —
//    verify against the FIA entry list before launch.

export type RaceStatus = 'confirmed' | 'tbd'

export interface Race2027 {
  round: number
  gp: string
  shortName: string
  circuit: string
  country: string
  /** Race-day date, ISO. */
  date: string
  /** Weekend span, ISO start/end. */
  weekendStart: string
  weekendEnd: string
  sprint: boolean
  status: RaceStatus
  /** Optional per-round note — currently unused; the field (and the
      `note` column in seed.sql) is kept for future use. */
  note?: string
  /** True for Rounds 1, 2, 23, 24 — see research §1 caveats. */
  middleEastContingency?: boolean
}

export interface Driver2027 {
  id: string
  name: string
  team: string
  powerUnit: string
  number: number
  /** 'confirmed' seat; number caveats are in `numberNote`. */
  status: 'confirmed' | 'tbd'
  rookie?: boolean
  numberNote?: string
}

export const TESTING = {
  circuit: 'Sakhir',
  country: 'Bahrain',
  start: '2027-02-24',
  end: '2027-02-27',
  days: 4,
}

export const RACES_2027: Race2027[] = [
  { round: 1, gp: 'Bahrain Grand Prix', shortName: 'Bahrain', circuit: 'Sakhir', country: 'Bahrain', date: '2027-03-14', weekendStart: '2027-03-12', weekendEnd: '2027-03-14', sprint: true, status: 'confirmed', middleEastContingency: true },
  { round: 2, gp: 'Saudi Arabian Grand Prix', shortName: 'Saudi Arabia', circuit: 'Jeddah', country: 'Saudi Arabia', date: '2027-03-21', weekendStart: '2027-03-19', weekendEnd: '2027-03-21', sprint: false, status: 'confirmed', middleEastContingency: true },
  { round: 3, gp: 'Australian Grand Prix', shortName: 'Australia', circuit: 'Melbourne', country: 'Australia', date: '2027-04-04', weekendStart: '2027-04-02', weekendEnd: '2027-04-04', sprint: true, status: 'confirmed' },
  { round: 4, gp: 'Japanese Grand Prix', shortName: 'Japan', circuit: 'Suzuka', country: 'Japan', date: '2027-04-11', weekendStart: '2027-04-09', weekendEnd: '2027-04-11', sprint: true, status: 'confirmed' },
  { round: 5, gp: 'Chinese Grand Prix', shortName: 'China', circuit: 'Shanghai', country: 'China', date: '2027-04-18', weekendStart: '2027-04-16', weekendEnd: '2027-04-18', sprint: false, status: 'confirmed' },
  { round: 6, gp: 'Miami Grand Prix', shortName: 'Miami', circuit: 'Miami', country: 'USA', date: '2027-05-02', weekendStart: '2027-04-30', weekendEnd: '2027-05-02', sprint: false, status: 'confirmed' },
  { round: 7, gp: 'Canadian Grand Prix', shortName: 'Canada', circuit: 'Montréal', country: 'Canada', date: '2027-05-23', weekendStart: '2027-05-21', weekendEnd: '2027-05-23', sprint: true, status: 'confirmed' },
  { round: 8, gp: 'Monaco Grand Prix', shortName: 'Monaco', circuit: 'Monaco', country: 'Monaco', date: '2027-06-06', weekendStart: '2027-06-04', weekendEnd: '2027-06-06', sprint: true, status: 'confirmed' },
  { round: 9, gp: 'Portuguese Grand Prix', shortName: 'Portugal', circuit: 'Portimão', country: 'Portugal', date: '2027-06-20', weekendStart: '2027-06-18', weekendEnd: '2027-06-20', sprint: false, status: 'confirmed' },
  { round: 10, gp: 'British Grand Prix', shortName: 'Britain', circuit: 'Silverstone', country: 'United Kingdom', date: '2027-07-04', weekendStart: '2027-07-02', weekendEnd: '2027-07-04', sprint: true, status: 'confirmed' },
  { round: 11, gp: 'Austrian Grand Prix', shortName: 'Austria', circuit: 'Spielberg', country: 'Austria', date: '2027-07-11', weekendStart: '2027-07-09', weekendEnd: '2027-07-11', sprint: false, status: 'confirmed' },
  { round: 12, gp: 'Belgian Grand Prix', shortName: 'Belgium', circuit: 'Spa-Francorchamps', country: 'Belgium', date: '2027-07-25', weekendStart: '2027-07-23', weekendEnd: '2027-07-25', sprint: false, status: 'confirmed' },
  { round: 13, gp: 'Hungarian Grand Prix', shortName: 'Hungary', circuit: 'Budapest', country: 'Hungary', date: '2027-08-01', weekendStart: '2027-07-30', weekendEnd: '2027-08-01', sprint: false, status: 'confirmed' },
  { round: 14, gp: 'Italian Grand Prix', shortName: 'Italy', circuit: 'Monza', country: 'Italy', date: '2027-09-05', weekendStart: '2027-09-03', weekendEnd: '2027-09-05', sprint: true, status: 'confirmed' },
  { round: 15, gp: 'Spanish Grand Prix', shortName: 'Spain', circuit: 'Madrid', country: 'Spain', date: '2027-09-12', weekendStart: '2027-09-10', weekendEnd: '2027-09-12', sprint: false, status: 'confirmed' },
  { round: 16, gp: 'Azerbaijan Grand Prix', shortName: 'Azerbaijan', circuit: 'Baku', country: 'Azerbaijan', date: '2027-09-26', weekendStart: '2027-09-24', weekendEnd: '2027-09-26', sprint: false, status: 'confirmed' },
  { round: 17, gp: 'Turkish Grand Prix', shortName: 'Türkiye', circuit: 'Istanbul', country: 'Türkiye', date: '2027-10-03', weekendStart: '2027-10-01', weekendEnd: '2027-10-03', sprint: false, status: 'confirmed' },
  { round: 18, gp: 'Singapore Grand Prix', shortName: 'Singapore', circuit: 'Singapore', country: 'Singapore', date: '2027-10-10', weekendStart: '2027-10-08', weekendEnd: '2027-10-10', sprint: false, status: 'confirmed' },
  { round: 19, gp: 'United States Grand Prix', shortName: 'United States', circuit: 'Austin', country: 'USA', date: '2027-10-24', weekendStart: '2027-10-22', weekendEnd: '2027-10-24', sprint: false, status: 'confirmed' },
  { round: 20, gp: 'Mexico City Grand Prix', shortName: 'Mexico City', circuit: 'Mexico City', country: 'Mexico', date: '2027-10-31', weekendStart: '2027-10-29', weekendEnd: '2027-10-31', sprint: false, status: 'confirmed' },
  { round: 21, gp: 'São Paulo Grand Prix', shortName: 'São Paulo', circuit: 'São Paulo', country: 'Brazil', date: '2027-11-07', weekendStart: '2027-11-05', weekendEnd: '2027-11-07', sprint: true, status: 'confirmed' },
  { round: 22, gp: 'Las Vegas Grand Prix', shortName: 'Las Vegas', circuit: 'Las Vegas', country: 'USA', date: '2027-11-20', weekendStart: '2027-11-18', weekendEnd: '2027-11-20', sprint: false, status: 'confirmed' },
  { round: 23, gp: 'Qatar Grand Prix', shortName: 'Qatar', circuit: 'Lusail', country: 'Qatar', date: '2027-12-05', weekendStart: '2027-12-03', weekendEnd: '2027-12-05', sprint: true, status: 'confirmed', middleEastContingency: true },
  { round: 24, gp: 'Abu Dhabi Grand Prix', shortName: 'Abu Dhabi', circuit: 'Yas Marina', country: 'United Arab Emirates', date: '2027-12-12', weekendStart: '2027-12-10', weekendEnd: '2027-12-12', sprint: true, status: 'confirmed', middleEastContingency: true },
]

export const DRIVERS_2027: Driver2027[] = [
  { id: 'norris', name: 'Lando Norris', team: 'McLaren', powerUnit: 'Mercedes', number: 4, status: 'confirmed' },
  { id: 'piastri', name: 'Oscar Piastri', team: 'McLaren', powerUnit: 'Mercedes', number: 81, status: 'confirmed' },
  { id: 'leclerc', name: 'Charles Leclerc', team: 'Ferrari', powerUnit: 'Ferrari', number: 16, status: 'confirmed' },
  { id: 'hamilton', name: 'Lewis Hamilton', team: 'Ferrari', powerUnit: 'Ferrari', number: 44, status: 'confirmed' },
  { id: 'verstappen', name: 'Max Verstappen', team: 'Red Bull', powerUnit: 'Red Bull Ford', number: 3, status: 'confirmed' },
  { id: 'hadjar', name: 'Isack Hadjar', team: 'Red Bull', powerUnit: 'Red Bull Ford', number: 6, status: 'confirmed' },
  { id: 'russell', name: 'George Russell', team: 'Mercedes', powerUnit: 'Mercedes', number: 63, status: 'confirmed' },
  { id: 'antonelli', name: 'Kimi Antonelli', team: 'Mercedes', powerUnit: 'Mercedes', number: 12, status: 'confirmed', numberNote: '#12 vs #1 TBD' },
  { id: 'alonso', name: 'Fernando Alonso', team: 'Aston Martin', powerUnit: 'Honda', number: 14, status: 'confirmed' },
  { id: 'stroll', name: 'Lance Stroll', team: 'Aston Martin', powerUnit: 'Honda', number: 18, status: 'confirmed' },
  { id: 'gasly', name: 'Pierre Gasly', team: 'Alpine', powerUnit: 'Mercedes', number: 10, status: 'confirmed' },
  { id: 'colapinto', name: 'Franco Colapinto', team: 'Alpine', powerUnit: 'Mercedes', number: 43, status: 'confirmed' },
  { id: 'bearman', name: 'Oliver Bearman', team: 'Haas', powerUnit: 'Ferrari', number: 87, status: 'confirmed' },
  { id: 'camara', name: 'Rafael Câmara', team: 'Haas', powerUnit: 'Ferrari', number: 50, status: 'confirmed', rookie: true, numberNote: '#50 per driver announcement; some databases list #51 — verify vs FIA entry list' },
  { id: 'lawson', name: 'Liam Lawson', team: 'Racing Bulls', powerUnit: 'Red Bull Ford', number: 30, status: 'confirmed' },
  { id: 'lindblad', name: 'Arvid Lindblad', team: 'Racing Bulls', powerUnit: 'Red Bull Ford', number: 41, status: 'confirmed' },
  { id: 'albon', name: 'Alex Albon', team: 'Williams', powerUnit: 'Mercedes', number: 23, status: 'confirmed' },
  { id: 'sainz', name: 'Carlos Sainz', team: 'Williams', powerUnit: 'Mercedes', number: 55, status: 'confirmed' },
  { id: 'hulkenberg', name: 'Nico Hülkenberg', team: 'Audi', powerUnit: 'Audi', number: 27, status: 'confirmed' },
  { id: 'bortoleto', name: 'Gabriel Bortoleto', team: 'Audi', powerUnit: 'Audi', number: 5, status: 'confirmed' },
  { id: 'perez', name: 'Sergio Pérez', team: 'Cadillac', powerUnit: 'Ferrari', number: 11, status: 'confirmed' },
  { id: 'bottas', name: 'Valtteri Bottas', team: 'Cadillac', powerUnit: 'Ferrari', number: 77, status: 'confirmed' },
]

export const TEAMS_2027 = [...new Set(DRIVERS_2027.map((d) => d.team))]

/** Team colours (approx. F1 team identity; used as left-border accents). */
/* Team colours — the 2026 website's 11 tokens, verbatim
   (downforce-website-design-system.md). Rails use the raw colour when
   it passes 3:1 on the row gradient (#212430), otherwise the text
   token. Text (driver codes, team names) NEVER uses the raw colour
   unless it passes 4.5:1 on the row — Cadillac/Red Bull/Aston Martin/
   Ferrari/Williams/Racing Bulls fail as text (Assessment B). Ratios
   computed 2026-12-01 on the app's row/card surfaces. */
export const TEAM_COLORS: Record<string, string> = {
  McLaren: '#ff8918',
  Ferrari: '#e3121e',
  'Red Bull': '#325ac2',
  Mercedes: '#36d2ba',
  'Aston Martin': '#007c59',
  Alpine: '#0099e0',
  Haas: '#fcfcfc',
  'Racing Bulls': '#5e78d9',
  Williams: '#2a80e2',
  Audi: '#97989b',
  Cadillac: '#323335',
}

/** Team colour lightened until it passes 4.5:1 as text on the row. */
export const TEAM_TEXT_COLORS: Record<string, string> = {
  McLaren: '#ff8918', // 6.50
  Ferrari: '#eb5962', // 4.51
  'Red Bull': '#708cd4', // 4.70
  Mercedes: '#36d2ba', // 8.15
  'Aston Martin': '#409d83', // 4.68
  Alpine: '#0099e0', // 4.88
  Haas: '#fcfcfc', // 15.05
  'Racing Bulls': '#768cdf', // 4.84
  Williams: '#3f8de5', // 4.53
  Audi: '#97989b', // 5.35
  Cadillac: '#8e8f90', // 4.77
}

/** 4px left-border rail colour: raw when it passes 3:1, else the text token. */
export const TEAM_RAIL_COLORS: Record<string, string> = {
  McLaren: '#ff8918',
  Ferrari: '#e3121e',
  'Red Bull': '#708cd4',
  Mercedes: '#36d2ba',
  'Aston Martin': '#409d83',
  Alpine: '#0099e0',
  Haas: '#fcfcfc',
  'Racing Bulls': '#5e78d9',
  Williams: '#2a80e2',
  Audi: '#97989b',
  Cadillac: '#8e8f90',
}

/** Team colour darkened until it passes 4.5:1 as text on LIGHT
    surfaces (white card AND #efede7 raised). Mirrored as CSS vars
    (--team-<slug>-text) in index.css so components flip with the
    theme via teamTextVar() instead of branching. Ratios computed
    2026-12-01 on white / #efede7. */
export const TEAM_TEXT_COLORS_LIGHT: Record<string, string> = {
  McLaren: '#9c5200', // 5.80 / 4.95
  Ferrari: '#c81e28', // 5.72 / 4.88
  'Red Bull': '#2f4fb0', // 7.33 / 6.26
  Mercedes: '#0b6e5e', // 6.17 / 5.27
  'Aston Martin': '#14684f', // 6.72 / 5.74
  Alpine: '#00648f', // 6.52 / 5.57
  Haas: '#4b5563', // 7.56 / 6.46 — white cannot be text on white
  'Racing Bulls': '#3d56b8', // 6.52 / 5.57
  Williams: '#1c5cb8', // 6.42 / 5.48
  Audi: '#5f6063', // 6.29 / 5.37
  Cadillac: '#55565a', // 7.33 / 6.26
}

const TEAM_SLUGS: Record<string, string> = {
  McLaren: 'mclaren',
  Ferrari: 'ferrari',
  'Red Bull': 'red-bull',
  Mercedes: 'mercedes',
  'Aston Martin': 'aston-martin',
  Alpine: 'alpine',
  Haas: 'haas',
  'Racing Bulls': 'racing-bulls',
  Williams: 'williams',
  Audi: 'audi',
  Cadillac: 'cadillac',
}

/** Theme-aware team text colour: a CSS variable that resolves to
    TEAM_TEXT_COLORS in dark mode and TEAM_TEXT_COLORS_LIGHT in light
    mode (both values live in index.css). Use in style={{ color }} —
    no theme prop drilling needed. */
export function teamTextVar(team: string): string {
  const slug = TEAM_SLUGS[team]
  return slug ? `var(--team-${slug}-text)` : 'var(--color-muted)'
}

export function nextRace(from: Date = new Date()): Race2027 | null {
  const upcoming = RACES_2027.filter((r) => new Date(`${r.date}T23:59:59Z`) >= from)
  return upcoming[0] ?? null
}

export function driverById(id: string): Driver2027 | undefined {
  return DRIVERS_2027.find((d) => d.id === id)
}

// ---------------------------------------------------------------------------
// DEMO data — clearly labelled in the UI. Replace with Supabase data once
// wired (see docs/SUPABASE.md). No real 2027 results exist yet.
// ---------------------------------------------------------------------------
export interface DemoPlayer {
  rank: number
  name: string
  points: number
  exactTop10: number
  poles: number
  roundsPlayed: number
}

export const DEMO_LEADERBOARD: DemoPlayer[] = [
  { rank: 1, name: 'Momo', points: 142, exactTop10: 18, poles: 4, roundsPlayed: 6 },
  { rank: 2, name: 'Sara', points: 138, exactTop10: 16, poles: 5, roundsPlayed: 6 },
  { rank: 3, name: 'Omar', points: 131, exactTop10: 15, poles: 3, roundsPlayed: 6 },
  { rank: 4, name: 'Layla', points: 124, exactTop10: 14, poles: 2, roundsPlayed: 6 },
  { rank: 5, name: 'Karim', points: 117, exactTop10: 12, poles: 3, roundsPlayed: 6 },
  { rank: 6, name: 'Nour', points: 109, exactTop10: 11, poles: 1, roundsPlayed: 6 },
  { rank: 7, name: 'Youssef', points: 98, exactTop10: 9, poles: 2, roundsPlayed: 6 },
  { rank: 8, name: 'Hana', points: 91, exactTop10: 8, poles: 1, roundsPlayed: 6 },
]

/** The signed-in user's demo persona (demo leaderboard "Momo") — the
    display-name resolution falls back to this name. Lives here with
    the other demo data (F-3.15: lib/ must not import components). */
export const DEMO_USER_NAME = 'Momo'
export const DEMO_USER_POINTS = DEMO_LEADERBOARD.find((p) => p.name === DEMO_USER_NAME)?.points ?? 0

/* Per-round demo scores for the H2H duel. `rounds[i]` is the player's
   score in RACES_2027[i] (round i+1) — demo only, 6 rounds played so
   far. Each array sums to the same player's DEMO_LEADERBOARD points
   (Momo 142, Sara 138, Omar 131, Layla 124); WINS / POINTS / BEST
   are computed live from these rounds in H2HTab, so a duel's wins
   are the rounds that player outscored the other side — same
   semantics as the 2026 website's H2H. */
export const DEMO_H2H: Record<string, { rounds: number[] }> = {
  Momo: { rounds: [24, -10, 31, 28, 27, 42] },
  Sara: { rounds: [21, 25, 19, 28, 24, 21] },
  Omar: { rounds: [19, 22, 26, 17, 23, 24] },
  Layla: { rounds: [20, -15, 28, 24, 31, 36] },
}
