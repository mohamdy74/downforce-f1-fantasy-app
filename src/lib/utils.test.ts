// ARCH-07: the shared past check — one helper, not three copies.
// Pure function, node env.
import { describe, expect, it } from 'vitest'
import { isRacePast } from './utils'
import { RACES_2027, type Race2027 } from '../data/season2027'

const race = (date: string): Race2027 => ({ date }) as Race2027

describe('isRacePast', () => {
  it('is false before and during race day, true after 23:59:59Z', () => {
    const r = race('2027-03-14')
    expect(isRacePast(r, Date.UTC(2027, 2, 13, 12))).toBe(false)
    expect(isRacePast(r, Date.UTC(2027, 2, 14, 12))).toBe(false)
    // Exactly at the cutoff the day is not over yet.
    expect(isRacePast(r, Date.UTC(2027, 2, 14, 23, 59, 59))).toBe(false)
    expect(isRacePast(r, Date.UTC(2027, 2, 15, 0, 0, 0))).toBe(true)
    expect(isRacePast(r, Date.UTC(2027, 2, 20))).toBe(true)
  })

  it('Las Vegas is not past before its Sunday-UTC start', () => {
    const vegas = RACES_2027[21]! // Sat 20 Nov local, Sun 21 Nov 04:00Z
    expect(isRacePast(vegas, Date.UTC(2027, 10, 21, 3))).toBe(false)
    expect(isRacePast(vegas, Date.UTC(2027, 10, 21, 8))).toBe(true)
  })

  it('compares against the passed now, not a frozen render time', () => {
    const r = race('2027-03-14')
    const t = Date.UTC(2027, 2, 14, 23, 0, 0)
    expect(isRacePast(r, t)).toBe(false)
    expect(isRacePast(r, t + 2 * 3600_000)).toBe(true)
  })
})
