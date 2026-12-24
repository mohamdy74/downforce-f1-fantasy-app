// Predict modes + weekend sessions (Gemini spec §4.3 S3/S4).
// The mockup's 4 mode chips unify the old Predict + Sprint tabs into one
// screen; the session rows on Home navigate into the matching mode.
// Session starts are the official 2027 times (UTC) from the data.

import { driverById, DRIVERS_2027, type Race2027 } from '../data/season2027'
import { driverCode } from './driverCode'
import { addDaysIso } from './utils'

export type PredictMode = 'sprintPole' | 'sprint' | 'pole' | 'race' | 'bonus'

/* DNF exclusion (2026-11-28 rule change): Cadillac and Aston Martin
   drivers are excluded from the DNF pick — the user considers them
   guaranteed DNF points. DNF-only: Pole and Fastest Lap still offer all
   22 drivers. Shared by PredictScreen (the DNF picker + the invalid
   stored-pick check) and the pole-only save (usePolePick), which
   must not re-persist a stale excluded-team DNF. */
export const DNF_EXCLUDED_TEAMS = ['Cadillac', 'Aston Martin']
export const DNF_EXCLUDED = DRIVERS_2027.filter((d) => DNF_EXCLUDED_TEAMS.includes(d.team)).map((d) => d.id)

export interface SessionInfo {
  key: string
  name: string
  /** Session day (ISO date, circuit-local weekend day). */
  date: string
  /** Official session start (UTC ISO) — also its pick lock. */
  startUtc: string
  mode: PredictMode
}

/* ARCH-06: the shared weekend-day derivation. `sessionsFor` (pickable
   sessions, this file) and WeekendScreen's `sessionsForDetail`
   (schedule rows) used to derive the same Fri/Sat/Sun dates from
   `race.weekendStart` independently — a sprint-format change had to
   be made twice. Both lists now share this helper; only the session
   lists themselves stay separate (pickable vs schedule). */
export interface WeekendDays {
  /** Friday — `race.weekendStart`. */
  fri: string
  /** Saturday — weekend start + 1 day. */
  sat: string
  /** Sunday — race day (`race.date`). */
  sun: string
}

export function weekendDays(race: Race2027): WeekendDays {
  return {
    fri: race.weekendStart,
    sat: addDaysIso(race.weekendStart, 1),
    sun: race.date,
  }
}

/** Weekend sessions for a race, in order. Sprint weekends have 4
    (Sprint Pole Fri, Sprint Race Sat, Quali Pole Sat, GP Sun);
    non-sprint weekends have 2 (Quali Pole Sat, GP Sun). */
export function sessionsFor(race: Race2027): SessionInfo[] {
  const { fri, sat, sun } = weekendDays(race)
  const start = (key: string) => race.sessions.find((x) => x.key === key)?.startUtc ?? ''
  if (race.sprint) {
    return [
      { key: 'sprintPole', name: 'Sprint Pole', date: fri, startUtc: start('sprintQualifying'), mode: 'sprintPole' },
      { key: 'sprint', name: 'Sprint Race', date: sat, startUtc: start('sprint'), mode: 'sprint' },
      { key: 'pole', name: 'Quali Pole', date: sat, startUtc: start('qualifying'), mode: 'pole' },
      { key: 'race', name: 'Grand Prix', date: sun, startUtc: start('race'), mode: 'race' },
    ]
  }
  return [
    { key: 'pole', name: 'Quali Pole', date: sat, startUtc: start('qualifying'), mode: 'pole' },
    { key: 'race', name: 'Grand Prix', date: sun, startUtc: start('race'), mode: 'race' },
  ]
}

/** Minimal pick shape the checklist needs — a full GpPick works too. */
export interface WeekendPick {
  top10: string[]
  pole: string | null
  fastestLap: string | null
  dnf?: string | null
}

/** Minimal sprint-pick shape the checklist needs. */
export interface SprintWeekendPick {
  top8: string[]
  pole: string | null
}

export interface WeekendChecklist {
  top10Count: number
  /** 3-letter code of the saved pole driver, or null. */
  poleCode: string | null
  /** 3-letter code of the saved fastest-lap driver, or null. */
  flCode: string | null
  dnfCode: string | null
  top8Count: number
  sprintPoleCode: string | null
}

/** Weekend checklist (PDF takeaway #4 + Arena take 2026-12-19, now
    with the sprint items): derived from the SAVED picks only — a
    draft on screen does not count. A stale driver id (no longer in
    the data) counts as no pick, never a crash. */
export function weekendChecklist(
  pick: WeekendPick | null,
  sprintPick?: SprintWeekendPick | null,
): WeekendChecklist {
  const codeOf = (id: string | null | undefined): string | null => {
    if (!id) return null
    const d = driverById(id)
    return d ? driverCode(d) : null
  }
  const countOf = (ids: string[] | undefined) =>
    new Set((ids ?? []).filter((id) => driverById(id))).size
  return {
    top10Count: countOf(pick?.top10),
    poleCode: codeOf(pick?.pole),
    flCode: codeOf(pick?.fastestLap),
    dnfCode: pick?.dnf && DNF_EXCLUDED.includes(pick.dnf) ? null : codeOf(pick?.dnf),
    top8Count: countOf(sprintPick?.top8),
    sprintPoleCode: codeOf(sprintPick?.pole),
  }
}
