// Server-side Stewards / Admin helpers backed by public.league_members + security definer RPCs.
// Client checks (fetchIsAdmin) only control UI visibility; every mutation is
// enforced server-side by public.is_league_admin() in Postgres.

import { getSupabase } from './supabase'

export type LeagueRole = 'member' | 'admin'
export type RaceAdminStatus = 'confirmed' | 'tbd' | 'postponed' | 'cancelled'

export interface AdminMember {
  user_id: string
  display_name: string | null
  role: LeagueRole
  joined_at: string
}

export interface PickRadarRow {
  user_id: string
  display_name: string | null
  has_pole: boolean
  top10_count: number
  has_fl: boolean
  has_dnf: boolean
  sprint_count: number
  updated_at: string | null
}

export interface AdminAuditEntry {
  id: number
  actor_id: string | null
  action: string
  target: string | null
  payload: Record<string, unknown>
  created_at: string
}

export interface SaveRoundResultsInput {
  round: number
  pole: string | null
  fastestLap: string | null
  top10: string[]
  dnfIds: string[]
  sprintPole: string | null
  sprintTop8: string[]
  finalize: boolean
}

export interface UpdateRaceInput {
  round: number
  lockAt: string | null
  poleLockAt?: string | null
  raceLockAt?: string | null
  sprintPoleLockAt?: string | null
  sprintLockAt?: string | null
  sprint: boolean
  status: RaceAdminStatus
}

export async function fetchIsAdmin(userId?: string): Promise<boolean> {
  if (!userId) return false
  const supabase = await getSupabase()
  if (!supabase) return false
  try {
    const { data, error } = await supabase
      .from('league_members')
      .select('role')
      .eq('user_id', userId)
      .maybeSingle()
    if (error || !data) return false
    return data.role === 'admin'
  } catch {
    return false
  }
}

export async function adminPickStatusRadar(round: number): Promise<PickRadarRow[]> {
  const supabase = await getSupabase()
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase.rpc('admin_pick_status_radar', { p_round: round })
  if (error) throw new Error(error.message)
  return (data ?? []) as PickRadarRow[]
}

export async function adminOverrideScore(
  userId: string,
  round: number,
  points: number,
  reason: string,
  waivePenalty: boolean,
): Promise<void> {
  const supabase = await getSupabase()
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.rpc('admin_override_score', {
    p_user_id: userId,
    p_round: round,
    p_points: points,
    p_reason: reason || null,
    p_waive_penalty: waivePenalty,
  })
  if (error) throw new Error(error.message)
}

export async function adminOverridePlayerPicks(input: {
  userId: string
  round: number
  pole: string | null
  fastestLap: string | null
  dnf: string | null
  top10: string[]
}): Promise<void> {
  const supabase = await getSupabase()
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.rpc('admin_override_player_picks', {
    p_user_id: input.userId,
    p_round: input.round,
    p_pole: input.pole,
    p_fastest_lap: input.fastestLap,
    p_dnf: input.dnf,
    p_top10: input.top10,
  })
  if (error) throw new Error(error.message)
}

export async function adminListMembers(): Promise<AdminMember[]> {
  const supabase = await getSupabase()
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase.rpc('admin_list_members')
  if (error) throw new Error(error.message)
  return (data ?? []) as AdminMember[]
}

export async function adminRenameMember(userId: string, displayName: string): Promise<void> {
  const supabase = await getSupabase()
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.rpc('admin_rename_member', {
    p_user_id: userId,
    p_display_name: displayName,
  })
  if (error) throw new Error(error.message)
}

export async function adminSetMemberRole(userId: string, role: LeagueRole): Promise<void> {
  const supabase = await getSupabase()
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.rpc('admin_set_member_role', {
    p_user_id: userId,
    p_role: role,
  })
  if (error) throw new Error(error.message)
}

export async function adminRemoveMember(userId: string): Promise<void> {
  const supabase = await getSupabase()
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.rpc('admin_remove_member', {
    p_user_id: userId,
  })
  if (error) throw new Error(error.message)
}

export async function adminUpdateRace(input: UpdateRaceInput): Promise<void> {
  const supabase = await getSupabase()
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.rpc('admin_update_race', {
    p_round: input.round,
    p_lock_at: input.lockAt,
    p_sprint: input.sprint,
    p_status: input.status,
    p_pole_lock_at: input.poleLockAt ?? null,
    p_race_lock_at: input.raceLockAt ?? null,
    p_sprint_pole_lock_at: input.sprintPoleLockAt ?? null,
    p_sprint_lock_at: input.sprintLockAt ?? null,
  })
  if (error) throw new Error(error.message)
}

export async function adminRecalculateRound(round: number, finalize = true): Promise<void> {
  const supabase = await getSupabase()
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.rpc('admin_recalculate_round', {
    p_round: round,
    p_finalize: finalize,
  })
  if (error) throw new Error(error.message)
}

export async function adminSaveRoundResults(input: SaveRoundResultsInput): Promise<void> {
  const supabase = await getSupabase()
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.rpc('admin_save_round_results', {
    p_round: input.round,
    p_pole: input.pole,
    p_fastest_lap: input.fastestLap,
    p_top10: input.top10,
    p_dnf_ids: input.dnfIds,
    p_sprint_pole: input.sprintPole,
    p_sprint_top8: input.sprintTop8,
    p_finalize: input.finalize,
  })
  if (error) throw new Error(error.message)
}

export async function adminBackupJson(): Promise<Record<string, unknown>> {
  const supabase = await getSupabase()
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase.rpc('admin_backup_json')
  if (error) throw new Error(error.message)
  return (data ?? {}) as Record<string, unknown>
}

export async function adminListAuditLog(limit = 20): Promise<AdminAuditEntry[]> {
  const supabase = await getSupabase()
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase.rpc('admin_list_audit_log', { p_limit: limit })
  if (error) throw new Error(error.message)
  return (data ?? []) as AdminAuditEntry[]
}
