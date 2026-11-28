// Schedule round card (GRID PULSE, spec §4.3 S1): round block + GP name
// + circuit/date + SPRINT pill + track-outline chip (user reference
// 2026-11-28 — overrides spec decision D7, which used a flag icon) +
// 48dp bell toggle. The next race gets a red border and a red outline.
// The bell is icon-only (filled gold when on, outline muted when off);
// state is conveyed by shape + aria-pressed, not colour alone.
// Names use the short form ("São Paulo GP") like the mockup, so they fit
// on one line next to the chip + bell.

import type { Race2027 } from '../data/season2027'
import { fmtDay } from '../lib/utils'
import { IconBell } from './icons'
import { StatusPill } from './StatusPill'
import { TrackOutline } from './TrackOutline'

export function RoundCard({ race, isNext, reminderOn, onToggleReminder }: {
  race: Race2027
  isNext: boolean
  reminderOn: boolean
  onToggleReminder: () => void
}) {
  return (
    <article className={`panel-gp flex min-h-16 items-center gap-3 rounded-2xl border p-3.5 ${isNext ? 'border-f1red' : 'border-line'}`}>
      <span className={`num flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border text-base font-bold ${race.sprint ? 'border-gold/60 bg-gold/[0.08] text-gold' : 'border-line bg-surface-raised text-ink'}`}>
        R{race.round}
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-base font-semibold text-ink">{race.shortName} GP</div>
        <div className="truncate text-[13px] text-muted">{race.circuit}</div>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          <span className="text-[13px] text-muted">{fmtDay(race.date)}</span>
          {race.sprint && <StatusPill tone="gold">SPRINT</StatusPill>}
          {isNext && <StatusPill tone="red-outline">NEXT</StatusPill>}
          {race.note && <span className="text-xs font-medium text-gold">{race.note}</span>}
        </div>
      </div>
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-surface-at" aria-hidden="true">
        <TrackOutline circuit={race.circuit} isNext={isNext} />
      </span>
      <button
        type="button"
        aria-label={`Reminder for ${race.gp}`}
        aria-pressed={reminderOn}
        onClick={onToggleReminder}
        className={`press tap-target flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${reminderOn ? 'bg-gold text-gold-ink' : 'border border-line bg-surface-raised text-muted'}`}
      >
        <IconBell filled={reminderOn} />
      </button>
    </article>
  )
}
