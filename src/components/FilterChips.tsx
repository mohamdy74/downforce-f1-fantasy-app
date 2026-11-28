// Pill chip rows: Schedule filters (Upcoming / All Rounds / Completed),
// Predict mode chips (Sprint Pole / Sprint / Pole / Race) and the
// Standings sub-tabs (League / Drivers / Head-to-Head).
// Selected = white fill + dark text (GP Schedule, spec §4.3 S1).
// Two-line chips show a status line (Open / Done ✓).
// Chip height is 48 dp — the app's touch minimum (raised from 40 dp in
// the 2026-11-28 perf pass; the old 40 dp was a documented deviation).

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
            ? opt.done
              ? 'text-green-800'
              : 'text-neutral-600'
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
            className={`press flex min-h-12 shrink-0 flex-col items-center justify-center rounded-full px-4 ${opt.sub ? 'py-1' : ''} ${active ? 'bg-white text-black' : 'border border-line bg-surface-raised text-muted'}`}
          >
            <span className="text-[13px] font-bold leading-tight">{opt.label}</span>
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
