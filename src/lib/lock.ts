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
// Server lock timestamps (races_2027.*_lock_at, fetched at startup
// into the registry below) take precedence per session; the interim
// rule is only the fallback while a round's official time is TBD.
// This module stays the single source of lock truth —
// PredictScreen (UI), store.saveGpPick/saveSprintPick (defense in
// depth) and TrackStatus (label) all derive from it.

import type { Race2027 } from '../data/season2027'

const DAY_MS = 24 * 60 * 60 * 1000

/** 00:00 UTC on an ISO race/weekend date. */
function startOfDayUtc(isoDate: string): number {
  return new Date(`${isoDate}T00:00:00Z`).getTime()
}

/** Minimal shape the lock functions need — a full Race2027 works too. */
export type LockRace = Pick<Race2027, 'date' | 'weekendStart' | 'sprint'> & {
  round?: number
}

/** Server lock timestamps for one round (ISO strings, UTC). Any
    field may be null while the official session time is TBD. */
export interface ServerLocks {
  poleLockAt: string | null
  raceLockAt: string | null
  sprintPoleLockAt: string | null
  sprintLockAt: string | null
}

const serverLocksByRound = new Map<number, ServerLocks>()

/** Install server locks fetched from races_2027 (see league.ts
    loadRaceLocks). Rounds/fields absent here keep the interim rule. */
export function setServerLocks(locks: ReadonlyMap<number, ServerLocks>): void {
  serverLocksByRound.clear()
  for (const [round, value] of locks) serverLocksByRound.set(round, value)
}

function serverLockMs(race: LockRace, field: keyof ServerLocks): number | null {
  if (race.round === undefined) return null
  const iso = serverLocksByRound.get(race.round)?.[field]
  if (!iso) return null
  const ms = new Date(iso).getTime()
  return Number.isFinite(ms) ? ms : null
}

/** True when a real server lock drives this round (any session). */
export function hasServerLock(race: LockRace): boolean {
  return (['poleLockAt', 'raceLockAt', 'sprintPoleLockAt', 'sprintLockAt'] as const)
    .some((field) => serverLockMs(race, field) !== null)
}

/** Pole lock: server time when present, else qualifying-day interim. */
export function poleLockAt(race: LockRace): number {
  return serverLockMs(race, 'poleLockAt') ?? startOfDayUtc(race.date) - DAY_MS
}

/** Top 10 + bonuses lock: server time when present, else race-day interim. */
export function raceLockAt(race: LockRace): number {
  return serverLockMs(race, 'raceLockAt') ?? startOfDayUtc(race.date)
}

/** Sprint pole lock: server time when present, else weekend-start interim. */
export function sprintPoleLockAt(race: LockRace): number {
  return serverLockMs(race, 'sprintPoleLockAt') ?? startOfDayUtc(race.weekendStart)
}

/** Sprint Top 8 lock: server time when present, else sprint-day interim. */
export function sprintLockAt(race: LockRace): number {
  return serverLockMs(race, 'sprintLockAt') ?? startOfDayUtc(race.date) - DAY_MS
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

/** "Sun 14 Mar" for an ISO date — the one human format on Predict. */
export function humanDateLabel(isoDate: string): string {
  return lockDayLabel(startOfDayUtc(isoDate))
}

/** "Sat 13 Mar" for a UTC start-of-day timestamp. */
export function lockDayLabel(ts: number): string {
  return new Date(ts).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
}

export interface LockCell {
  label: string
  /** Lock day, e.g. "Sun 14 Mar". */
  value: string
  sub: string
}

/** Lock-grid cells for the Predict header (PDF takeaway #2). The days
    come from the confirmed race/weekend dates + the interim rule
    above — the app literally locks at those 00:00 UTC instants, so
    stating the DAY is honest, not invented. What is NOT known is the
    exact session time, so interim lock cells say so ("locks · time
    TBD"); with a server lock the day is the real lock day. Never
    put a clock time in a cell. */
export function lockCells(race: LockRace, tab: 'race' | 'sprint'): LockCell[] {
  const weekend: LockCell = race.sprint
    ? { label: 'Weekend', value: 'Sprint', sub: 'sprint weekend' }
    : { label: 'Weekend', value: 'Standard', sub: 'standard weekend' }
  if (tab === 'sprint') {
    return [
      { label: 'Sprint lock', value: lockDayLabel(sprintLockAt(race)), sub: hasServerLock(race) ? 'locks' : 'locks · time TBD' },
      { label: 'Sprint pole lock', value: lockDayLabel(sprintPoleLockAt(race)), sub: hasServerLock(race) ? 'locks' : 'locks · time TBD' },
      weekend,
    ]
  }
  return [
    { label: 'Grand Prix lock', value: lockDayLabel(raceLockAt(race)), sub: hasServerLock(race) ? 'locks' : 'locks · time TBD' },
    { label: 'Pole lock', value: lockDayLabel(poleLockAt(race)), sub: hasServerLock(race) ? 'locks' : 'locks · time TBD' },
    weekend,
  ]
}
