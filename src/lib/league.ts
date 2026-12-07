// League data seam (Arena B-01). No league source is wired yet:
// there is no league_members table, and the leaderboard_2027 view
// only fills once server-side scoring runs (January backend batch).
// Until then the league is empty by definition, and the screens
// render their honest "No league yet" states. When the backend
// lands, these two functions become the fetch — the screens and the
// podium gating (leaderboard.length >= 3) stay the same.
import type { LeaguePlayer } from '../data/season2027'

/** League leaderboard, ranked. Empty until the backend wires it. */
export function loadLeaguePlayers(): LeaguePlayer[] {
  return []
}

/** League member names (for the 1v1 opponent pickers). */
export function loadLeagueMembers(): string[] {
  return []
}
