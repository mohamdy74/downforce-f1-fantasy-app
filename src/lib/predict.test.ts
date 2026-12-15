// predict.ts tests (ARCH-06): `sessionsFor` and WeekendScreen's
// `sessionsForDetail` used to derive the same Fri/Sat/Sun dates
// independently. `weekendDays` is now the single derivation — these
// tests pin the pickable-session list to it, so a sprint-format
// change in one place cannot silently diverge from the other.
import { describe, expect, it } from 'vitest'
import { RACES_2027 } from '../data/season2027'
import { addDaysIso } from './utils'
import { saveBarMessage, sessionsFor, weekendChecklist, weekendDays, DNF_EXCLUDED } from './predict'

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

describe('saveBarMessage (one-message save bar)', () => {
  it('race: count + bonus value, no −15, no lock deadline', () => {
    expect(saveBarMessage('race', 0, 0)).toBe('Top 10 0/10 · Bonuses optional, worth 7 points')
    expect(saveBarMessage('race', 4, 0)).toBe('Top 10 4/10 · Bonuses optional, worth 7 points')
    expect(saveBarMessage('race', 10, 0)).toBe('Top 10 10/10 · Bonuses optional, worth 7 points')
    for (const n of [0, 4, 10]) {
      expect(saveBarMessage('race', n, 0)).not.toMatch(/−15|lock/i)
    }
  })

  it('sprint: Top 8 count + sprint-pole value', () => {
    expect(saveBarMessage('sprint', 0, 0)).toBe('Top 8 0/8 · Sprint pole optional, worth 1 point')
    expect(saveBarMessage('sprint', 0, 8)).toBe('Top 8 8/8 · Sprint pole optional, worth 1 point')
  })
})

describe('weekendChecklist (Paddock "Your weekend")', () => {
  const fullPick = {
    top10: ['verstappen', 'norris', 'piastri', 'leclerc', 'russell', 'hamilton', 'antonelli', 'alonso', 'sainz', 'albon'],
    pole: 'verstappen',
    fastestLap: 'norris',
  }

  it('derives count + codes from the saved pick', () => {
    expect(weekendChecklist(fullPick)).toEqual({ top10Count: 10, poleCode: 'VER', flCode: 'NOR', dnfCode: null })
  })

  it('no saved pick → all empty', () => {
    expect(weekendChecklist(null)).toEqual({ top10Count: 0, poleCode: null, flCode: null, dnfCode: null })
  })

  it('partial pick: count + pole only', () => {
    expect(weekendChecklist({ top10: ['verstappen', 'norris'], pole: 'verstappen', fastestLap: null })).toEqual({
      top10Count: 2,
      poleCode: 'VER',
      flCode: null, dnfCode: null,
    })
  })

  it('excluded-team DNF counts as no pick; duplicates do not inflate count', () => {
    const r = weekendChecklist({ top10: ['verstappen', 'verstappen', 'no-such'], pole: null, fastestLap: null, dnf: DNF_EXCLUDED[0]! })
    expect(r.top10Count).toBe(1)
    expect(r.dnfCode).toBeNull()
    expect(DNF_EXCLUDED.length).toBe(4)
  })

  it('a stale driver id counts as no pick, never a crash', () => {
    expect(weekendChecklist({ top10: [], pole: 'no-such-driver', fastestLap: 'no-such-driver' })).toEqual({
      top10Count: 0,
      poleCode: null,
      flCode: null, dnfCode: null,
    })
  })
})
