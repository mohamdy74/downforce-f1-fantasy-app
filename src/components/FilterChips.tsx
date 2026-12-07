// Pill chip rows: Weekend filters (Upcoming / All Rounds / Completed),
// Predict mode chips and the Standings sub-tabs (League / Drivers).
// Active state is the filter-chip language — filled red + white text
// (nav and tabs use their own, see index.css). Chip height is 48 dp —
// the app's touch minimum. Labels are the website's mono 11px bold
// uppercase.

import { scrollFadeClass, useScrollFade } from '../lib/scrollFade'

export interface ChipOption<T extends string> {
  id: T
  label: string
}

export function FilterChips<T extends string>({ options, value, onChange, ariaLabel }: {
  options: ChipOption<T>[]
  value: T
  onChange: (v: T) => void
  ariaLabel: string
}) {
  const { ref, scrolled } = useScrollFade()
  return (
    <div ref={ref} className={`${scrollFadeClass(scrolled)} flex gap-2 overflow-x-auto pb-1`} role="group" aria-label={ariaLabel}>
      {options.map((opt) => {
        const active = opt.id === value
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            aria-pressed={active}
            className={`press flex min-h-12 shrink-0 flex-col items-center justify-center rounded-full px-4 ${active ? 'bg-f1red text-on-accent' : 'border border-line bg-surface-raised text-muted'}`}
          >
            <span className="font-numbers text-2xs font-bold uppercase leading-tight tracking-wider">{opt.label}</span>
          </button>
        )
      })}
    </div>
  )
}
