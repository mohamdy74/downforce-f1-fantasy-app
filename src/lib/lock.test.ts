// PROD-01 client-side lock. Official 2027 session times published
// 2026-12-09: locks = session starts (R1 Bahrain below).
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

describe('lock-time derivation (official session starts)', () => {
  it('race lock is the race start (Sun 14 Mar 18:00 Bahrain = 15:00Z)', () => {
    expect(raceLockAt(r1)).toBe(at('2027-03-14T15:00:00Z'))
  })

  it('pole lock is the qualifying start (Sat 13 Mar 19:00 = 16:00Z)', () => {
    expect(poleLockAt(r1)).toBe(at('2027-03-13T16:00:00Z'))
  })

  it('sprint lock is the sprint start (Sat 13 Mar 15:00 = 12:00Z)', () => {
    expect(sprintLockAt(r1)).toBe(at('2027-03-13T12:00:00Z'))
  })

  it('sprint-pole lock is the sprint qualifying start (Fri 12 Mar 18:30 = 15:30Z)', () => {
    expect(sprintPoleLockAt(r1)).toBe(at('2027-03-12T15:30:00Z'))
  })

  it('Las Vegas locks on Saturday night local = Sunday UTC', () => {
    const vegas = RACES_2027[21]
    expect(raceLockAt(vegas)).toBe(at('2027-11-21T04:00:00Z'))
    expect(poleLockAt(vegas)).toBe(at('2027-11-20T04:00:00Z'))
  })

  it('every round has a pole + race lock; sprint locks only on sprint rounds', () => {
    for (const r of RACES_2027) {
      expect(poleLockAt(r)).toBeLessThan(raceLockAt(r))
      if (r.sprint) {
        expect(sprintPoleLockAt(r)).toBeLessThan(sprintLockAt(r))
        expect(sprintLockAt(r)).toBeLessThan(poleLockAt(r))
      }
    }
    expect(RACES_2027.filter((r) => r.sprint)).toHaveLength(10)
  })
})

describe('isLocked (race picks: Top 10 + bonuses)', () => {
  it('is open the day before the race', () => {
    expect(isLocked(r1, at('2027-03-13T12:00:00Z'))).toBe(false)
  })

  it('is still open on race morning, locked at lights out', () => {
    expect(isLocked(r1, at('2027-03-14T14:59:59Z'))).toBe(false)
    expect(isLocked(r1, at('2027-03-14T15:00:00Z'))).toBe(true)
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

  it('is open until qualifying starts, locked from then on', () => {
    expect(isPoleLocked(r1, at('2027-03-13T15:59:59Z'))).toBe(false)
    expect(isPoleLocked(r1, at('2027-03-13T16:00:00Z'))).toBe(true)
  })
})

describe('sprint locks', () => {
  it('sprint pole locks at sprint qualifying start', () => {
    expect(isSprintPoleLocked(r1, at('2027-03-12T15:29:59Z'))).toBe(false)
    expect(isSprintPoleLocked(r1, at('2027-03-12T15:30:00Z'))).toBe(true)
  })

  it('sprint Top 8 locks at sprint start', () => {
    expect(isSprintLocked(r1, at('2027-03-13T11:59:59Z'))).toBe(false)
    expect(isSprintLocked(r1, at('2027-03-13T12:00:00Z'))).toBe(true)
  })

  it('sprint locks are open for a non-sprint race', () => {
    const r2 = RACES_2027[1] // Jeddah, sprint: false
    expect(isSprintLocked(r2, at('2027-03-21T00:00:00Z'))).toBe(false)
    expect(isSprintPoleLocked(r2, at('2027-03-21T00:00:00Z'))).toBe(false)
  })
})

describe('lockCells (Predict lock grid — Egypt day + time)', () => {
  it('formats a lock instant as "Sat 13 Mar"', () => {
    expect(lockDayLabel(poleLockAt(r1))).toBe('Sat 13 Mar')
    expect(lockDayLabel(raceLockAt(r1))).toBe('Sun 14 Mar')
  })

  it('race tab: GP + pole lock day and Cairo time', () => {
    // R1 Bahrain is a sprint weekend, so the third cell says Sprint.
    // Cairo is UTC+2 in March: race 15:00Z = 17:00, quali 16:00Z = 18:00.
    expect(lockCells(r1, 'race')).toEqual([
      { label: 'GP lock', value: 'Sun 14 Mar', sub: 'locks 17:00 Cairo' },
      { label: 'Pole lock', value: 'Sat 13 Mar', sub: 'locks 18:00 Cairo' },
      { label: 'Format', value: 'Sprint', sub: 'GP + Sprint' },
    ])
  })

  it('race tab on a standard weekend says Standard', () => {
    const r2 = RACES_2027[1] // Jeddah, sprint: false, race Sun 21 Mar 18:00Z = 20:00 Cairo
    expect(lockCells(r2, 'race')).toEqual([
      { label: 'GP lock', value: 'Sun 21 Mar', sub: 'locks 20:00 Cairo' },
      { label: 'Pole lock', value: 'Sat 20 Mar', sub: 'locks 19:00 Cairo' },
      { label: 'Format', value: 'Standard', sub: 'GP only' },
    ])
  })

  it('sprint tab: sprint + sprint-pole lock day and Cairo time', () => {
    expect(lockCells(r1, 'sprint')).toEqual([
      { label: 'Sprint lock', value: 'Sat 13 Mar', sub: 'locks 14:00 Cairo' },
      { label: 'S-Pole lock', value: 'Fri 12 Mar', sub: 'locks 17:30 Cairo' },
      { label: 'Format', value: 'Sprint', sub: 'GP + Sprint' },
    ])
  })
})

describe('server lock timestamps (prefer server, session-data fallback)', () => {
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
    expect(raceLockAt(r1)).toBe(at('2027-03-14T15:00:00Z'))
    expect(sprintLockAt(r1)).toBe(at('2027-03-13T12:00:00Z'))
  })

  it('ignores an unparseable server timestamp', () => {
    setServerLocks(new Map([[1, {
      poleLockAt: 'not-a-date',
      raceLockAt: null,
      sprintPoleLockAt: null,
      sprintLockAt: null,
    }]]))
    expect(poleLockAt(r1)).toBe(at('2027-03-13T16:00:00Z'))
  })
})
