// Shared formatting + small helpers (moved out of App.tsx so the
// extracted components can use them too).

import { useEffect, useState } from 'react'
import { sessionStartMs, type Race2027 } from '../data/season2027'

export function fmtDate(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  })
}

/** Short day label, e.g. "Fri 12 Mar" — session rows (circuit day). */
export function fmtDay(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC',
  })
}

/** ISO date + N days (UTC). */
export function addDaysIso(iso: string, days: number) {
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** Pure countdown parts for a target date at a given moment — shared by
    useCountdown and by SessionRow, so the hero and the rows tick from the
    same `now` instead of each owning an interval. */
export function countdownParts(targetIso: string, now: number) {
  const target = targetIso.includes('T') ? new Date(targetIso).getTime() : new Date(`${targetIso}T12:00:00Z`).getTime()
  const diff = Math.max(0, target - now)
  const d = Math.floor(diff / 86400000)
  const h = Math.floor((diff % 86400000) / 3600000)
  const m = Math.floor((diff % 3600000) / 60000)
  const s = Math.floor((diff % 60000) / 1000)
  return { d, h, m, s, done: diff <= 0 }
}

/** Countdown to a lock instant (UTC ISO) — the session start. */
export function countdownToLockParts(targetIso: string, now: number) {
  const diff = Math.max(0, new Date(targetIso).getTime() - now)
  const d = Math.floor(diff / 86400000)
  const h = Math.floor((diff % 86400000) / 3600000)
  const m = Math.floor((diff % 3600000) / 60000)
  const s = Math.floor((diff % 60000) / 1000)
  return { d, h, m, s, done: diff <= 0 }
}

/** One-second tick for a countdown. `active=false` runs no interval at
    all (used when the owning screen is hidden), and the interval pauses
    while the document is hidden so backgrounded tabs cost no CPU. The
    current `now` is exposed so siblings can derive their own countdowns
    from the same tick instead of starting their own intervals. */
export function useCountdown(targetIso: string, active = true) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    let t: number | undefined
    const tickDelay = () => {
      const current = Date.now()
      const { d, done } = countdownParts(targetIso, current)
      // When more than 7 days away, seconds are hidden — tick every 60s instead of 1s.
      if (done) return null
      return d <= 7 ? 1000 : 60_000
    }
    const stop = () => {
      if (t !== undefined) {
        window.clearTimeout(t)
        t = undefined
      }
    }
    const schedule = () => {
      stop()
      const delay = tickDelay()
      if (delay === null) return
      t = window.setTimeout(() => {
        setNow(Date.now())
        schedule()
      }, delay)
    }
    const start = () => {
      setNow(Date.now())
      schedule()
    }
    const onVis = () => {
      if (document.hidden) stop()
      else start()
    }
    start()
    document.addEventListener('visibilitychange', onVis)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [active, targetIso])
  return { ...countdownParts(targetIso, now), now }
}

/** Today's ISO date (YYYY-MM-DD) in Africa/Cairo timezone. */
export function cairoTodayIso(now: number = Date.now()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Cairo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(now))
  } catch {
    return new Date(now).toISOString().slice(0, 10)
  }
}

/** A race counts as past once its race day is over (23:59:59Z).
    ARCH-07: this lambda used to be copied 3× (App, WeekendScreen,
    HomeScreen), each closing over a render-frozen `now` — a screen
    left mounted past midnight kept showing yesterday's race as
    upcoming. One shared pure helper; callers pass their own `now`
    (screens that never tick use `useVisibleNow` below so the value
    refreshes on return to foreground). */
export function isRacePast(race: Race2027, now: number): boolean {
  // Past = 3h after lights out (race-duration margin). A race-DATE
  // cutoff would mark Las Vegas (Sat local, Sun 04:00Z) completed
  // before it starts; date-only fallback if a time is ever missing.
  const start = race.sessions ? sessionStartMs(race, 'race') : null
  if (start !== null) return start + 3 * 3600_000 < now
  return new Date(`${race.date}T23:59:59Z`).getTime() < now
}

/** "Now" that refreshes when the tab returns to foreground / focus —
    the same pattern App.tsx uses for its `today`/`visibleTick`
    refresh, so a mounted screen's date-derived state (ARCH-07's
    `isRacePast`, Weekend filters) never stays frozen at launch day
    when the app sits open past midnight. No interval: it only bumps
    on visibilitychange / focus. */
export function useVisibleNow(): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const refresh = () => setNow(Date.now())
    const onVis = () => {
      if (!document.hidden) refresh()
    }
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('focus', refresh)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  return now
}

export function move<T>(arr: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir
  if (j < 0 || j >= arr.length) return arr
  const next = [...arr]
  const [item] = next.splice(i, 1)
  next.splice(j, 0, item!)
  return next
}
