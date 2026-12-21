// Standings — League (podium gated on >= 3 players, expandable rows) and
// Drivers (grouped by team without misleading 01–22 ranking numbers pre-season).

import { useMemo, useState } from 'react'
import { DRIVERS_2027, TEAMS_2027, TEAM_RAIL_COLORS } from '../data/season2027'
import { loadLeaguePlayers } from '../lib/league'
import { Notice } from '../components/ui'
import { DriverRow } from '../components/DriverRow'
import { PlayerRow, PodiumBlock } from '../components/StandingsRows'

type StandingsView = 'league' | 'drivers'

export function StandingsScreen({ displayName, userKey }: { displayName: string; userKey: string }) {
  const [view, setView] = useState<StandingsView>('league')
  const [expanded, setExpanded] = useState<Set<number>>(new Set())
  const leaderboard = useMemo(() => loadLeaguePlayers(), [])
  const leader = leaderboard[0]
  const hasPodium = leaderboard.length >= 3
  const podium = hasPodium ? leaderboard.slice(0, 3) : []
  const rest = hasPodium ? leaderboard.slice(3) : leaderboard
  const gapToSecond = leader && leaderboard[1] ? leader.points - leaderboard[1].points : 0
  const isTiedForLead = leader && leaderboard[1] ? leader.points === leaderboard[1].points : false
  const driversByTeam = useMemo(
    () => TEAMS_2027.map((team) => ({
      team,
      drivers: DRIVERS_2027.filter((d) => d.team === team),
    })),
    [],
  )
  const toggle = (rank: number) =>
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(rank)) next.delete(rank)
      else next.add(rank)
      return next
    })

  return (
    <div className="space-y-3">
      <h1 className="sr-only">Standings</h1>
      <div role="group" aria-label="Standings view" className="grid grid-cols-2 gap-1.5">
        {(['league', 'drivers'] as const).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={view === id}
            onClick={() => setView(id)}
            className={`press min-h-11 rounded-md border px-2 font-numbers text-2xs font-bold uppercase tracking-wider ${view === id ? 'border-f1red bg-surface-elevated text-ink' : 'border-line text-muted'}`}
          >
            {id === 'league' ? 'League' : 'Drivers'}
          </button>
        ))}
      </div>

      <div className={view === 'league' ? undefined : 'hidden'}>
        <div className="space-y-2">
          {leaderboard.length === 0 ? (
            <section className="carbon-panel p-4 text-center">
              <p className="empty-state-title">No league yet</p>
              <p className="empty-state-copy">
                Leagues launch soon — your table and podium will appear here once scoring begins.
              </p>
              <div className="mt-4 grid grid-cols-3 items-end gap-2" aria-hidden="true">
                <div className="flex h-16 flex-col items-center justify-center rounded-md border border-line/60 bg-carbon">
                  <p className="num text-lg font-bold text-muted">P2</p>
                  <p className="text-2xs text-muted">— pts</p>
                </div>
                <div className="flex h-20 flex-col items-center justify-center rounded-md border border-line/60 border-t-2 border-t-gold/60 bg-carbon">
                  <p className="num text-xl font-bold text-gold-text">P1</p>
                  <p className="text-2xs text-muted">— pts</p>
                </div>
                <div className="flex h-14 flex-col items-center justify-center rounded-md border border-line/60 bg-carbon">
                  <p className="num text-lg font-bold text-muted">P3</p>
                  <p className="text-2xs text-muted">— pts</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setView('drivers')}
                className="press tap-target btn-quiet mt-4 w-full px-4"
              >
                View 2027 Entry List →
              </button>
            </section>
          ) : (
            <>
              {podium.map((p) => (
                <PodiumBlock
                  key={p.rank}
                  player={p}
                  identityKey={p.name === displayName ? userKey : p.name}
                  gapToSecond={p.rank === 1 ? gapToSecond : leader!.points - p.points}
                  isTied={isTiedForLead && p.points === leader!.points}
                  isYou={p.name === displayName}
                  expanded={expanded.has(p.rank)}
                  onToggle={() => toggle(p.rank)}
                />
              ))}
              <ol className="space-y-2">
                {rest.map((p) => (
                  <PlayerRow
                    key={p.rank}
                    player={p}
                    identityKey={p.name === displayName ? userKey : p.name}
                    leaderPoints={leader!.points}
                    isYou={p.name === displayName}
                    expanded={expanded.has(p.rank)}
                    onToggle={() => toggle(p.rank)}
                  />
                ))}
              </ol>
            </>
          )}
        </div>
      </div>

      <div className={view === 'drivers' ? undefined : 'hidden'}>
        <div className="space-y-3">
          <Notice>The 2027 season has not started yet — drivers are grouped by team below, not ranked by points.</Notice>
          <section className="carbon-panel p-3.5">
            <h2 className="text-base">2027 entry list</h2>
            <div className="mt-3 space-y-3">
              {driversByTeam.map(({ team, drivers }) => (
                <div key={team}>
                  <div className="mb-1 flex items-center gap-2 border-b border-line pb-1">
                    <span className="team-dot h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: TEAM_RAIL_COLORS[team] ?? 'var(--color-muted)' }} aria-hidden="true" />
                    <span className="micro-label text-ink">{team}</span>
                  </div>
                  <div className="divide-y divide-line/60">
                    {drivers.map((d) => (
                      <div key={d.id} className="flex items-center gap-2 py-1.5">
                        <div className="min-w-0 flex-1">
                          <DriverRow driver={{ ...d, numberNote: d.numberNote && d.numberNote.length > 20 ? 'TBD' : d.numberNote }} />
                        </div>
                        <span className="num shrink-0 text-right text-sm font-bold text-muted">—</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
