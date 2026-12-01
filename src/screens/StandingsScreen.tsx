// Standings — League (podium blocks + expandable player rows) and
// Drivers (the 2027 grid with its TBD notice). Head-to-Head lives on
// its own 1v1 tab now, not as a sub-tab here.

import { useState } from 'react'
import { DEMO_LEADERBOARD, DEMO_USER_NAME, DRIVERS_2027 } from '../data/season2027'
import { ScreenTitle } from '../components/ScreenTitle'
import { FilterChips } from '../components/FilterChips'
import { Notice } from '../components/ui'
import { DriverRow } from '../components/DriverRow'
import { PlayerRow, PodiumBlock } from '../components/StandingsRows'

type StandingsView = 'league' | 'drivers'

export function StandingsScreen({ displayName, userKey }: { displayName: string; userKey: string }) {
  const [view, setView] = useState<StandingsView>('league')
  const [expanded, setExpanded] = useState<Set<number>>(new Set())
  const leader = DEMO_LEADERBOARD[0]!
  const podium = DEMO_LEADERBOARD.slice(0, 3)
  const rest = DEMO_LEADERBOARD.slice(3)
  const gapToSecond = leader.points - DEMO_LEADERBOARD[1]!.points
  /* The demo leaderboard's "Momo" row IS the user — show their display
     name there (custom → Google → Momo) and keep the YOU tag on it.
     Other demo players keep their names. */
  const shownName = (name: string) => (name === DEMO_USER_NAME ? displayName : name)
  const toggle = (rank: number) =>
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(rank)) next.delete(rank)
      else next.add(rank)
      return next
    })

  return (
    <div className="space-y-4">
      <ScreenTitle>Standings</ScreenTitle>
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
          <Notice>DEMO DATA — sample players only.</Notice>
          {podium.map((p) => (
            <PodiumBlock
              key={p.rank}
              player={{ ...p, name: shownName(p.name) }}
              identityKey={p.name === DEMO_USER_NAME ? userKey : p.name}
              gapToSecond={p.rank === 1 ? gapToSecond : leader.points - p.points}
              isYou={p.name === DEMO_USER_NAME}
              expanded={expanded.has(p.rank)}
              onToggle={() => toggle(p.rank)}
            />
          ))}
          <ol className="space-y-2">
            {rest.map((p) => (
              <PlayerRow
                key={p.rank}
                player={{ ...p, name: shownName(p.name) }}
                identityKey={p.name === DEMO_USER_NAME ? userKey : p.name}
                leaderPoints={leader.points}
                isYou={p.name === DEMO_USER_NAME}
                expanded={expanded.has(p.rank)}
                onToggle={() => toggle(p.rank)}
              />
            ))}
          </ol>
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
