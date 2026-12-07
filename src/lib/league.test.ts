// Arena B-01 — the league seam: empty until the backend wires it.
import { describe, expect, it } from 'vitest'
import { loadLeagueMembers, loadLeaguePlayers } from './league'

describe('league seam (B-01)', () => {
  it('has no league players yet', () => {
    expect(loadLeaguePlayers()).toEqual([])
  })

  it('has no league members yet', () => {
    expect(loadLeagueMembers()).toEqual([])
  })
})
