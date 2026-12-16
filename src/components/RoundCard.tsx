// Weekend round card (website carbon-panel): round block + GP name +
// circuit/date + SPRINT pill + track-outline chip + 48dp bell toggle.
// The next race gets a red border; a finished race gets a green
// COMPLETED pill. The bell is icon-only (filled red when on, outline
// muted when off); state is conveyed by shape + aria-pressed, not
// colour alone. Names use the short form ("São Paulo GP") and carry a
// title fallback so a truncated name (e.g. "United States GP") is
// still fully readable. Tapping the card (not the bell) opens the
// race-detail view.

import { memo } from 'react'
import type { Race2027 } from '../data/season2027'
import { fmtDay } from '../lib/utils'
import { IconBell } from './icons'
import { StatusPill } from './StatusPill'
import { TrackOutline } from './TrackOutline'

/* FE-11: memoized — the 24 thumbnails already read the FE-01 layout
   cache, but the card itself re-rendered on every filter change and
   bell toggle. The callbacks take (round)/(race) instead of closing
   over the row, so WeekendScreen can pass stable useCallback
   identities and memo() actually skips the untouched cards. */
export const RoundCard = memo(function RoundCard({ race, isNext, isCompleted, reminderOn, onToggleReminder, onOpen }: {
  race: Race2027
  isNext: boolean
  isCompleted: boolean
  reminderOn: boolean
  onToggleReminder: (round: number) => void
  onOpen: (race: Race2027) => void
}) {
  return (
    <article className={`cv-auto carbon-panel flex min-h-16 items-center gap-3 p-3 ${isNext ? 'border-f1red' : ''}`}>
      <button
        type="button"
        onClick={() => onOpen(race)}
        // Name from content (Label-in-Name): R-number, name, circuit,
        // day and pills are all inside the button.
        className="press tap-target flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <span className="num flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-line bg-surface-raised text-base font-bold text-ink">
          R{race.round}
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-base font-semibold text-ink" title={race.gp}>{race.shortName} GP</div>
          <div className="truncate text-xs2 text-muted">{race.circuit}</div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span className="text-xs2 text-muted">{fmtDay(race.date)}</span>
            {race.sprint && <StatusPill tone="red-outline">SPRINT</StatusPill>}
            {isCompleted && <StatusPill tone="green">COMPLETED</StatusPill>}
            {isNext && <StatusPill tone="red">NEXT</StatusPill>}
          </div>
        </div>
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-surface-raised" aria-hidden="true">
          <TrackOutline circuit={race.circuit} />
        </span>
      </button>
      <button
        type="button"
        aria-label={`Reminder for ${race.gp}`}
        aria-pressed={reminderOn}
        onClick={() => onToggleReminder(race.round)}
        className={`press tap-target flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${reminderOn ? 'bg-f1red text-on-accent' : 'border border-line bg-surface-raised text-muted'}`}
      >
        <IconBell filled={reminderOn} />
      </button>
    </article>
  )
})
