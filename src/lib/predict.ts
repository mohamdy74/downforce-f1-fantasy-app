// Predict modes + weekend sessions (Gemini spec §4.3 S3/S4).
// The mockup's 4 mode chips unify the old Predict + Sprint tabs into one
// screen; the session rows on Home navigate into the matching mode.
// Session times do NOT exist in the 2027 data — rows use day/date only.

import { DRIVERS_2027, type Race2027 } from '../data/season2027'
import { addDaysIso } from './utils'

export type PredictMode = 'sprintPole' | 'sprint' | 'pole' | 'race'

/* DNF exclusion (2026-11-28 rule change): Cadillac and Aston Martin
   drivers are excluded from the DNF pick — the user considers them
   guaranteed DNF points. DNF-only: Pole and Fastest Lap still offer all
   22 drivers. Shared by PredictScreen (the DNF picker + the invalid
   stored-pick check) and the Paddock pole card's merge-save, which
   must not re-persist a stale excluded-team DNF. */
export const DNF_EXCLUDED_TEAMS = ['Cadillac', 'Aston Martin']
export const DNF_EXCLUDED = DRIVERS_2027.filter((d) => DNF_EXCLUDED_TEAMS.includes(d.team)).map((d) => d.id)

export const PREDICT_MODES: { id: PredictMode; label: string }[] = [
  { id: 'sprintPole', label: 'Sprint Pole' },
  { id: 'sprint', label: 'Sprint' },
  { id: 'pole', label: 'Pole' },
  { id: 'race', label: 'Race' },
]

export interface SessionInfo {
  key: string
  name: string
  /** Session day (ISO date). No start times exist in the data. */
  date: string
  mode: PredictMode
}

/** Weekend sessions for a race, in order. Sprint weekends have 4
    (Sprint Pole Fri, Sprint Race Sat, Quali Pole Sat, GP Sun);
    non-sprint weekends have 2 (Quali Pole Sat, GP Sun). */
export function sessionsFor(race: Race2027): SessionInfo[] {
  const sat = addDaysIso(race.weekendStart, 1)
  if (race.sprint) {
    return [
      { key: 'sprintPole', name: 'Sprint Pole', date: race.weekendStart, mode: 'sprintPole' },
      { key: 'sprint', name: 'Sprint Race', date: sat, mode: 'sprint' },
      { key: 'pole', name: 'Quali Pole', date: sat, mode: 'pole' },
      { key: 'race', name: 'Grand Prix', date: race.date, mode: 'race' },
    ]
  }
  return [
    { key: 'pole', name: 'Quali Pole', date: sat, mode: 'pole' },
    { key: 'race', name: 'Grand Prix', date: race.date, mode: 'race' },
  ]
}
