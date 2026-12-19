// Pill chip rows: Weekend filters (Upcoming / All Rounds / Completed)
// and the Standings sub-tabs (League / Drivers). Active state is the
// filter-chip language — filled red + white text (nav and tabs use
// their own, see index.css). Separate capsules, compact (user
// 2026-12-19: shrink the capsule a bit, expand the word slightly) —
// 36dp tall, 12px side padding, label stays the website's mono 11px
// bold uppercase at 0.08em letter-spacing.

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
            className={`press flex min-h-9 shrink-0 flex-col items-center justify-center rounded-full px-3 ${active ? 'bg-f1red text-on-accent' : 'border border-line bg-surface-raised text-muted'}`}
          >
            <span className="font-numbers text-2xs font-bold uppercase leading-tight tracking-[0.08em]">{opt.label}</span>
          </button>
        )
      })}
    </div>
  )
}
