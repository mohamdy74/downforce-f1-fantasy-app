// Local-only storage for demo/offline picks. This is NOT the source of
// truth once Supabase is wired — server-side scoring + DB lock triggers
// own the real data (see docs/SCORING.md, docs/SUPABASE.md).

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

function load<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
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
    save, so a second screen showing the same pick (Paddock pole card
    vs Predict) can re-read the store — the store stays the single
    source of truth; the event is only the nudge. */
export const PICKS_CHANGED_EVENT = 'downforce:picks-changed'

function notifyPicksChanged() {
  window.dispatchEvent(new CustomEvent(PICKS_CHANGED_EVENT))
}

export const store = {
  gpPick: (round: number) => load<GpPick>(`downforce:gp:${round}`),
  saveGpPick: (round: number, pick: GpPick) => {
    const ok = save(`downforce:gp:${round}`, pick)
    if (ok) notifyPicksChanged()
    return ok
  },
  sprintPick: (round: number) => load<SprintPick>(`downforce:sprint:${round}`),
  saveSprintPick: (round: number, pick: SprintPick) => {
    const ok = save(`downforce:sprint:${round}`, pick)
    if (ok) notifyPicksChanged()
    return ok
  },
  /** Most recent saved GP pick before a round — for Predict's
      "repeat last picks" (website: repeatLast). Null when no earlier
      round has a saved Top 10. */
  lastGpPick: (beforeRound: number): { round: number; pick: GpPick } | null => {
    for (let r = beforeRound - 1; r >= 1; r--) {
      const pick = load<GpPick>(`downforce:gp:${r}`)
      if (pick && pick.top10.length > 0) return { round: r, pick }
    }
    return null
  },
  /** Most recent saved sprint pick before a round. */
  lastSprintPick: (beforeRound: number): { round: number; pick: SprintPick } | null => {
    for (let r = beforeRound - 1; r >= 1; r--) {
      const pick = load<SprintPick>(`downforce:sprint:${r}`)
      if (pick && pick.top8.length > 0) return { round: r, pick }
    }
    return null
  },
  reminders: () => load<string[]>(`downforce:reminders`) ?? [],
  toggleReminder: (round: number) => {
    const key = `downforce:reminders`
    const list = load<string[]>(key) ?? []
    const id = String(round)
    const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
    save(key, next)
    return next
  },
}
