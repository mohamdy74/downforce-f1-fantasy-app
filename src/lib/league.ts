// League data seam — backed by Supabase (leaderboard_2027 view +
// league_members roster + races_2027 server locks, see
// supabase/migrations/20261221_backend_completion.sql).
//
// Demo/unconfigured mode (no Supabase env) returns [] cleanly and the
// screens render their honest "No league yet" states. A configured
// backend that errors THROWS, so screens can show a real error state
// instead of a fake empty league. Identity is always userId —
// display names may duplicate and are never used as keys.

import type { LeaguePlayer } from '../data/season2027'
import { getSupabase } from './supabase'
import type { ServerLocks } from './lock'

export interface LeagueMember {
  userId: string
  name: string
  role: 'member' | 'admin'
}

interface LeaderboardRow {
  user_id: string
  rank: number
  name: string
  points: number
  exact_top10: number
  poles: number
  rounds_played: number
  rounds: (number | null)[] | null
}

/** Map one leaderboard_2027 row to the LeaguePlayer shape. */
export function mapLeaderboardRow(row: LeaderboardRow): LeaguePlayer {
  return {
    userId: row.user_id,
    rank: row.rank,
    name: row.name,
    points: row.points,
    exactTop10: row.exact_top10,
    poles: row.poles,
    roundsPlayed: row.rounds_played,
    rounds: row.rounds ?? undefined,
  }
}

const CACHE_TTL_MS = 30_000
let playersCache: { at: number; data: LeaguePlayer[] } | null = null
let playersInFlight: Promise<LeaguePlayer[]> | null = null
let membersCache: { at: number; data: LeagueMember[] } | null = null
let membersInFlight: Promise<LeagueMember[]> | null = null

/** Clear cached league data (e.g. after sign-out or manual refresh). */
export function clearLeagueCache(): void {
  playersCache = null
  playersInFlight = null
  membersCache = null
  membersInFlight = null
}

/** League leaderboard, ranked. [] in demo/unconfigured mode. */
export async function loadLeaguePlayers(force = false): Promise<LeaguePlayer[]> {
  if (!force && playersCache && Date.now() - playersCache.at < CACHE_TTL_MS) {
    return playersCache.data
  }
  if (!force && playersInFlight) return playersInFlight
  const task = (async () => {
    const supabase = await getSupabase()
    if (!supabase) return []
    const { data, error } = await supabase
      .from('leaderboard_2027')
      .select('user_id, rank, name, points, exact_top10, poles, rounds_played, rounds')
      .order('rank', { ascending: true })
    if (error) throw new Error(`Leaderboard failed to load: ${error.message}`)
    const mapped = ((data ?? []) as LeaderboardRow[]).map(mapLeaderboardRow)
    playersCache = { at: Date.now(), data: mapped }
    return mapped
  })()
  playersInFlight = task
  try {
    return await task
  } finally {
    if (playersInFlight === task) playersInFlight = null
  }
}

interface MemberRow {
  user_id: string
  role: string
  profiles: { display_name: string | null } | { display_name: string | null }[] | null
}

/** League roster (for the 1v1 opponent pickers), by userId. */
export async function loadLeagueMembers(force = false): Promise<LeagueMember[]> {
  if (!force && membersCache && Date.now() - membersCache.at < CACHE_TTL_MS) {
    return membersCache.data
  }
  if (!force && membersInFlight) return membersInFlight
  const task = (async () => {
    const supabase = await getSupabase()
    if (!supabase) return []
    const { data, error } = await supabase
      .from('league_members')
      .select('user_id, role, profiles(display_name)')
      .order('joined_at', { ascending: true })
    if (error) throw new Error(`League roster failed to load: ${error.message}`)
    const mapped: LeagueMember[] = ((data ?? []) as MemberRow[]).map((row) => {
      const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles
      return {
        userId: row.user_id,
        name: profile?.display_name?.trim() || 'Player',
        role: row.role === 'admin' ? 'admin' : 'member',
      }
    })
    membersCache = { at: Date.now(), data: mapped }
    return mapped
  })()
  membersInFlight = task
  try {
    return await task
  } finally {
    if (membersInFlight === task) membersInFlight = null
  }
}

interface RaceLockRow {
  round: number
  pole_lock_at: string | null
  race_lock_at: string | null
  sprint_pole_lock_at: string | null
  sprint_lock_at: string | null
  lock_at: string | null
}

/** Server lock timestamps per round (empty map in demo mode; the
    client then uses the official session starts in the data).
    Legacy lock_at fills
    any session column left null, mirroring the DB lock guard. */
export async function loadRaceLocks(): Promise<Map<number, ServerLocks>> {
  const locks = new Map<number, ServerLocks>()
  const supabase = await getSupabase()
  if (!supabase) return locks
  const { data, error } = await supabase
    .from('races_2027')
    .select('round, pole_lock_at, race_lock_at, sprint_pole_lock_at, sprint_lock_at, lock_at')
  if (error) throw new Error(`Race locks failed to load: ${error.message}`)
  for (const row of (data ?? []) as RaceLockRow[]) {
    locks.set(row.round, {
      poleLockAt: row.pole_lock_at ?? row.lock_at,
      raceLockAt: row.race_lock_at ?? row.lock_at,
      sprintPoleLockAt: row.sprint_pole_lock_at ?? row.lock_at,
      sprintLockAt: row.sprint_lock_at ?? row.lock_at,
    })
  }
  return locks
}

/** App-open results sync trigger (mirrors the 2026 BackgroundSync):
    fire-and-forget invoke of the sync-results Edge Function. The
    server throttles via claim_sync (2 min), so calling on every
    launch is cheap; failures are silent — cron is the backstop. */
export async function triggerResultsSync(): Promise<void> {
  const supabase = await getSupabase()
  if (!supabase) return
  await supabase.functions.invoke('sync-results', { body: {} }).catch(() => null)
}
