// Driver rows and pick controls (moved out of App.tsx).

import { useEffect, useId, useRef, useState } from 'react'
import { DRIVERS_2027, TEAM_COLORS, driverById, type Driver2027 } from '../data/season2027'
import { IconCheck, IconChevronDown, IconChevronUp, IconPlus, IconX } from './icons'

/** The 11 teams, in grid order (DRIVERS_2027 is alphabetical by team). */
const TEAM_NAMES = [...new Set(DRIVERS_2027.map((d) => d.team))]

/** Driver row with a 3px team-colour bar. Team stays on one line (truncated,
    never wrapped) and a number note renders as a compact inline pill, so
    every row is exactly two text lines tall. */
export function DriverRow({ driver, right }: { driver: Driver2027; right?: React.ReactNode }) {
  return (
    <div className="relative flex min-h-12 items-center gap-3 py-2 pl-3">
      <span aria-hidden="true" className="absolute bottom-2 left-0 top-2 w-[3px] rounded-full" style={{ background: TEAM_COLORS[driver.team] ?? '#888' }} />
      <span className="num w-9 shrink-0 text-lg font-bold text-gold">#{driver.number}</span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-base font-semibold text-ink" title={driver.name + (driver.rookie ? ' · Rookie' : '')}>{driver.name}{driver.rookie ? ' · Rookie' : ''}</div>
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="truncate whitespace-nowrap text-[13px] text-muted">{driver.team}</span>
          {driver.numberNote && (
            <span title={driver.numberNote} className="max-w-[120px] shrink-0 truncate rounded-full border border-gold/40 px-1.5 py-px text-[10px] font-semibold leading-4 text-gold">{driver.numberNote}</span>
          )}
        </div>
      </div>
      {right}
    </div>
  )
}

/** One row of an ordered Top 10 / Top 8 list. Flat layout (no nested
    DriverRow — the nesting duplicated the #number column and squeezed the
    name to ~55px): position numeral + team-colour bar + last name + one
    team line, then three compact 36px action buttons whose hit area is
    expanded to the full 48dp via .hit-48. Fixed h-14 so every row is the
    same height and buttons stay vertically centred. P1 keeps the gold
    numeral + subtle gold tint. */
export function OrderedPickRow({ driver, position, onMove, onRemove }: {
  driver: Driver2027
  position: number
  onMove: (dir: -1 | 1) => void
  onRemove: () => void
}) {
  const isP1 = position === 1
  const lastName = driver.name.split(' ').slice(-1)[0]!
  return (
    <li className={`flex h-14 items-center gap-2 rounded-lg px-1 ${isP1 ? 'bg-gold/[0.07]' : ''}`}>
      <span className={`num w-6 shrink-0 text-center text-xl font-bold ${isP1 ? 'text-gold' : 'text-ink'}`}>{position}</span>
      <span aria-hidden="true" className="h-9 w-[3px] shrink-0 rounded-full" style={{ background: TEAM_COLORS[driver.team] ?? '#888' }} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-base font-semibold text-ink" title={driver.name}>{lastName}</div>
        <div className="flex min-w-0 items-center gap-1">
          <span className="truncate whitespace-nowrap text-[11px] text-muted">{driver.team} · #{driver.number}</span>
          {driver.numberNote && (
            <span title={driver.numberNote} className="shrink-0 rounded-full border border-gold/40 px-1 py-px text-[10px] font-semibold leading-4 text-gold">TBD</span>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button type="button" aria-label={`Move ${driver.name} up`} onClick={() => onMove(-1)} className="press hit-48 icon-btn flex h-9 w-9 items-center justify-center">
          <IconChevronUp />
        </button>
        <button type="button" aria-label={`Move ${driver.name} down`} onClick={() => onMove(1)} className="press hit-48 icon-btn flex h-9 w-9 items-center justify-center">
          <IconChevronDown />
        </button>
        <button type="button" aria-label={`Remove ${driver.name}`} onClick={onRemove} className="press hit-48 icon-btn flex h-9 w-9 items-center justify-center text-danger">
          <IconX />
        </button>
      </div>
    </li>
  )
}

/** Bonus-pick driver picker (Race mode: Pole / Fastest Lap / DNF).
    The native <select> opened the OS-white sheet with no team colours,
    so this is a custom in-app bottom sheet with the same props, values
    and save rules — only the presentation changed. The closed field
    shows the team-colour bar + "#N Name — Team"; the sheet lists all
    22 drivers with team-colour bars and a gold selected state. Focus
    moves into the sheet on open and back to the trigger on close;
    Escape and the backdrop close it. */
export function PickSelect({ label, value, onChange, exclude = [] }: {
  label: string; value: string | null; onChange: (v: string | null) => void; exclude?: string[]
}) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)
  const labelId = useId()
  const drivers = DRIVERS_2027.filter((d) => !exclude.includes(d.id))
  const selected = value ? driverById(value) : undefined

  function close() {
    setOpen(false)
  }
  function pick(v: string | null) {
    onChange(v)
    close()
  }

  useEffect(() => {
    if (!open) return
    sheetRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    document.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      triggerRef.current?.focus()
    }
  }, [open ])

  return (
    <div>
      <span className="field-label" id={labelId}>{label}</span>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-labelledby={labelId}
        onClick={() => setOpen(true)}
        className="press mt-2 flex min-h-12 w-full items-center gap-2 rounded-xl border border-line bg-surface-raised px-3 text-left"
      >
        {selected ? (
          <>
            <span aria-hidden="true" className="h-9 w-[3px] shrink-0 rounded-full" style={{ background: TEAM_COLORS[selected.team] ?? '#888' }} />
            <span className="min-w-0 flex-1 truncate text-base font-semibold text-ink">#{selected.number} {selected.name} — {selected.team}</span>
          </>
        ) : (
          <span className="min-w-0 flex-1 truncate text-base text-muted">— No pick yet —</span>
        )}
        <span className="shrink-0 text-muted" aria-hidden="true"><IconChevronDown /></span>
      </button>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center">
          <button type="button" aria-label={`Close ${label} picker`} onClick={close} className="absolute inset-0 bg-black/70" />
          <div
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            tabIndex={-1}
            className="relative w-full max-w-xl rounded-t-2xl border border-line bg-surface-elevated shadow-elevated"
          >
            <div aria-hidden="true" className="mx-auto mt-2.5 h-1 w-9 rounded-full bg-white/25" />
            <div className="flex items-center justify-between px-4 pb-1 pt-3">
              <h3 className="text-base font-bold tracking-[0.08em]">{label}</h3>
              <button type="button" onClick={close} aria-label="Close picker" className="press hit-48 icon-btn flex h-9 w-9 items-center justify-center">
                <IconX />
              </button>
            </div>
            <ul role="listbox" aria-label={label} className="max-h-[62dvh] overflow-y-auto px-2 pb-4 pt-1">
              <li>
                <button
                  type="button"
                  role="option"
                  aria-selected={value === null}
                  onClick={() => pick(null)}
                  className={`press flex min-h-12 w-full items-center gap-3 rounded-xl border px-2 text-left ${value === null ? 'row-selected border-gold' : 'border-transparent'}`}
                >
                  <span className="min-w-0 flex-1 truncate text-base text-muted">— No pick yet —</span>
                  {value === null ? (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold text-gold-ink" aria-hidden="true"><IconCheck /></span>
                  ) : (
                    <span className="h-8 w-8 shrink-0 rounded-full border border-line" aria-hidden="true" />
                  )}
                </button>
              </li>
              {drivers.map((d) => (
                <li key={d.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={value === d.id}
                    onClick={() => pick(d.id)}
                    className={`press flex w-full items-center gap-3 rounded-xl border px-2 py-1 text-left ${value === d.id ? 'row-selected border-gold' : 'border-transparent'}`}
                  >
                    <div className="min-w-0 flex-1"><DriverRow driver={d} /></div>
                    {value === d.id ? (
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold text-gold-ink" aria-hidden="true"><IconCheck /></span>
                    ) : (
                      <span className="h-8 w-8 shrink-0 rounded-full border border-line" aria-hidden="true" />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}

/** Compact divider-separated "Add drivers" list (not big separate buttons).
    Team filter (Top 10 / Top 8 add lists only): a horizontal chip row —
    "All" first, then one chip per team with its colour dot — above the
    list, FilterChips pattern/style (40dp chips, horizontal scroll).
    Selected = gold border + gold tint, keeping the colour dot. Filtering
    only: pick/reorder/save/localStorage untouched. The single-pick lists
    and the bonus-picker sheet do NOT get this filter. */
export function AddDriversList({ remaining, full, onAdd }: {
  remaining: Driver2027[]
  full: boolean
  onAdd: (id: string) => void
}) {
  const [teamFilter, setTeamFilter] = useState<string | null>(null)
  const visible = remaining.filter((d) => teamFilter === null || d.team === teamFilter)
  return (
    <div>
      <div className="flex gap-2 overflow-x-auto pb-2 pt-2" role="group" aria-label="Filter drivers by team">
        <button
          type="button"
          onClick={() => setTeamFilter(null)}
          aria-pressed={teamFilter === null}
          className={`press flex min-h-10 shrink-0 items-center rounded-full border px-3.5 text-[13px] font-bold ${teamFilter === null ? 'row-selected border-gold text-ink' : 'border-line bg-surface-raised text-muted'}`}
        >
          All
        </button>
        {TEAM_NAMES.map((t) => {
          const active = teamFilter === t
          return (
            <button
              key={t}
              type="button"
              onClick={() => setTeamFilter(t)}
              aria-pressed={active}
              className={`press flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-3.5 text-[13px] font-bold ${active ? 'row-selected border-gold text-ink' : 'border-line bg-surface-raised text-muted'}`}
            >
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: TEAM_COLORS[t] ?? '#888' }} aria-hidden="true" />
              {t}
            </button>
          )
        })}
      </div>
      <div className="divide-y divide-line">
        {visible.map((d) => (
          <button key={d.id} type="button" disabled={full} onClick={() => onAdd(d.id)}
            className="press tap-target flex w-full items-center gap-2 py-1 text-left disabled:opacity-40">
            <div className="min-w-0 flex-1"><DriverRow driver={d} /></div>
            <span className="flex shrink-0 items-center gap-1 pr-1 text-sm font-semibold text-gold"><IconPlus /> Add</span>
          </button>
        ))}
        {remaining.length > 0 && visible.length === 0 && (
          <p className="py-3 text-center text-sm text-muted">All {teamFilter} drivers are already in your list.</p>
        )}
      </div>
    </div>
  )
}

/** Single-pick driver row (GP Predict modes): tap to select; the selected
    row gets a gold border + gold-brown tint + gold check. */
export function DriverSelectRow({ driver, selected, onSelect }: {
  driver: Driver2027
  selected: boolean
  onSelect: () => void
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        aria-label={`Select ${driver.name} for this pick`}
        className={`press flex w-full items-center gap-3 rounded-xl border px-2 py-1 text-left ${selected ? 'row-selected border-gold' : 'panel-gp border-line'}`}
      >
        <div className="min-w-0 flex-1"><DriverRow driver={driver} /></div>
        {selected ? (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold text-gold-ink" aria-hidden="true">
            <IconCheck />
          </span>
        ) : (
          <span className="h-8 w-8 shrink-0 rounded-full border border-line" aria-hidden="true" />
        )}
      </button>
    </li>
  )
}
