// PROD-01 client-side lock (TDD — written before lock.ts exists).
import { afterEach, describe, expect, it } from 'vitest'
import { RACES_2027 } from '../data/season2027'
import {
  isLocked,
  isPoleLocked,
  isSprintLocked,
  isSprintPoleLocked,
  lockCells,
  lockDayLabel,
  poleLockAt,
  raceLockAt,
  sprintLockAt,
  setServerLocks,
  sprintPoleLockAt,
} from './lock'

// R1 Bahrain: weekend 2027-03-12 → 2027-03-14 (race Sunday).
const r1 = RACES_2027[0]
const at = (iso: string) => new Date(iso).getTime()

describe('lock-time derivation (interim rule: race date only)', () => {
  it('race lock is 00:00 UTC on race day', () => {
    expect(raceLockAt(r1)).toBe(at('2027-03-14T00:00:00Z'))
  })

  it('pole lock is 00:00 UTC on the day before the race (qualifying day)', () => {
    expect(poleLockAt(r1)).toBe(at('2027-03-13T00:00:00Z'))
  })

  it('sprint lock is 00:00 UTC on the day before the race (sprint day)', () => {
    expect(sprintLockAt(r1)).toBe(at('2027-03-13T00:00:00Z'))
  })

  it('sprint-pole lock is 00:00 UTC on the weekend start (sprint qualifying day)', () => {
    expect(sprintPoleLockAt(r1)).toBe(at('2027-03-12T00:00:00Z'))
  })
})

describe('isLocked (race picks: Top 10 + bonuses)', () => {
  it('is open the day before the race', () => {
    expect(isLocked(r1, at('2027-03-13T12:00:00Z'))).toBe(false)
  })

  it('is locked at race-day 00:00 UTC — never editable during/after the race', () => {
    expect(isLocked(r1, at('2027-03-14T00:00:00Z'))).toBe(true)
  })

  it('is locked after the race', () => {
    expect(isLocked(r1, at('2027-03-15T12:00:00Z'))).toBe(true)
  })

  it('is open with no race (season complete)', () => {
    expect(isLocked(null, at('2027-03-14T00:00:00Z'))).toBe(false)
  })
})

describe('isPoleLocked', () => {
  it('is open two days before the race', () => {
    expect(isPoleLocked(r1, at('2027-03-12T12:00:00Z'))).toBe(false)
  })

  it('is locked at qualifying-day 00:00 UTC — never editable after qualifying', () => {
    expect(isPoleLocked(r1, at('2027-03-13T00:00:00Z'))).toBe(true)
  })
})

describe('sprint locks', () => {
  it('sprint pole locks at weekend-start 00:00 UTC', () => {
    expect(isSprintPoleLocked(r1, at('2027-03-11T23:59:59Z'))).toBe(false)
    expect(isSprintPoleLocked(r1, at('2027-03-12T00:00:00Z'))).toBe(true)
  })

  it('sprint Top 8 locks at sprint-day 00:00 UTC', () => {
    expect(isSprintLocked(r1, at('2027-03-12T23:59:59Z'))).toBe(false)
    expect(isSprintLocked(r1, at('2027-03-13T00:00:00Z'))).toBe(true)
  })

  it('sprint locks are open for a non-sprint race', () => {
    const r2 = RACES_2027[1] // Jeddah, sprint: false
    expect(isSprintLocked(r2, at('2027-03-21T00:00:00Z'))).toBe(false)
    expect(isSprintPoleLocked(r2, at('2027-03-21T00:00:00Z'))).toBe(false)
  })
})

describe('lockCells (Predict lock grid — day-level, never a clock time)', () => {
  it('formats a lock instant as "Sat 13 Mar"', () => {
    expect(lockDayLabel(poleLockAt(r1))).toBe('Sat 13 Mar')
    expect(lockDayLabel(raceLockAt(r1))).toBe('Sun 14 Mar')
  })

  it('race tab: GP + pole lock days from the confirmed dates, time TBD', () => {
    // R1 Bahrain is a sprint weekend, so the third cell says Sprint.
    expect(lockCells(r1, 'race')).toEqual([
      { label: 'Grand Prix lock', value: 'Sun 14 Mar', sub: 'locks · time TBD' },
      { label: 'Pole lock', value: 'Sat 13 Mar', sub: 'locks · time TBD' },
      { label: 'Weekend', value: 'Sprint', sub: 'sprint weekend' },
    ])
  })

  it('race tab on a standard weekend says Standard', () => {
    const r2 = RACES_2027[1] // Jeddah, sprint: false, race Sun 21 Mar
    expect(lockCells(r2, 'race')).toEqual([
      { label: 'Grand Prix lock', value: 'Sun 21 Mar', sub: 'locks · time TBD' },
      { label: 'Pole lock', value: 'Sat 20 Mar', sub: 'locks · time TBD' },
      { label: 'Weekend', value: 'Standard', sub: 'standard weekend' },
    ])
  })

  it('sprint tab: sprint + sprint-pole lock days, time TBD', () => {
    expect(lockCells(r1, 'sprint')).toEqual([
      { label: 'Sprint lock', value: 'Sat 13 Mar', sub: 'locks · time TBD' },
      { label: 'Sprint pole lock', value: 'Fri 12 Mar', sub: 'locks · time TBD' },
      { label: 'Weekend', value: 'Sprint', sub: 'sprint weekend' },
    ])
  })
})

describe('server lock timestamps (prefer server, interim fallback)', () => {
  afterEach(() => setServerLocks(new Map()))

  it('uses the server race lock when present', () => {
    setServerLocks(new Map([[1, {
      poleLockAt: null,
      raceLockAt: '2027-03-14T13:00:00Z',
      sprintPoleLockAt: null,
      sprintLockAt: null,
    }]]))
    expect(raceLockAt(r1)).toBe(at('2027-03-14T13:00:00Z'))
    expect(isLocked(r1, at('2027-03-14T12:00:00Z'))).toBe(false)
    expect(isLocked(r1, at('2027-03-14T13:00:00Z'))).toBe(true)
  })

  it('falls back per-session while a server field is null', () => {
    setServerLocks(new Map([[1, {
      poleLockAt: '2027-03-13T15:00:00Z',
      raceLockAt: null,
      sprintPoleLockAt: null,
      sprintLockAt: null,
    }]]))
    expect(poleLockAt(r1)).toBe(at('2027-03-13T15:00:00Z'))
    expect(raceLockAt(r1)).toBe(at('2027-03-14T00:00:00Z'))
    expect(sprintLockAt(r1)).toBe(at('2027-03-13T00:00:00Z'))
  })

  it('ignores an unparseable server timestamp', () => {
    setServerLocks(new Map([[1, {
      poleLockAt: 'not-a-date',
      raceLockAt: null,
      sprintPoleLockAt: null,
      sprintLockAt: null,
    }]]))
    expect(poleLockAt(r1)).toBe(at('2027-03-13T00:00:00Z'))
  })
})
