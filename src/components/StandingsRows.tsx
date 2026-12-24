// Standings rows (website: podium blocks are SOLID gold/silver/bronze,
// not bordered cards with coloured text). P1–P3 are podium blocks;
// P4+ are tower rows. Every row expands to per-round mini cells
// (R1–R6 points from the player's `rounds` where the league has
// them; "—" where it doesn't — never invented). Points are ink, never
// gold: gold is P1/winner only, and the podium block itself is the
// winner's gold. Data is the real league leaderboard (empty until the
// backend wires it) — never fictional players. Movement arrows and the
// FL pill are omitted: the league data has no rank-change or
// fastest-lap values to drive them.

import type { LeaguePlayer } from '../data/season2027'
import { AvatarCircle } from './AvatarCircle'
import { t, useLang } from '../lib/i18n'
import { StatusPill } from './StatusPill'
import { IconChevronDown, IconChevronUp } from './icons'

const PODIUM: Record<number, string> = {
  1: 'bg-gold text-gold-ink',
  2: 'bg-silver text-gold-ink',
  3: 'bg-bronze text-gold-ink',
}

/** Per-round mini cells: up to the last scored round (min R1–R6). */
function RoundCells({ rounds }: { rounds?: (number | null)[] }) {
  const lastScored = rounds ? rounds.reduce<number>((last, pts, i) => (pts !== null ? i : last), -1) : -1
  const count = Math.max(6, lastScored + 1)
  const list: (number | null | undefined)[] = rounds && rounds.length > 0
    ? rounds.slice(0, count)
    : [undefined, undefined, undefined, undefined, undefined, undefined]
  return (
    <div className="grid grid-cols-6 gap-1.5">
      {list.map((pts, i) => (
        <div key={i} className="rounded-sm border border-line bg-surface-raised px-1 py-2 text-center">
          <div className="num text-2xs font-semibold text-muted">R{i + 1}</div>
          <div className="num text-sm font-bold text-ink">{pts !== undefined && pts !== null ? pts : '—'}</div>
        </div>
      ))}
    </div>
  )
}

function ExpandToggle({ expanded, label }: { expanded: boolean; label: string }) {
  // No colour class here on purpose: the chevron inherits the row's ink
  // — gold-ink (#1a1405) on the podium fills, ink on dark tower rows —
  // so it passes 3:1 non-text contrast on all three fills (Dec 7 audit
  // P1-2: text-muted was 1.30–1.71:1 on gold/silver/bronze).
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center" aria-hidden="true">
      {expanded ? <IconChevronUp /> : <IconChevronDown />}
      <span className="sr-only">{expanded ? `Hide ${label}` : `Show ${label}`}</span>
    </span>
  )
}

export function PodiumBlock({ player, identityKey, gapToSecond, isTied = false, isYou, expanded, onToggle }: {
  player: LeaguePlayer
  /** Stable identity key for the avatar colour (user key for YOU, raw name otherwise). */
  identityKey: string
  gapToSecond: number
  isTied?: boolean
  isYou: boolean
  expanded: boolean
  onToggle: () => void
}) {
  const { lang } = useLang()
  const staggerClass = player.rank === 1 ? 'df-stagger-1' : player.rank === 2 ? 'df-stagger-2' : player.rank === 3 ? 'df-stagger-3' : ''
  return (
    <div className={`rounded-md ${staggerClass} ${PODIUM[player.rank] ?? 'bg-surface-raised text-ink'}`}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-label={`${player.name}, ${player.points} points, rank ${player.rank}. ${expanded ? 'Hide' : 'Show'} round-by-round points.`}
        className="press tap-target flex w-full items-center gap-3 px-3 py-2 text-start"
      >
        <span className="num num-display flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-black/15 text-xl font-bold">P{player.rank}</span>
        <AvatarCircle name={player.name} identityKey={identityKey} size="sm" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-base font-bold uppercase">{player.name}</span>
            {isYou && <StatusPill tone="red">{t('common.you', lang)}</StatusPill>}
          </div>
          {/* Re-audit P2: the sub-line at opacity-80 was 4.31:1 on
              bronze (fails AA); full-strength gold-ink is 5.71:1. */}
          {/* UX-03: one label, one meaning. P1's number is its LEAD
              over P2; everyone else's is their DEFICIT to the leader
              — the old "GAP +4" read the same for both. */}
          <div className="mt-0.5 text-xs2 font-semibold">
            <span className="df-ltr">{player.points}</span> {t('common.pts', lang)} · {isTied ? t('standings.tied', lang) : player.rank === 1 ? `${t('standings.leadsBy', lang)} ${gapToSecond}` : `${t('standings.behind', lang)} ${gapToSecond}`}
          </div>
        </div>
        <ExpandToggle expanded={expanded} label="round points" />
      </button>
      <div className="df-accordion" data-open={expanded ? 'true' : 'false'}>
        <div className="df-accordion-inner">
          <div className="px-3 pb-3">
            <RoundCells rounds={player.rounds} />
          </div>
        </div>
      </div>
    </div>
  )
}

export function PlayerRow({ player, identityKey, leaderPoints, isYou, expanded, onToggle }: {
  player: LeaguePlayer
  /** Stable identity key for the avatar colour (user key for YOU, raw name otherwise). */
  identityKey: string
  leaderPoints: number
  isYou: boolean
  expanded: boolean
  onToggle: () => void
}) {
  const { lang } = useLang()
  const gap = leaderPoints - player.points
  return (
    <li
      className={`tower-row relative overflow-hidden ${isYou ? 'row-you' : ''}`}
      style={isYou ? { borderLeftWidth: '1px', borderLeftColor: 'rgba(255, 255, 255, 0.08)' } : undefined}
    >
      {isYou && (
        <span
          aria-hidden="true"
          className="absolute bottom-2.5 left-0 top-2.5 w-1 rounded-r-full bg-ink"
        />
      )}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-label={`${player.name}, ${player.points} points, rank ${player.rank}. ${expanded ? 'Hide' : 'Show'} round-by-round points.`}
        className="press tap-target flex min-h-12 w-full items-center gap-3 px-3 py-2 text-start"
      >
        <span className="num w-8 shrink-0 text-center text-base font-bold text-muted">P{player.rank}</span>
        <AvatarCircle name={player.name} identityKey={identityKey} size="sm" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm2 font-semibold text-ink">
              {player.name}
            </span>
            {isYou && <StatusPill tone="red">{t('common.you', lang)}</StatusPill>}
          </div>
          {/* UX-06: shortened + one line — the old "14 exact Top 10s ·
              2 poles · 6 rounds" wrapped with orphan "rounds" at 390px. */}
          <div className="whitespace-nowrap truncate text-xs2 text-muted">
            {player.exactTop10} {t('standings.exact', lang)} · {player.poles} {t('standings.poles', lang)} · {player.roundsPlayed} {t('standings.rounds', lang)}
          </div>
        </div>
        <div className="shrink-0 text-end">
          <span className="num num-display block text-lg font-bold leading-tight text-ink">{player.points}</span>
          {gap > 0 && <span className="block text-xs text-muted">(−{gap})</span>}
        </div>
        <ExpandToggle expanded={expanded} label="round points" />
      </button>
      <div className="df-accordion" data-open={expanded ? 'true' : 'false'}>
        <div className="df-accordion-inner">
          <div className="px-3 pb-3">
            <RoundCells rounds={player.rounds} />
          </div>
        </div>
      </div>
    </li>
  )
}
