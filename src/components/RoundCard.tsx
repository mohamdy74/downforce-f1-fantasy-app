// Schedule round card (GRID PULSE, spec §4.3 S1): round block + GP name
// + circuit/date + SPRINT pill + flag icon (decision D7: flag icon instead
// of track-outline art, which does not exist) + 48dp bell toggle.
// The next race gets a red border. The bell is icon-only (filled gold
// when on, outline muted when off) so the flag fits; state is conveyed
// by shape + aria-pressed, not colour alone.
// Names use the short form ("São Paulo GP") like the mockup, so they fit
// on one line next to the flag + bell.

import type { Race2027 } from '../data/season2027'
import { fmtDay } from '../lib/utils'
import { IconBell, IconFlag } from './icons'
import { StatusPill } from './StatusPill'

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
        <div className="truncate text-[13px] text-muted">
          {race.circuit} · {fmtDay(race.date)}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          {race.sprint && <StatusPill tone="gold">SPRINT</StatusPill>}
          {isNext && <StatusPill tone="red-outline">NEXT</StatusPill>}
          {race.note && <span className="text-xs font-medium text-gold">{race.note}</span>}
        </div>
      </div>
      <span className="shrink-0 text-muted" aria-hidden="true">
        <IconFlag size={20} />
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
