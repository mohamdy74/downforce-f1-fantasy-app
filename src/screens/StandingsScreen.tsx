// Standings — League (podium blocks + expandable player rows) and
// Drivers (the 2027 grid with its TBD notice). Head-to-Head lives on
// its own 1v1 tab now, not as a sub-tab here.
//
// B-01: the League view used to render a fictional leaderboard. It
// now renders the real league — which is empty until the backend
// wires it (src/lib/league.ts) — as an honest "No league yet" state
// with an invite card. The podium is gated on leaderboard.length >= 3.

import { useState } from 'react'
import { DRIVERS_2027 } from '../data/season2027'
import { loadLeaguePlayers } from '../lib/league'
import { FilterChips } from '../components/FilterChips'
import { Notice } from '../components/ui'
import { DriverRow } from '../components/DriverRow'
import { PlayerRow, PodiumBlock } from '../components/StandingsRows'
import { InviteCard } from '../components/InviteCard'

type StandingsView = 'league' | 'drivers'

export function StandingsScreen({ displayName, userKey }: { displayName: string; userKey: string }) {
  const [view, setView] = useState<StandingsView>('league')
  const [expanded, setExpanded] = useState<Set<number>>(new Set())
  const leaderboard = loadLeaguePlayers()
  const leader = leaderboard[0]
  const podium = leaderboard.slice(0, 3)
  const rest = leaderboard.slice(3)
  const gapToSecond = leader && leaderboard[1] ? leader.points - leaderboard[1].points : 0
  /* The leaderboard's own row IS the user — show their display name
     there (custom → Google → Momo) and keep the YOU tag on it. */
  const shownName = (name: string) => (name === displayName ? displayName : name)
  const toggle = (rank: number) =>
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(rank)) next.delete(rank)
      else next.add(rank)
      return next
    })

  return (
    <div className="space-y-4">
      <FilterChips
        options={[
          { id: 'league' as const, label: 'League' },
          { id: 'drivers' as const, label: 'Drivers' },
        ]}
        value={view}
        onChange={setView}
        ariaLabel="Standings view"
      />
      {/* Sub-views stay mounted like the top-level tabs, so the Drivers
          scroll position survives switching views. */}
      <div className={view === 'league' ? undefined : 'hidden'}>
        <div className="space-y-2">
          {leaderboard.length === 0 ? (
            <div className="space-y-4">
              <section className="carbon-panel empty-state p-6 text-center">
                <p className="empty-state-title">No league yet</p>
                <p className="empty-state-copy">
                  Nobody has joined your league, so there are no standings to show. Invite friends
                  and the leaderboard fills up as soon as they join.
                </p>
              </section>
              <section className="carbon-panel p-4" aria-hidden="true">
                <p className="micro-label">Podium preview</p>
                <div className="mt-3 grid grid-cols-3 items-end gap-2 text-center">
                  <div className="rounded-md bg-surface-raised px-2 py-3"><p className="num text-lg font-bold text-muted">P2</p><p className="text-2xs text-muted">— pts</p></div>
                  <div className="rounded-md bg-surface-raised px-2 py-5"><p className="num text-xl font-bold text-gold-text">P1</p><p className="text-2xs text-muted">— pts</p></div>
                  <div className="rounded-md bg-surface-raised px-2 py-2"><p className="num text-lg font-bold text-muted">P3</p><p className="text-2xs text-muted">— pts</p></div>
                </div>
              </section>
              <InviteCard identityKey={userKey} />
            </div>
          ) : (
            <>
              {/* The podium is gated on leaderboard.length >= 3 — a
                  one- or two-player league shows plain rows only. */}
              {podium.map((p) => (
                <PodiumBlock
                  key={p.rank}
                  player={{ ...p, name: shownName(p.name) }}
                  identityKey={p.name === displayName ? userKey : p.name}
                  gapToSecond={p.rank === 1 ? gapToSecond : leader!.points - p.points}
                  isYou={p.name === displayName}
                  expanded={expanded.has(p.rank)}
                  onToggle={() => toggle(p.rank)}
                />
              ))}
              <ol className="space-y-2">
                {rest.map((p) => (
                  <PlayerRow
                    key={p.rank}
                    player={{ ...p, name: shownName(p.name) }}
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
        <div className="space-y-4">
          <Notice>TBD — the 2027 season has not started. No official results exist yet, so no standings are shown. Do not treat the driver list below as a ranking.</Notice>
          <section className="carbon-panel p-4">
            <h3 className="text-base">2027 grid (alphabetical by team — not a ranking)</h3>
            <div className="my-3 border-t border-line" aria-hidden="true" />
            <div className="divide-y divide-line">
              {DRIVERS_2027.map((d, i) => (
                <div key={d.id} className="flex items-center gap-3 py-3">
                  <span className="num w-8 shrink-0 rounded-md bg-surface-raised py-1.5 text-center text-sm font-bold text-muted">{String(i + 1).padStart(2, '0')}</span>
                  <div className="min-w-0 flex-1"><DriverRow driver={d} /></div>
                  <span className="num shrink-0 text-right text-sm font-bold text-muted">TBD pts</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
