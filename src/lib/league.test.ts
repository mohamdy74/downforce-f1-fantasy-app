// League seam — async Supabase-backed; demo/unconfigured mode is [].
import { describe, expect, it, vi } from 'vitest'

// Force demo/unconfigured mode: the local .env may point at the live
// project, and these tests must never query it.
vi.mock('./supabase', () => ({ getSupabase: async () => null }))
import { loadLeagueMembers, loadLeaguePlayers, loadRaceLocks, mapLeaderboardRow } from './league'

describe('league seam (demo/unconfigured)', () => {
  it('has no league players without a configured backend', async () => {
    await expect(loadLeaguePlayers()).resolves.toEqual([])
  })

  it('has no league members without a configured backend', async () => {
    await expect(loadLeagueMembers()).resolves.toEqual([])
  })

  it('has no server locks without a configured backend', async () => {
    await expect(loadRaceLocks()).resolves.toEqual(new Map())
  })
})

describe('mapLeaderboardRow', () => {
  const row = {
    user_id: 'user-1',
    rank: 1,
    name: 'Sara',
    points: 52,
    exact_top10: 10,
    poles: 1,
    rounds_played: 1,
    rounds: [52, ...Array(23).fill(null)],
  }

  it('maps snake_case columns to the LeaguePlayer shape', () => {
    expect(mapLeaderboardRow(row)).toEqual({
      userId: 'user-1',
      rank: 1,
      name: 'Sara',
      points: 52,
      exactTop10: 10,
      poles: 1,
      roundsPlayed: 1,
      rounds: row.rounds,
    })
  })

  it('keeps duplicate display names distinct by userId', () => {
    const a = mapLeaderboardRow(row)
    const b = mapLeaderboardRow({ ...row, user_id: 'user-2', rank: 2 })
    expect(a.name).toBe(b.name)
    expect(a.userId).not.toBe(b.userId)
  })
})
