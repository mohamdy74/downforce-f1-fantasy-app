// Weekend checklist — unified green completion semantics, tinted check badges,
// optional maxPoints badge in the header, and deep links to each Predict section.
import type { PredictMode, WeekendChecklist as Checklist } from '../lib/predict'
import { IconCheck, IconChevronRight } from './icons'

interface Item {
  label: string
  mode: PredictMode
  done: boolean
  value: string
}

export function WeekendChecklist({ sprint, checklist, maxPoints, onPick, onRules, compact = false }: {
  sprint: boolean
  checklist: Checklist
  maxPoints?: number
  onPick: (mode: PredictMode) => void
  onRules: () => void
  compact?: boolean
}) {
  const items: Item[] = [
    { label: 'Pole Position', mode: 'pole', done: checklist.poleCode !== null, value: checklist.poleCode ?? 'Not picked' },
    { label: 'Top 10 Finish', mode: 'race', done: checklist.top10Count === 10, value: checklist.top10Count > 0 ? `${checklist.top10Count} / 10` : 'Not picked' },
    { label: 'Fastest Lap', mode: 'bonus', done: checklist.flCode !== null, value: checklist.flCode ?? 'Not picked' },
    { label: 'DNF Pick', mode: 'bonus', done: checklist.dnfCode !== null, value: checklist.dnfCode ?? 'Not picked' },
    ...(sprint
      ? [
          { label: 'Sprint Pole', mode: 'sprintPole' as const, done: checklist.sprintPoleCode !== null, value: checklist.sprintPoleCode ?? 'Not picked' },
          { label: 'Sprint Top 8', mode: 'sprint' as const, done: checklist.top8Count === 8, value: checklist.top8Count > 0 ? `${checklist.top8Count} / 8` : 'Not picked' },
        ]
      : []),
  ]
  const doneCount = items.filter((i) => i.done).length
  const pct = items.length > 0 ? doneCount / items.length : 0
  return (
    <section className="carbon-panel p-3.5" aria-label="Weekend checklist">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base">Weekend checklist</h2>
        <div className="flex shrink-0 items-center gap-2">
          {maxPoints !== undefined && (
            <span className="pts-badge">{maxPoints} PTS MAX</span>
          )}
          <span className="font-numbers text-sm font-bold text-ink" aria-label={`${doneCount} of ${items.length} picks saved`}>
            {doneCount}/{items.length}
          </span>
        </div>
      </div>
      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-surface-raised" aria-hidden="true">
        <div
          className="h-full w-full origin-left rounded-full bg-success transition-transform duration-200"
          style={{ transform: `scaleX(${pct})` }}
        />
      </div>
      <ul className={compact ? 'mt-1 divide-y divide-line' : 'mt-2 divide-y divide-line'}>
        {items.map((item) => (
          <li key={item.label}>
            <button
              type="button"
              onClick={() => onPick(item.mode)}
              aria-label={`${item.label}: ${item.done ? `saved, ${item.value}` : item.value} — open in Predict`}
              className={`press flex min-h-11 w-full items-center justify-between gap-2 text-left ${compact ? 'py-1' : 'py-2'}`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${item.done ? 'border-success/40 bg-success/15 text-success' : 'border-line bg-transparent'}`}
                  aria-hidden="true"
                >
                  {item.done ? <IconCheck /> : null}
                </span>
                <span className="truncate text-sm font-bold uppercase tracking-wide text-ink">{item.label}</span>
              </span>
              <span className="flex shrink-0 items-center gap-1">
                <span className={`font-numbers text-sm font-bold ${item.done ? 'text-ink' : 'text-muted'}`}>{item.value}</span>
                <span className="text-muted" aria-hidden="true"><IconChevronRight /></span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onRules}
        className="press tap-target mt-1 flex items-center gap-1 text-sm font-bold text-f1red-text"
      >
        How scoring works →
      </button>
    </section>
  )
}
