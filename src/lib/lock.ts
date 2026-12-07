// PROD-01 — client-side prediction lock (client half).
//
// INTERIM RULE (documented, honest): official 2027 session times are
// UNPUBLISHED and the app has no `lock_at` source yet, so no real
// session time is invented. The only confirmed time per round is the
// race DATE, so every lock is the START of the day its session falls
// on (00:00 UTC) — deliberately conservative: picks can never be
// edited during or after the session, only (at worst) a few hours
// early on its day.
//
//   pole lock   = 00:00 UTC on the day BEFORE the race date
//                 (qualifying runs that day)
//   race lock   = 00:00 UTC on the race date (Top 10 + bonuses)
//   sprint-pole = 00:00 UTC on the weekend start
//                 (sprint qualifying runs that day)
//   sprint lock = 00:00 UTC on the day BEFORE the race date
//                 (the sprint runs that day)
//
// January replaces this with the server `lock_at` + real session
// times; until then this module is the single source of lock truth —
// PredictScreen (UI), store.saveGpPick/saveSprintPick (defense in
// depth) and TrackStatus (label) all derive from it.

import type { Race2027 } from '../data/season2027'

const DAY_MS = 24 * 60 * 60 * 1000

/** 00:00 UTC on an ISO race/weekend date. */
function startOfDayUtc(isoDate: string): number {
  return new Date(`${isoDate}T00:00:00Z`).getTime()
}

/** Minimal shape the lock functions need — a full Race2027 works too. */
export type LockRace = Pick<Race2027, 'date' | 'weekendStart' | 'sprint'>

/** Pole locks at qualifying, approximated by the day before the race. */
export function poleLockAt(race: LockRace): number {
  return startOfDayUtc(race.date) - DAY_MS
}

/** Top 10 + bonus picks lock at race start, approximated by race day. */
export function raceLockAt(race: LockRace): number {
  return startOfDayUtc(race.date)
}

/** Sprint pole locks at sprint qualifying, approximated by the weekend start. */
export function sprintPoleLockAt(race: LockRace): number {
  return startOfDayUtc(race.weekendStart)
}

/** Sprint Top 8 locks at sprint start, approximated by the day before the race. */
export function sprintLockAt(race: LockRace): number {
  return startOfDayUtc(race.date) - DAY_MS
}

export function isLocked(race: LockRace | null, now: number = Date.now()): boolean {
  return race !== null && now >= raceLockAt(race)
}

export function isPoleLocked(race: LockRace | null, now: number = Date.now()): boolean {
  return race !== null && now >= poleLockAt(race)
}

export function isSprintLocked(race: LockRace | null, now: number = Date.now()): boolean {
  return race !== null && race.sprint && now >= sprintLockAt(race)
}

export function isSprintPoleLocked(race: LockRace | null, now: number = Date.now()): boolean {
  return race !== null && race.sprint && now >= sprintPoleLockAt(race)
}
