// PROD-01 client-side lock (TDD — written before lock.ts exists).
import { describe, expect, it } from 'vitest'
import { RACES_2027 } from '../data/season2027'
import {
  isLocked,
  isPoleLocked,
  isSprintLocked,
  isSprintPoleLocked,
  poleLockAt,
  raceLockAt,
  sprintLockAt,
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
