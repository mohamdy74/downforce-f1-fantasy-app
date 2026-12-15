// Local-only storage for demo/offline picks. This is NOT the source of
// truth once Supabase is wired — server-side scoring + DB lock triggers
// own the real data (see docs/SCORING.md, docs/SUPABASE.md).

import { RACES_2027 } from '../data/season2027'
import { isLocked, isPoleLocked, isSprintLocked } from './lock'
import { DNF_EXCLUDED } from './predict'

export interface GpPick {
  top10: string[]
  pole: string | null
  fastestLap: string | null
  dnf: string | null
  savedAt: string
}

export interface SprintPick {
  top8: string[]
  pole: string | null
  savedAt: string
}

/** One `scanPicks` walk: the current round's picks + the most recent
    earlier picks (repeat-last sources). */
export interface ScanPicks {
  gp: GpPick | null
  sp: SprintPick | null
  lastGp: { round: number; pick: GpPick } | null
  lastSprint: { round: number; pick: SprintPick } | null
}

/* QA-01: shape guards for untrusted localStorage values. `load()` used
   to cast `JSON.parse` straight to T, so a valid-JSON/wrong-shape
   value (e.g. {"top10":"not-an-array","pole":123}) reached Predict
   and crashed the whole app (`a.map is not a function`). An invalid
   shape now reads as null — the safe default — and is never thrown
   on, never re-persisted (a null read means any consumer merging
   `stored?.top10 ?? []`, e.g. usePolePick's pole-only save, starts
   from an empty list). */
const isStringOrNull = (v: unknown): v is string | null => v === null || typeof v === 'string'
const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string')
const isUniqueBounded = (v: string[], max: number) => v.length <= max && new Set(v).size === v.length
const isGpPick = (v: unknown): v is GpPick => {
  if (typeof v !== 'object' || v === null) return false
  const p = v as GpPick
  return (
    isStringArray(p.top10) && isUniqueBounded(p.top10, 10) &&
    isStringOrNull(p.pole) &&
    isStringOrNull(p.fastestLap) &&
    isStringOrNull(p.dnf) &&
    typeof p.savedAt === 'string'
  )
}
const isSprintPick = (v: unknown): v is SprintPick => {
  if (typeof v !== 'object' || v === null) return false
  const p = v as SprintPick
  return isStringArray(p.top8) && isUniqueBounded(p.top8, 8) && isStringOrNull(p.pole) && typeof p.savedAt === 'string'
}
const isStringArrayValue = (v: unknown): v is string[] => isStringArray(v)

type Guard<T> = (v: unknown) => v is T

function load<T>(key: string, guard: Guard<T>): T | null {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    return guard(parsed) ? parsed : null
  } catch {
    return null
  }
}

/** False when the write failed (storage full / private mode) — callers
    must not claim the pick was saved. */
function save(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    // storage full / private mode — picks simply won't persist locally
    return false
  }
}

/** Event fired (synchronously, in the browser) after a successful pick
    save, so a second screen showing the same pick (the Paddock
    "Your weekend" checklist row vs Predict) can re-read the store —
    the store stays the single source of truth; the event is only the
    nudge. */
export const PICKS_CHANGED_EVENT = 'downforce:picks-changed'

function notifyPicksChanged() {
  window.dispatchEvent(new CustomEvent(PICKS_CHANGED_EVENT))
}

export const store = {
  gpPick: (round: number) => load<GpPick>(`downforce:gp:${round}`, isGpPick),
  saveGpPick: (round: number, pick: GpPick) => {
    if (!isGpPick(pick)) return false
    /* PROD-05 (store layer): an excluded-team DNF must never persist
       — a pick saved under the old rules, or by any caller that
       bypassed the picker's exclusion, is refused, not silently
       stored and then dropped on reopen. The picker + the Predict
       note are the UI halves; the DB trigger is the server half. */
    if (pick.dnf !== null && DNF_EXCLUDED.includes(pick.dnf)) return false
    const race = RACES_2027.find((r) => r.round === round)
    // PROD-01 defense in depth: the store itself refuses a save past
    // the lock, even if a caller bypasses the disabled UI. A pole
    // change past the pole lock is refused; a Top 10 save that keeps
    // the stored pole is still allowed until the race lock.
    if (race && isLocked(race)) return false
    if (race && isPoleLocked(race)) {
      const stored = load<GpPick>(`downforce:gp:${round}`, isGpPick)
      if (pick.pole !== (stored?.pole ?? null)) return false
    }
    const ok = save(`downforce:gp:${round}`, pick)
    if (ok) notifyPicksChanged()
    return ok
  },
  sprintPick: (round: number) => load<SprintPick>(`downforce:sprint:${round}`, isSprintPick),
  saveSprintPick: (round: number, pick: SprintPick) => {
    if (!isSprintPick(pick)) return false
    const race = RACES_2027.find((r) => r.round === round)
    if (race && isSprintLocked(race)) return false
    const ok = save(`downforce:sprint:${round}`, pick)
    if (ok) notifyPicksChanged()
    return ok
  },
  /** Most recent saved GP pick before a round — for Predict's
      "repeat last picks" (website: repeatLast). Null when no earlier
      round has a saved Top 10. */
  lastGpPick: (beforeRound: number): { round: number; pick: GpPick } | null => {
    for (let r = beforeRound - 1; r >= 1; r--) {
      const pick = load<GpPick>(`downforce:gp:${r}`, isGpPick)
      if (pick && pick.top10.length > 0) return { round: r, pick }
    }
    return null
  },
  /** Most recent saved sprint pick before a round. */
  lastSprintPick: (beforeRound: number): { round: number; pick: SprintPick } | null => {
    for (let r = beforeRound - 1; r >= 1; r--) {
      const pick = load<SprintPick>(`downforce:sprint:${r}`, isSprintPick)
      if (pick && pick.top8.length > 0) return { round: r, pick }
    }
    return null
  },
  /** ARCH-03: one walk for a round's picks — the current GP + sprint
      picks plus the most recent earlier GP/sprint picks (Predict's
      repeat-last sources). The descending walk reads each round's GP
      and sprint keys once and stops as soon as both "last" picks are
      found, so a mount costs 2 reads + 2 per round scanned (R1: 2
      reads; a round whose previous round has picks: 4), instead of
      the old ~54 (4 current-round reads in Predict + usePolePick,
      plus two independent up-to-23-round scans). Callers must use
      this instead of calling gpPick/sprintPick/lastGpPick/
      lastSprintPick separately on mount. */
  scanPicks: (round: number): ScanPicks => {
    const gp = load<GpPick>(`downforce:gp:${round}`, isGpPick)
    const sp = load<SprintPick>(`downforce:sprint:${round}`, isSprintPick)
    let lastGp: { round: number; pick: GpPick } | null = null
    let lastSprint: { round: number; pick: SprintPick } | null = null
    for (let r = round - 1; r >= 1 && (lastGp === null || lastSprint === null); r--) {
      if (lastGp === null) {
        const pick = load<GpPick>(`downforce:gp:${r}`, isGpPick)
        if (pick && pick.top10.length > 0) lastGp = { round: r, pick }
      }
      if (lastSprint === null) {
        const pick = load<SprintPick>(`downforce:sprint:${r}`, isSprintPick)
        if (pick && pick.top8.length > 0) lastSprint = { round: r, pick }
      }
    }
    return { gp, sp, lastGp, lastSprint }
  },
  reminders: () => load<string[]>(`downforce:reminders`, isStringArrayValue) ?? [],
  toggleReminder: (round: number) => {
    const key = `downforce:reminders`
    const list = load<string[]>(key, isStringArrayValue) ?? []
    const id = String(round)
    const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
    save(key, next)
    return next
  },
}
