// Standings player rows (APEX TELEMETRY, spec §4.3 S5): gold leader
// card + player rows with rank, name, points and gap to the leader.
// Data is the app's DEMO_LEADERBOARD — never the mockup's 2026 names/points.
// Movement arrows and the FL pill are omitted: the demo data has no
// rank-change or fastest-lap values to drive them (not invented).

import type { DemoPlayer } from '../data/season2027'
import { StatusPill } from './StatusPill'

export function LeaderCard({ player, gapToSecond, isYou }: {
  player: DemoPlayer
  gapToSecond: number
  isYou: boolean
}) {
  return (
    <div className="leader-card flex items-center gap-3 rounded-2xl border border-gold/55 p-4">
      <span className="num flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gold text-xl font-bold text-gold-ink">P1</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-base font-bold uppercase text-ink">{player.name}</span>
          {isYou && <StatusPill tone="gold-outline">YOU</StatusPill>}
        </div>
        <div className="mt-0.5 text-[13px] font-semibold text-gold">
          {player.points} PTS · GAP +{gapToSecond}
        </div>
      </div>
    </div>
  )
}

export function PlayerRow({ player, leaderPoints, isYou }: {
  player: DemoPlayer
  leaderPoints: number
  isYou: boolean
}) {
  const gap = leaderPoints - player.points
  return (
    <li className={`flex min-h-12 items-center gap-3 rounded-xl border px-3 py-2.5 ${isYou ? 'row-you border-danger/40' : 'panel-at border-line'}`}>
      <span className="num w-8 shrink-0 text-center text-base font-bold text-muted">P{player.rank}</span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[15px] font-semibold text-ink">
          {player.name}{isYou ? ' (You)' : ''}
        </div>
        <div className="text-[13px] text-muted">
          {player.exactTop10} exact Top 10s · {player.poles} poles · {player.roundsPlayed} rounds
        </div>
      </div>
      <div className="shrink-0 text-right">
        <span className="num block text-lg font-bold leading-tight text-gold">{player.points}</span>
        <span className="block text-xs text-muted">(−{gap})</span>
      </div>
    </li>
  )
}
