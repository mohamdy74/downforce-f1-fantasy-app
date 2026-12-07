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
  /** Optional per-round note — surfaced on Weekend detail
      (WeekendScreen); the `note` column in seed.sql mirrors it. */
  note?: string
  /** True for Rounds 1, 2, 23, 24 — see research §1 caveats. */
  middleEastContingency?: boolean
  /** Confirmed race start (UTC ISO) — unset until FIA publishes the
      official 2027 session times. Never invent a time. */
  raceStartUtc?: string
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
  { round: 17, gp: 'Turkish Grand Prix', shortName: 'Türkiye', circuit: 'Istanbul', country: 'Türkiye', date: '2027-10-03', weekendStart: '2027-10-01', weekendEnd: '2027-10-03', sprint: false, status: 'confirmed', note: 'Subject to FIA circuit homologation' },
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

/** 4px left-border rail colour: raw when it passes 3:1, else the text token. */
export const TEAM_RAIL_COLORS: Record<string, string> = {
  McLaren: '#ff8918',
  Ferrari: '#e3121e',
  'Red Bull': '#7792d6',
  Mercedes: '#36d2ba',
  'Aston Martin': '#4aa289',
  Alpine: '#0099e0',
  Haas: '#fcfcfc',
  'Racing Bulls': '#5e78d9',
  Williams: '#2a80e2',
  Audi: '#97989b',
  Cadillac: '#8e8f90',
}

/* Dec 7 P2-8: TEAM_TEXT_COLORS_LIGHT is deleted — it was exported but
   never imported anywhere (0 imports). The light team-text values
   live only as CSS vars (--team-<slug>-text) in index.css, and
   teamTextVar() reads those vars. The dark values live only as CSS
   vars in :root too. */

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
    the dark-mode text token in dark mode and the light-mode one in
    light mode (both values live as --team-<slug>-text in index.css).
    Use in style={{ color }} — no theme prop drilling needed. */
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
// League data (Arena B-01) — the demo leaderboard used to live here
// (DEMO_LEADERBOARD / DEMO_H2H, eight fictional players). It is gone:
// the league is empty until the backend wires it (see
// src/lib/league.ts), and the screens render honest "No league yet"
// states. `LeaguePlayer` is the shape the backend will fill — the
// optional `rounds` array feeds the per-round cells in StandingsRows.
// ---------------------------------------------------------------------------
export interface LeaguePlayer {
  rank: number
  name: string
  points: number
  exactTop10: number
  poles: number
  roundsPlayed: number
  /** Per-round scores, rounds[i] is the score in RACES_2027[i]. */
  rounds?: number[]
}

/** The display-name resolution falls back to this name (custom →
    Google → 'Momo'). It is the user's fallback name, not demo data:
    it stays even though the demo leaderboard is gone. Lives here with
    the season data (F-3.15: lib/ must not import components). */
export const DEMO_USER_NAME = 'Momo'
