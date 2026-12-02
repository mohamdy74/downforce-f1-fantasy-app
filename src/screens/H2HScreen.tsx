// 1v1 — the head-to-head duel, its own tab now (website tabs: 1v1
// after Standings). Styled like the 2026 website's H2H (user's
// screenshot): two big italic name cards with a red VS between them, a
// WINS / POINTS / BEST card under each player, then one card per round
// — most recent first — "R6 · MIAMI GP" with each player's round score.
// The round winner's score is gold, the other side ink; a tied round is
// ink on both sides. Stats are computed live from the per-round demo
// scores: WINS is the rounds this player outscored the other side,
// POINTS the sum, BEST the best single round. A duel is still never
// against yourself (same swap logic as before), and the display-name
// mapping is untouched.

import { useState } from 'react'
import { DEMO_H2H, DEMO_USER_NAME, RACES_2027 } from '../data/season2027'
import { ScreenTitle } from '../components/ScreenTitle'
import { Notice } from '../components/ui'
import { PlayerPicker } from '../components/PlayerPicker'

export function H2HScreen({ displayName, userKey }: { displayName: string; userKey: string }) {
  const names = Object.keys(DEMO_H2H)
  const [a, setA] = useState(names[0]!)
  const [b, setB] = useState(names[1]!)
  /* A player can never face themselves: each picker lists every player
     except the one on the other side, and the setters swap instead of
     duplicating — if a pick would collide with the other side, the other
     side takes the displaced player. Both sides stay populated and the
     duel always compares two different players. */
  function pickA(v: string) {
    if (v === b) setB(a)
    setA(v)
  }
  function pickB(v: string) {
    if (v === a) setA(b)
    setB(v)
  }
  const shownName = (name: string) => (name === DEMO_USER_NAME ? displayName : name)
  const ra = DEMO_H2H[a]!.rounds
  const rb = DEMO_H2H[b]!.rounds
  const n = Math.min(ra.length, rb.length)
  const sum = (xs: number[]) => xs.reduce((t, x) => t + x, 0)
  const pointsA = sum(ra)
  const pointsB = sum(rb)
  const winsA = ra.slice(0, n).filter((x, i) => x > rb[i]!).length
  const winsB = rb.slice(0, n).filter((x, i) => x > ra[i]!).length
  const bestA = Math.max(...ra)
  const bestB = Math.max(...rb)
  const statsA = [ ['WINS', winsA], ['POINTS', pointsA], ['BEST', bestA] ] as const
  const statsB = [ ['WINS', winsB], ['POINTS', pointsB], ['BEST', bestB] ] as const
  /* Most recent round first, like the website: R6 at the top. */
  const rounds = RACES_2027.slice(0, n).map((r, i) => ({ race: r, sa: ra[i]!, sb: rb[i]! })).reverse()
  return (
    <div className="space-y-4">
      <ScreenTitle>1v1</ScreenTitle>
      <div className="space-y-3">
        <Notice>DEMO DATA — sample players only.</Notice>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <PlayerPicker label="Player A" value={a} options={names.filter((x) => x !== b)} displayName={shownName} avatarKey={(raw) => (raw === DEMO_USER_NAME ? userKey : raw)} onChange={pickA} variant="hero" />
          <span className="display shrink-0 text-xl font-black italic text-f1red-text" aria-hidden="true">VS</span>
          <PlayerPicker label="Player B" value={b} options={names.filter((x) => x !== a)} displayName={shownName} avatarKey={(raw) => (raw === DEMO_USER_NAME ? userKey : raw)} onChange={pickB} variant="hero" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          {([statsA, statsB] as const).map((stats, side) => (
            <div key={side} className="carbon-panel grid grid-cols-3 px-1 py-3 text-center">
              {stats.map(([label, v], j) => {
                const other = (side === 0 ? statsB : statsA)[j]![1]
                return (
                  <div key={label} className={j > 0 ? 'border-l border-line' : undefined}>
                    <p className="text-[11px] font-bold tracking-[0.12em] text-muted">{label}</p>
                    <p className={`num num-display mt-1 text-2xl font-bold ${v > other ? 'text-gold-text' : 'text-ink'}`}>{v}</p>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
        <ol className="space-y-2">
          {rounds.map(({ race, sa, sb }) => (
            <li key={race.round} className="carbon-panel grid grid-cols-[auto_1fr_auto] items-center px-4 py-3">
              <span className={`num num-display text-left text-2xl font-bold ${sa > sb ? 'text-gold-text' : 'text-ink'}`}>{sa}</span>
              <span className="text-center text-[13px] font-semibold tracking-[0.06em] text-muted">R{race.round} · {race.shortName.toUpperCase()} GP</span>
              <span className={`num num-display text-right text-2xl font-bold ${sb > sa ? 'text-gold-text' : 'text-ink'}`}>{sb}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
