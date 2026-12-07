// Scoring tests (PROD-04): the stacking rule is the one the UI used
// to get wrong — +10 and +15 presented as if they could add up to 62.
// User decision 2026-12-04: the +10 BECOMES +15 when everything is
// correct; they never stack; max stays 52 (61 on sprint weekends).
import { describe, expect, it } from 'vitest'
import {
  DNF_POINTS,
  FASTEST_LAP_POINTS,
  MAX_GP_POINTS,
  MAX_SPRINT_POINTS,
  MAX_SPRINT_WEEKEND_POINTS,
  NO_TOP10_PENALTY,
  PERFECT_TOP10_POINTS,
  PERFECT_WEEKEND_POINTS,
  POLE_POINTS,
  SCORING_BONUSES,
  SCORING_SPRINT,
  TOP10_EXACT_POINTS,
  maxPointsForWeekend,
  perfectBonus,
} from './scoring'

describe('perfectBonus — the +10 / +15 stacking rule', () => {
  it('perfect Top 10 alone is +10, even if a bonus is wrong', () => {
    expect(perfectBonus(true, false)).toBe(10)
  })

  it('everything correct is +15 — the +10 becomes +15, never +25', () => {
    expect(perfectBonus(true, true)).toBe(15)
    expect(perfectBonus(true, true)).not.toBe(
      PERFECT_TOP10_POINTS + PERFECT_WEEKEND_POINTS,
    )
  })

  it('no perfect Top 10 means no perfect bonus at all', () => {
    expect(perfectBonus(false, false)).toBe(0)
    // A "perfect weekend" without a perfect Top 10 is impossible.
    expect(perfectBonus(false, true)).toBe(0)
  })
})

describe('max points', () => {
  it('GP max is 52: 10 exact + pole + fastest lap + DNF + perfect weekend', () => {
    expect(MAX_GP_POINTS).toBe(52)
    expect(MAX_GP_POINTS).toBe(
      10 * TOP10_EXACT_POINTS +
        POLE_POINTS +
        FASTEST_LAP_POINTS +
        DNF_POINTS +
        PERFECT_WEEKEND_POINTS,
    )
  })

  it('sprint max is 9 and a sprint weekend maxes at 61, not 52', () => {
    expect(MAX_SPRINT_POINTS).toBe(9)
    expect(MAX_SPRINT_WEEKEND_POINTS).toBe(61)
    expect(MAX_SPRINT_WEEKEND_POINTS).toBe(MAX_GP_POINTS + MAX_SPRINT_POINTS)
  })

  it('maxPointsForWeekend picks 61 for sprints, 52 otherwise', () => {
    expect(maxPointsForWeekend(true)).toBe(61)
    expect(maxPointsForWeekend(false)).toBe(52)
  })

  it('the no-Top-10 penalty is 15', () => {
    expect(NO_TOP10_PENALTY).toBe(15)
  })
})

describe('scoring rows shown on Rules', () => {
  it('the perfect-weekend row says it replaces the +10, never adds to it', () => {
    const row = SCORING_BONUSES.find((r) => r.home === 'Perfect weekend')
    expect(row).toBeDefined()
    expect(row!.pts).toBe('+15')
    expect(row!.rules).toMatch(/replaces/i)
    expect(row!.rules).toMatch(/never added/i)
  })

  it('the perfect-Top-10 row is +10 on its own', () => {
    const row = SCORING_BONUSES.find((r) => r.home === 'Perfect Top 10')
    expect(row!.pts).toBe('+10')
  })

  it('sprint rows carry the 9-point max (no hardcoded copy in RulesScreen)', () => {
    const max = SCORING_SPRINT.find((r) => r.home === 'Maximum per sprint')
    expect(max!.pts).toBe('9')
    expect(SCORING_SPRINT.length).toBe(5)
  })
})
