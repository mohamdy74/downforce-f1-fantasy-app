// Pill chip rows: Weekend filters (Upcoming / All Rounds / Completed),
// Predict mode chips and the Standings sub-tabs (League / Drivers).
// ONE active-state language (website override): selected = red fill +
// white text. Two-line chips show a status line (Open / Done ✓).
// Chip height is 48 dp — the app's touch minimum. Labels are the
// website's mono 11px bold uppercase.

export interface ChipOption<T extends string> {
  id: T
  label: string
  /** Second line, e.g. "Open" / "Done". */
  sub?: string
  done?: boolean
}

export function FilterChips<T extends string>({ options, value, onChange, ariaLabel }: {
  options: ChipOption<T>[]
  value: T
  onChange: (v: T) => void
  ariaLabel: string
}) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={ariaLabel}>
      {options.map((opt) => {
        const active = opt.id === value
        const subClass = opt.sub
          ? active
            ? 'text-white/70'
            : opt.done
              ? 'text-success'
              : 'text-muted'
          : ''
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            aria-pressed={active}
            className={`press flex min-h-12 shrink-0 flex-col items-center justify-center rounded-full px-4 ${opt.sub ? 'py-1' : ''} ${active ? 'bg-f1red text-on-accent' : 'border border-line bg-surface-raised text-muted'}`}
          >
            <span className="font-numbers text-[11px] font-bold uppercase leading-tight tracking-wider">{opt.label}</span>
            {opt.sub && (
              <span className={`text-[11px] font-semibold leading-tight ${subClass}`}>
                {opt.done ? '✓ ' : ''}{opt.sub}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
