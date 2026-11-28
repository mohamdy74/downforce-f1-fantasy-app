// Driver rows and pick controls (moved out of App.tsx).

import { DRIVERS_2027, TEAM_COLORS, type Driver2027 } from '../data/season2027'
import { IconCheck, IconChevronDown, IconChevronUp, IconPlus, IconX } from './icons'

/** Driver row with a 3px team-colour bar. */
export function DriverRow({ driver, right }: { driver: Driver2027; right?: React.ReactNode }) {
  return (
    <div className="relative flex min-h-12 items-center gap-3 py-2 pl-3">
      <span aria-hidden="true" className="absolute bottom-2 left-0 top-2 w-[3px] rounded-full" style={{ background: TEAM_COLORS[driver.team] ?? '#888' }} />
      <span className="num w-9 shrink-0 text-lg font-bold text-gold">#{driver.number}</span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-base font-semibold text-ink">{driver.name}{driver.rookie ? ' · Rookie' : ''}</div>
        <div className="text-[13px] text-muted">{driver.team}</div>
        {driver.numberNote && <div className="text-xs text-gold">{driver.numberNote}</div>}
      </div>
      {right}
    </div>
  )
}

/** One row of an ordered Top 10 / Top 8 list, with 48dp reorder controls.
    P1 gets the gold treatment: gold numeral + subtle gold tint. */
export function OrderedPickRow({ driver, position, onMove, onRemove }: {
  driver: Driver2027
  position: number
  onMove: (dir: -1 | 1) => void
  onRemove: () => void
}) {
  const isP1 = position === 1
  return (
    <li className={`flex items-center gap-2 rounded-lg px-1 py-1 ${isP1 ? 'bg-gold/[0.07]' : ''}`}>
      <span className={`num w-8 shrink-0 text-center text-2xl font-bold ${isP1 ? 'text-gold' : 'text-ink'}`}>{position}</span>
      <div className="min-w-0 flex-1"><DriverRow driver={driver} /></div>
      <div className="flex shrink-0 gap-2">
        <button type="button" aria-label={`Move ${driver.name} up`} onClick={() => onMove(-1)} className="press tap-target icon-btn flex items-center justify-center">
          <IconChevronUp />
        </button>
        <button type="button" aria-label={`Move ${driver.name} down`} onClick={() => onMove(1)} className="press tap-target icon-btn flex items-center justify-center">
          <IconChevronDown />
        </button>
        <button type="button" aria-label={`Remove ${driver.name}`} onClick={onRemove} className="press tap-target icon-btn flex items-center justify-center text-danger">
          <IconX />
        </button>
      </div>
    </li>
  )
}

export function PickSelect({ label, value, onChange, exclude = [] }: {
  label: string; value: string | null; onChange: (v: string | null) => void; exclude?: string[]
}) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      <select
        className="field-select press mt-2"
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value || null)}
      >
        <option value="">— No pick yet —</option>
        {DRIVERS_2027.filter((d) => !exclude.includes(d.id)).map((d) => (
          <option key={d.id} value={d.id}>#{d.number} {d.name} — {d.team}</option>
        ))}
      </select>
    </label>
  )
}

/** Compact divider-separated "Add drivers" list (not big separate buttons). */
export function AddDriversList({ remaining, full, onAdd }: {
  remaining: Driver2027[]
  full: boolean
  onAdd: (id: string) => void
}) {
  return (
    <div className="divide-y divide-line">
      {remaining.map((d) => (
        <button key={d.id} type="button" disabled={full} onClick={() => onAdd(d.id)}
          className="press tap-target flex w-full items-center gap-2 py-1 text-left disabled:opacity-40">
          <div className="min-w-0 flex-1"><DriverRow driver={d} /></div>
          <span className="flex shrink-0 items-center gap-1 pr-1 text-sm font-semibold text-gold"><IconPlus /> Add</span>
        </button>
      ))}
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
