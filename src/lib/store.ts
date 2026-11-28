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

export const store = {
  gpPick: (round: number) => load<GpPick>(`downforce:gp:${round}`),
  saveGpPick: (round: number, pick: GpPick) => save(`downforce:gp:${round}`, pick),
  sprintPick: (round: number) => load<SprintPick>(`downforce:sprint:${round}`),
  saveSprintPick: (round: number, pick: SprintPick) => save(`downforce:sprint:${round}`, pick),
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
