// PROD-01 — client-side prediction lock (client half).
//
// LOCK RULE (Rules screen, unchanged): each pick group closes when
// its session STARTS — pole at qualifying, Top 10 + bonuses at the
// race, sprint pole at sprint qualifying, sprint Top 8 at the
// sprint. Official 2027 session times were published 2026-12-09, so
// locks now use the real session starts from the season data.
//
// Precedence per session: server lock timestamp
// (races_2027.*_lock_at, fetched at startup into the registry
// below) > official session start in the data > interim fallback
// (00:00 UTC on the session day — only if a round ever lacks a
// confirmed time again; never invent one).
// This module stays the single source of lock truth —
// PredictScreen (UI), store.saveGpPick/saveSprintPick (defense in
// depth) and TrackStatus (label) all derive from it.

import { sessionStartMs, type Race2027, type SessionKey } from '../data/season2027'
import { fmtLockDayLocale, t, type Lang } from './i18n'

const DAY_MS = 24 * 60 * 60 * 1000

/** 00:00 UTC on an ISO race/weekend date. */
function startOfDayUtc(isoDate: string): number {
  return new Date(`${isoDate}T00:00:00Z`).getTime()
}

/** Minimal shape the lock functions need — a full Race2027 works too. */
export type LockRace = Pick<Race2027, 'date' | 'weekendStart' | 'sprint'> & {
  round?: number
  sessions?: Race2027['sessions']
}

/** Server lock timestamps for one round (ISO strings, UTC). Any
    field may be null; the official session start then applies. */
export interface ServerLocks {
  poleLockAt: string | null
  raceLockAt: string | null
  sprintPoleLockAt: string | null
  sprintLockAt: string | null
}

const serverLocksByRound = new Map<number, ServerLocks>()

/** Install server locks fetched from races_2027 (see league.ts
    loadRaceLocks). Rounds/fields absent here use the session data. */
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

function sessionLockMs(race: LockRace, key: SessionKey): number | null {
  return race.sessions ? sessionStartMs(race as Race2027, key) : null
}

/** Pole lock: qualifying start (server time wins when present). */
export function poleLockAt(race: LockRace): number {
  return serverLockMs(race, 'poleLockAt') ?? sessionLockMs(race, 'qualifying') ?? startOfDayUtc(race.date) - DAY_MS
}

/** Top 10 + bonuses lock: race start (server time wins). */
export function raceLockAt(race: LockRace): number {
  return serverLockMs(race, 'raceLockAt') ?? sessionLockMs(race, 'race') ?? startOfDayUtc(race.date)
}

/** Sprint pole lock: sprint qualifying start (server time wins). */
export function sprintPoleLockAt(race: LockRace): number {
  return serverLockMs(race, 'sprintPoleLockAt') ?? sessionLockMs(race, 'sprintQualifying') ?? startOfDayUtc(race.weekendStart)
}

/** Sprint Top 8 lock: sprint start (server time wins). */
export function sprintLockAt(race: LockRace): number {
  return serverLockMs(race, 'sprintLockAt') ?? sessionLockMs(race, 'sprint') ?? startOfDayUtc(race.date) - DAY_MS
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
  /** Lock day in Egypt time, e.g. "Sun 14 Mar". */
  value: string
  /** Lock time in Egypt time, e.g. "locks 17:00 Cairo". */
  sub: string
}

/** "Sun 14 Mar" for an instant, in Egypt time (Africa/Cairo). */
export function cairoDayLabel(ts: number): string {
  return new Date(ts).toLocaleDateString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Africa/Cairo',
  })
}

/** "17:00" for an instant, in Egypt time (Africa/Cairo, 24h). */
export function cairoTimeLabel(ts: number): string {
  return new Date(ts).toLocaleTimeString('en-GB', {
    hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Cairo',
  })
}

function lockCell(label: string, ts: number, lang: Lang): LockCell {
  const value = lang === 'ar' ? fmtLockDayLocale(ts, 'ar') : cairoDayLabel(ts)
  const sub = lang === 'ar'
    ? `${t('lock.locksAtCairo', lang)} ${cairoTimeLabel(ts)} القاهرة`
    : `locks ${cairoTimeLabel(ts)} Cairo`
  return { label, value, sub }
}

/** Lock-grid cells for the Predict header: the real lock day +
    Egypt time each pick group closes (session start). */
export function lockCells(race: LockRace, tab: 'race' | 'sprint', lang: Lang = 'en'): LockCell[] {
  const weekend: LockCell = race.sprint
    ? { label: t('lock.format', lang), value: t('lock.sprint', lang), sub: t('lock.gpAndSprint', lang) }
    : { label: t('lock.format', lang), value: t('lock.standard', lang), sub: t('lock.gpOnly', lang) }
  if (tab === 'sprint') {
    return [
      lockCell(t('lock.sprintLock', lang), sprintLockAt(race), lang),
      lockCell(t('lock.sPoleLock', lang), sprintPoleLockAt(race), lang),
      weekend,
    ]
  }
  return [
    lockCell(t('lock.gpLock', lang), raceLockAt(race), lang),
    lockCell(t('lock.poleLock', lang), poleLockAt(race), lang),
    weekend,
  ]
}
