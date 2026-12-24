// 1v1 — the head-to-head duel, its own tab now (website tabs: 1v1
// after Standings). Styled like the 2026 website's H2H (user's
// screenshot): two big italic name cards with a red VS between them, a
// WINS / POINTS / BEST card under each player, then one card per round
// — most recent first — "R6 · MIAMI GP" with each player's round score.
// The round winner's score is gold, the other side ink; a tied round is
// ink on both sides. Stats are computed live from the players' per-round
// scores: WINS is the rounds this player outscored the other side,
// POINTS the sum, BEST the best single round. A duel is still never
// against yourself (same swap logic as before), and the display-name
// mapping is untouched.
//
// B-01: the pickers used to compare fictional players. Until the
// league exists they are disabled with a "Pick an opponent from your
// league" empty state. p-05: the stat values are ink
// with a red ▲/▼ delta — gold stays on the round winner only, so a
// screen no longer carries 6–7 gold numerals.

import { useEffect, useState } from 'react'
import { RACES_2027, type LeaguePlayer } from '../data/season2027'
import { loadLeagueMembers, loadLeaguePlayers, type LeagueMember } from '../lib/league'
import { PlayerPicker } from '../components/PlayerPicker'

export function H2HScreen({ displayName, userKey }: { displayName: string; userKey: string }) {
  const [players, setPlayers] = useState<LeaguePlayer[]>([])
  const [members, setMembers] = useState<LeagueMember[]>([])
  const [leagueState, setLeagueState] = useState<'loading' | 'ready' | 'error'>('loading')
  /* Selection is by userId — display names may duplicate. */
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  useEffect(() => {
    let cancelled = false
    Promise.all([loadLeaguePlayers(), loadLeagueMembers()])
      .then(([loadedPlayers, loadedMembers]) => {
        if (cancelled) return
        setPlayers(loadedPlayers)
        setMembers(loadedMembers)
        setLeagueState('ready')
      })
      .catch(() => {
        if (!cancelled) setLeagueState('error')
      })
    return () => {
      cancelled = true
    }
  }, [])
  const memberIds = members.map((m) => m.userId)
  const firstMemberId = members[0]?.userId ?? ''
  const secondMemberId = members[1]?.userId ?? ''
  useEffect(() => {
    if (!a && firstMemberId) setA(firstMemberId)
    if (!b && secondMemberId) setB(secondMemberId)
  }, [a, b, firstMemberId, secondMemberId])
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
  const byId = (userId: string): LeaguePlayer | undefined => players.find((p) => p.userId === userId)
  const nameOf = (userId: string) =>
    userId === userKey ? displayName : members.find((m) => m.userId === userId)?.name ?? byId(userId)?.name ?? 'Player'
  const ra = byId(a)?.rounds ?? []
  const rb = byId(b)?.rounds ?? []
  /* Only rounds scored for BOTH sides count toward the duel. */
  const scored = RACES_2027
    .map((race, i) => ({ race, sa: ra[i] ?? null, sb: rb[i] ?? null }))
    .filter((r): r is { race: typeof r.race; sa: number; sb: number } => r.sa !== null && r.sb !== null)
  const sum = (xs: number[]) => xs.reduce((t, x) => t + x, 0)
  const pointsA = sum(scored.map((r) => r.sa))
  const pointsB = sum(scored.map((r) => r.sb))
  const winsA = scored.filter((r) => r.sa > r.sb).length
  const winsB = scored.filter((r) => r.sb > r.sa).length
  const bestA = scored.length > 0 ? Math.max(...scored.map((r) => r.sa)) : 0
  const bestB = scored.length > 0 ? Math.max(...scored.map((r) => r.sb)) : 0
  const comparisons = [
    { label: 'WINS', a: winsA, b: winsB },
    { label: 'POINTS', a: pointsA, b: pointsB },
    { label: 'BEST', a: bestA, b: bestB },
  ] as const
  /* Most recent round first, like the website: R6 at the top. */
  const rounds = [...scored].reverse()
  const leagueEmpty = leagueState === 'ready' && members.length === 0
  return (
    <div className="space-y-3">
      <h1 className="sr-only">Head-to-head</h1>
      {leagueState === 'loading' ? (
        <section className="carbon-panel p-4 text-center" role="status">
          <p className="empty-state-copy">Loading your league…</p>
        </section>
      ) : leagueState === 'error' ? (
        <section className="carbon-panel p-4 text-center" role="alert">
          <p className="empty-state-title">League unavailable</p>
          <p className="empty-state-copy">
            The league could not be loaded. Check your connection and reopen this tab.
          </p>
        </section>
      ) : leagueEmpty ? (
        <div className="space-y-3">
          <section className="carbon-panel empty-state p-5 text-center">
            <p className="empty-state-title">Your first duel starts here</p>
            <p className="empty-state-copy">
              Leagues launch soon — pick a rival and compare every round once the season opens.
            </p>
          </section>
          <section className="carbon-panel p-3.5" aria-hidden="true">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-center">
              <div className="rounded-md border border-line/60 border-t-2 border-t-f1red/60 bg-surface-raised px-2 py-4"><p className="num text-lg font-bold text-ink">YOU</p><p className="text-2xs text-muted">— pts</p></div>
              <span className="display text-xl font-black italic text-f1red-text">VS</span>
              <div className="rounded-md border border-line/60 bg-surface-raised px-2 py-4"><p className="num text-lg font-bold text-muted">?</p><p className="text-2xs text-muted">rival</p></div>
            </div>
          </section>
          <section className="carbon-panel p-3.5">
            <p className="micro-label">How a duel scores</p>
            <p className="mt-2 text-sm leading-relaxed text-muted">Every round, your prediction points face your rival's. Most points wins the round — wins, total points and best round decide the duel.</p>
          </section>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <PlayerPicker label="Player A" value={a} options={memberIds.filter((x) => x !== b)} displayName={nameOf} avatarKey={(id) => (id === userKey ? userKey : id)} onChange={pickA} variant="hero" />
            <span className="display shrink-0 text-xl font-black italic text-f1red-text" aria-hidden="true">VS</span>
            <PlayerPicker label="Player B" value={b} options={memberIds.filter((x) => x !== a)} displayName={nameOf} avatarKey={(id) => (id === userKey ? userKey : id)} onChange={pickB} variant="hero" />
          </div>
          <section className="carbon-panel df-fade-up space-y-3.5 p-4" aria-label="Duel comparison">
            {comparisons.map(({ label, a: valA, b: valB }) => {
              const safeA = Math.max(0, valA)
              const safeB = Math.max(0, valB)
              const total = safeA + safeB
              const ratioA = total > 0 ? safeA / total : 0
              const ratioB = total > 0 ? safeB / total : 0
              const leadA = valA > valB
              const leadB = valB > valA
              return (
                <div key={label} className="space-y-1.5">
                  <div className="grid grid-cols-[1fr_auto_1fr] items-baseline gap-2">
                    <span className={`num num-display text-left text-2xl font-bold ${leadA ? 'text-f1red-text' : 'text-ink'}`}>
                      {valA}
                    </span>
                    <span className="micro-label text-center">{label}</span>
                    <span className={`num num-display text-right text-2xl font-bold ${leadB ? 'text-f1red-text' : 'text-ink'}`}>
                      {valB}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1" aria-hidden="true">
                    <div className="h-1.5 overflow-hidden rounded-full bg-surface-raised">
                      <div
                        className={`df-bar-fill h-full w-full origin-right rounded-full ${leadA ? 'bg-f1red' : 'bg-ink/35'}`}
                        style={{ transform: `scaleX(${ratioA})` }}
                      />
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-surface-raised">
                      <div
                        className={`df-bar-fill h-full w-full origin-left rounded-full ${leadB ? 'bg-f1red' : 'bg-ink/35'}`}
                        style={{ transform: `scaleX(${ratioB})` }}
                      />
                    </div>
                  </div>
                  <span className="sr-only">
                    {label}: {nameOf(a)} {valA}, {nameOf(b)} {valB}.{' '}
                    {leadA ? `${nameOf(a)} leads by ${valA - valB}` : leadB ? `${nameOf(b)} leads by ${valB - valA}` : 'Tied'}
                  </span>
                </div>
              )
            })}
            {scored.length === 0 && (
              <p className="border-t border-line pt-2.5 text-center text-xs text-muted">
                No scored rounds yet — bars update live after each race.
              </p>
            )}
          </section>
          <ol className="space-y-2">
            {rounds.map(({ race, sa, sb }) => (
              <li key={race.round} className="carbon-panel grid grid-cols-[auto_1fr_auto] items-center px-4 py-3">
                <span className={`num num-display text-left text-2xl font-bold ${sa > sb ? 'text-gold-text' : sa < sb ? 'text-muted' : 'text-ink'}`}>{sa}</span>
                <span className="text-center text-xs2 font-semibold tracking-[0.06em] text-muted">R{race.round} · {race.shortName.toUpperCase()} GP</span>
                <span className={`num num-display text-right text-2xl font-bold ${sb > sa ? 'text-gold-text' : sb < sa ? 'text-muted' : 'text-ink'}`}>{sb}</span>
              </li>
            ))}
          </ol>
          {/* P3-25: a round total can be negative — the −15 no-submission
              penalty (and per-place negatives) mean a low or minus score
              is a real result, not a bug. */}
          <p className="mt-2 text-sm leading-relaxed text-muted">A round can score below zero — missing the Top 10 costs −15 points, and wrong places lose points too.</p>
        </div>
      )}
    </div>
  )
}
