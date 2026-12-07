// predict.ts tests (ARCH-06): `sessionsFor` and WeekendScreen's
// `sessionsForDetail` used to derive the same Fri/Sat/Sun dates
// independently. `weekendDays` is now the single derivation — these
// tests pin the pickable-session list to it, so a sprint-format
// change in one place cannot silently diverge from the other.
import { describe, expect, it } from 'vitest'
import { RACES_2027 } from '../data/season2027'
import { addDaysIso } from './utils'
import { sessionsFor, weekendDays } from './predict'

describe('weekendDays', () => {
  it('derives Fri/Sat/Sun from the race weekend', () => {
    const race = RACES_2027[0]!
    const days = weekendDays(race)
    expect(days.fri).toBe(race.weekendStart)
    expect(days.sat).toBe(addDaysIso(race.weekendStart, 1))
    expect(days.sun).toBe(race.date)
  })
})

describe('sessionsFor', () => {
  it('uses weekendDays for every session date (sprint weekend)', () => {
    const race = RACES_2027.find((r) => r.sprint)!
    const days = weekendDays(race)
    expect(sessionsFor(race)).toEqual([
      { key: 'sprintPole', name: 'Sprint Pole', date: days.fri, mode: 'sprintPole' },
      { key: 'sprint', name: 'Sprint Race', date: days.sat, mode: 'sprint' },
      { key: 'pole', name: 'Quali Pole', date: days.sat, mode: 'pole' },
      { key: 'race', name: 'Grand Prix', date: days.sun, mode: 'race' },
    ])
  })

  it('uses weekendDays for every session date (non-sprint weekend)', () => {
    const race = RACES_2027.find((r) => !r.sprint)!
    const days = weekendDays(race)
    expect(sessionsFor(race)).toEqual([
      { key: 'pole', name: 'Quali Pole', date: days.sat, mode: 'pole' },
      { key: 'race', name: 'Grand Prix', date: days.sun, mode: 'race' },
    ])
  })
})
