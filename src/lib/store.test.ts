// QA-01 / ARCH-01: shape validation of stored picks (TDD — written
// before the fix; these tests FAIL against the unvalidated load()).
import { beforeEach, describe, expect, it, vi } from 'vitest'

/* Minimal in-memory localStorage + window stubs for the node env.
   The store only touches localStorage inside its functions and
   window.dispatchEvent on a successful save. */
function installStubs() {
  const data = new Map<string, string>()
  const storage = {
    getItem: (k: string) => (data.has(k) ? data.get(k)! : null),
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
    clear: () => void data.clear(),
    key: (i: number) => [...data.keys()][i] ?? null,
    get length() {
      return data.size
    },
  }
  vi.stubGlobal('localStorage', storage)
  vi.stubGlobal(
    'window',
    new (class {
      dispatchEvent() {
        return true
      }
      addEventListener() {}
      removeEventListener() {}
    })(),
  )
  return data
}

let raw: Map<string, string>
beforeEach(() => {
  raw = installStubs()
  vi.useRealTimers()
})

import { store, type GpPick, type SprintPick } from './store'
import { DNF_EXCLUDED } from './predict'

const validGp: GpPick = {
  top10: ['ver', 'nor'],
  pole: 'ver',
  fastestLap: 'nor',
  dnf: null,
  savedAt: '2026-12-04T00:00:00.000Z',
}
const validSprint: SprintPick = { top8: ['ver'], pole: 'ver', savedAt: '2026-12-04T00:00:00.000Z' }

describe('store shape validation (QA-01)', () => {
  it('returns null for corrupt JSON instead of throwing', () => {
    raw.set('downforce:gp:1', '{corrupt')
    expect(store.gpPick(1)).toBeNull()
  })

  it('returns null when top10 is not an array (audit seed)', () => {
    raw.set('downforce:gp:1', JSON.stringify({ top10: 'not-an-array', pole: 123 }))
    expect(store.gpPick(1)).toBeNull()
  })

  it('returns null when pole is not a string-or-null', () => {
    raw.set('downforce:gp:1', JSON.stringify({ ...validGp, pole: 123 }))
    expect(store.gpPick(1)).toBeNull()
  })

  it('returns null when a top10 element is not a string', () => {
    raw.set('downforce:gp:1', JSON.stringify({ ...validGp, top10: ['ver', 123] }))
    expect(store.gpPick(1)).toBeNull()
  })

  it('returns null for a stored JSON null', () => {
    raw.set('downforce:gp:1', 'null')
    expect(store.gpPick(1)).toBeNull()
  })

  it('returns null when a bonus field is the wrong type', () => {
    raw.set('downforce:gp:1', JSON.stringify({ ...validGp, fastestLap: 7 }))
    expect(store.gpPick(1)).toBeNull()
  })

  it('returns null for a corrupt-shape sprint pick', () => {
    raw.set('downforce:sprint:1', JSON.stringify({ top8: 'not-an-array', pole: 123 }))
    expect(store.sprintPick(1)).toBeNull()
  })

  it('returns [] for corrupt-shape reminders', () => {
    raw.set('downforce:reminders', JSON.stringify([1, 2]))
    expect(store.reminders()).toEqual([])
  })

  it('toggleReminder round-trips the reminder intent (M-05)', () => {
    expect(store.reminders()).toEqual([])
    expect(store.toggleReminder(1)).toEqual(['1'])
    expect(store.reminders()).toEqual(['1'])
    expect(store.toggleReminder(2)).toEqual(['1', '2'])
    expect(store.toggleReminder(1)).toEqual(['2'])
    expect(store.reminders()).toEqual(['2'])
  })

  it('round-trips a valid GP pick unchanged', () => {
    expect(store.saveGpPick(1, validGp)).toBe(true)
    expect(store.gpPick(1)).toEqual(validGp)
  })

  it('round-trips a valid sprint pick unchanged', () => {
    expect(store.saveSprintPick(1, validSprint)).toBe(true)
    expect(store.sprintPick(1)).toEqual(validSprint)
  })

  it('refuses to save a malformed pick and leaves storage untouched', () => {
    const bad = { top10: 'not-an-array', pole: 123 } as unknown as GpPick
    expect(store.saveGpPick(1, bad)).toBe(false)
    expect(raw.has('downforce:gp:1')).toBe(false)
  })

  it('a corrupt stored pick is never re-persisted: load returns null so a pole-only merge starts from empty', () => {
    // Audit: usePolePick re-persisted the corrupt top10 on pole-only
    // save. The fix lives in load(): a corrupt value reads as null,
    // so any consumer merging `stored?.top10 ?? []` starts from [].
    raw.set('downforce:gp:1', JSON.stringify({ top10: 'not-an-array', pole: 123 }))
    expect(store.gpPick(1)).toBeNull()
    const mergedTop10 = store.gpPick(1)?.top10 ?? []
    expect(mergedTop10).toEqual([])
  })

  it('lastGpPick skips a corrupt-shape pick instead of crashing on .length', () => {
    raw.set('downforce:gp:1', JSON.stringify({ top10: 'not-an-array', pole: 123 }))
    raw.set('downforce:gp:2', JSON.stringify(validGp))
    expect(store.lastGpPick(3)?.round).toBe(2)
  })

  it('lastGpPick returns null when the only earlier pick is corrupt-shape', () => {
    raw.set('downforce:gp:1', JSON.stringify({ top10: 'not-an-array', pole: 123 }))
    expect(store.lastGpPick(2)).toBeNull()
  })
})

describe('store lock rejection (PROD-01 defense in depth)', () => {
  it('rejects a GP save after the race lock and leaves storage untouched', () => {
    // R1 Bahrain, race date 2027-03-14 — lock is race-day 00:00 UTC.
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2027-03-15T12:00:00Z'))
    expect(store.saveGpPick(1, validGp)).toBe(false)
    expect(raw.has('downforce:gp:1')).toBe(false)
  })

  it('rejects a sprint save after the sprint lock', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2027-03-14T12:00:00Z'))
    expect(store.saveSprintPick(1, validSprint)).toBe(false)
    expect(raw.has('downforce:sprint:1')).toBe(false)
  })

  it('accepts a save before the lock', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2027-03-10T12:00:00Z'))
    expect(store.saveGpPick(1, validGp)).toBe(true)
    expect(store.gpPick(1)).toEqual(validGp)
  })

  it('rejects a NEW pole after the pole lock, but allows a Top 10 save that keeps the stored pole', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2027-03-12T12:00:00Z'))
    expect(store.saveGpPick(1, validGp)).toBe(true)
    // Pole lock: 2027-03-13T00:00Z (qualifying day). A different pole is a new pick.
    vi.setSystemTime(new Date('2027-03-13T12:00:00Z'))
    expect(store.saveGpPick(1, { ...validGp, pole: 'nor' })).toBe(false)
    expect(store.gpPick(1)).toEqual(validGp)
    // Same pole, changed Top 10: still allowed until the race lock.
    expect(store.saveGpPick(1, { ...validGp, top10: ['nor', 'ver'] })).toBe(true)
    expect(store.gpPick(1)?.top10).toEqual(['nor', 'ver'])
  })
})

describe('store scanPicks (ARCH-03) + excluded-DNF refusal (PROD-05)', () => {
  it('scanPicks returns the current picks and the most recent earlier picks in one walk', () => {
    raw.set('downforce:gp:1', JSON.stringify(validGp))
    raw.set('downforce:sprint:1', JSON.stringify(validSprint))
    raw.set('downforce:gp:2', JSON.stringify({ ...validGp, top10: ['nor'] }))
    const scan = store.scanPicks(3)
    expect(scan.gp).toBeNull()
    expect(scan.sp).toBeNull()
    expect(scan.lastGp?.round).toBe(2)
    expect(scan.lastGp?.pick.top10).toEqual(['nor'])
    expect(scan.lastSprint?.round).toBe(1)
  })

  it('scanPicks returns null lasts when no earlier round has picks', () => {
    expect(store.scanPicks(1)).toEqual({ gp: null, sp: null, lastGp: null, lastSprint: null })
  })

  it('scanPicks costs few reads when the previous round has picks (ARCH-03: 54 → ~6 per mount)', () => {
    raw.set('downforce:gp:1', JSON.stringify(validGp))
    raw.set('downforce:sprint:1', JSON.stringify(validSprint))
    const ls = globalThis.localStorage
    let reads = 0
    const origGet = ls.getItem.bind(ls)
    vi.stubGlobal('localStorage', {
      ...ls,
      getItem: (k: string) => {
        reads++
        return origGet(k)
      },
    })
    store.scanPicks(2)
    // 2 current-round reads + 1 GP + 1 sprint read for R1 = 4.
    expect(reads).toBe(4)
  })

  it('saveGpPick refuses an excluded-team DNF and leaves storage untouched (PROD-05)', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2027-03-10T12:00:00Z'))
    expect(DNF_EXCLUDED.length).toBeGreaterThan(0)
    expect(store.saveGpPick(1, { ...validGp, dnf: DNF_EXCLUDED[0]! })).toBe(false)
    expect(raw.has('downforce:gp:1')).toBe(false)
  })

  it('saveGpPick still accepts a non-excluded DNF', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2027-03-10T12:00:00Z'))
    expect(store.saveGpPick(1, { ...validGp, dnf: 'ver' })).toBe(true)
    expect(store.gpPick(1)?.dnf).toBe('ver')
  })
})
