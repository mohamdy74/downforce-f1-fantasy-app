// Driver rows and pick controls (moved out of App.tsx).

import { memo, useEffect, useId, useMemo, useRef, useState } from 'react'
import { DRIVERS_2027, TEAMS_2027, TEAM_COLORS, TEAM_RAIL_COLORS, driverById, teamTextVar, type Driver2027 } from '../data/season2027'
import { useBottomSheet } from '../lib/useBottomSheet'
import { OptionCheck } from './OptionCheck'
import { IconChevronDown, IconChevronUp, IconPlus, IconX } from './icons'

/** Driver row with a 4px team-colour rail (website: 4px left border).
    The driver number is in the team's TEXT colour (website: driver code
    in team colour — the lightened token, never a failing raw colour).
    Team stays on one line (truncated, never wrapped); a number note
    renders as a pill that WRAPS (UX-09) — the full text is reachable
    on touch, where the old truncated pill + `title` hover was not.
    FE-09: memoized — a search keystroke re-renders the list, not
    every row. */
export const DriverRow = memo(function DriverRow({ driver, right }: { driver: Driver2027; right?: React.ReactNode }) {
  return (
    <div className="relative flex min-h-12 items-center gap-3 py-2 pl-3">
      <span aria-hidden="true" className="team-rail absolute bottom-2 left-0 top-2 w-1 rounded-full" style={{ background: TEAM_RAIL_COLORS[driver.team] ?? 'var(--color-muted)' }} />
      <span className="num w-9 shrink-0 text-lg font-bold" style={{ color: teamTextVar(driver.team) }}>#{driver.number}</span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-base font-semibold text-ink" title={driver.name + (driver.rookie ? ' · Rookie' : '')}>{driver.name}{driver.rookie ? ' · Rookie' : ''}</div>
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="truncate whitespace-nowrap text-[13px] text-muted">{driver.team}</span>
          {driver.numberNote && (
            <span className="min-w-0 rounded-full border border-line px-1.5 py-px text-[11px] font-semibold leading-4 break-words text-muted">{driver.numberNote}</span>
          )}
        </div>
      </div>
      {right}
    </div>
  )
})

/** One row of an ordered Top 10 / Top 8 list. Flat layout (no nested
    DriverRow — the nesting duplicated the #number column and squeezed the
    name to ~55px): position numeral + team-colour rail + last name + one
    team line, then three compact 36px action buttons whose hit area is
    expanded to the full 48dp via .hit-48. The buttons sit 12px apart
    (gap-3) so the 6px-per-side hit expansions exactly touch and never
    overlap. Fixed h-14 so every row is the same height and buttons stay
    vertically centred. P1 keeps the gold numeral + subtle gold tint —
    gold is P1/winner only, and this is P1. */
export function OrderedPickRow({ driver, position, isLast = false, onMove, onRemove }: {
  driver: Driver2027
  position: number
  /** True on the list's last row — its Move-down button is disabled. */
  isLast?: boolean
  onMove: (dir: -1 | 1) => void
  onRemove: () => void
}) {
  const isP1 = position === 1
  const lastName = driver.name.split(' ').slice(-1)[0]!
  return (
    <li className={`flex h-14 items-center gap-2 rounded-lg px-1 ${isP1 ? 'bg-gold/[0.07]' : ''}`}>
      <span className={`num w-6 shrink-0 text-center text-xl font-bold ${isP1 ? 'text-gold-text' : 'text-ink'}`}>{position}</span>
      <span aria-hidden="true" className="team-rail h-9 w-1 shrink-0 rounded-full" style={{ background: TEAM_RAIL_COLORS[driver.team] ?? 'var(--color-muted)' }} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-base font-semibold text-ink" title={driver.name}>{lastName}</div>
        <div className="flex min-w-0 items-center gap-1">
          <span className="truncate whitespace-nowrap text-[11px] text-muted">{driver.team} · #{driver.number}</span>
          {driver.numberNote && (
            <span title={driver.numberNote} className="shrink-0 rounded-full border border-line px-1 py-px text-[11px] font-semibold leading-4 text-muted">TBD</span>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {/* A11Y-08: move buttons are disabled at the list edges (with
            visible dimming) — pressing Move-up on P1 used to do
            nothing with no feedback. */}
        <button type="button" aria-label={`Move ${driver.name} up`} disabled={position === 1} onClick={() => onMove(-1)} className="press hit-48 icon-btn flex h-9 w-9 items-center justify-center disabled:opacity-40">
          <IconChevronUp />
        </button>
        <button type="button" aria-label={`Move ${driver.name} down`} disabled={isLast} onClick={() => onMove(1)} className="press hit-48 icon-btn flex h-9 w-9 items-center justify-center disabled:opacity-40">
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
    shows the team-colour rail + "#N Name — Team"; the sheet lists all
    22 drivers with team-colour rails and a red selected state. Focus
    moves into the sheet on open and back to the trigger on close;
    Escape and the backdrop close it. */
export function PickSelect({ label, value, onChange, exclude = [] }: {
  label: string; value: string | null; onChange: (v: string | null) => void; exclude?: string[]
}) {
  const { open, openSheet, closeSheet, sheetRef, triggerRef } = useBottomSheet()
  const labelId = useId()
  /* A11Y-06: the trigger's accessible name includes the current value
     (label + value ids), so SRs hear e.g. "Pole position (Q3 winner)
     #4 Lando Norris — McLaren" instead of the label alone whether a
     driver is picked or not. */
  const valueId = useId()
  const drivers = DRIVERS_2027.filter((d) => !exclude.includes(d.id))
  const selected = value ? driverById(value) : undefined
  /* Re-audit P2: search across the 22 drivers (name or team) — the
     sheet had no way to find a driver except scrolling. */
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const visibleDrivers = q === '' ? drivers : drivers.filter((d) => d.name.toLowerCase().includes(q) || d.team.toLowerCase().includes(q))
  /* Arrow-key navigation (defects batch): the sheet's options are the
     clear row plus the filtered drivers; hi is the highlighted index
     (-1 = none). Reset whenever the sheet opens or the filter changes,
     so a stale highlight can never point at a row that is gone. The
     close effect also covers the Escape path, which the shared hook
     closes without going through close() (so the query would linger). */
  const items: (Driver2027 | null)[] = [null, ...visibleDrivers]
  const [hi, setHi] = useState(-1)
  const rowRefs = useRef<(HTMLButtonElement | null)[]>([])
  const listId = useId()
  /* Input modality (keyboard vs mouse): scrolling the list to a
     keyboard-highlighted row moves rows under a stationary cursor,
     which fires mouseenter on a different row — without this flag
     the hover would hijack the keyboard highlight. Hover only
     counts after a real mouse move; arrow keys clear the flag. */
  const mouseActiveRef = useRef(false)
  useEffect(() => {
    /* Fresh session on open: no highlight, and the mouse is NOT
       active until it really moves inside this sheet — the flag
       must not leak from the previous session, or the row under the
       stationary cursor would hijack the keyboard highlight. */
    if (open) { setHi(-1); mouseActiveRef.current = false }
    else { setQuery(''); setHi(-1) }
  }, [open])
  useEffect(() => {
    if (hi >= 0) rowRefs.current[hi]?.scrollIntoView({ block: 'nearest' })
  }, [hi])

  function close() {
    setQuery('')
    closeSheet()
  }

  function pick(v: string | null) {
    onChange(v)
    close()
  }

  /* Arrow keys move the highlight over the filtered list, Enter picks
     the highlighted row, Escape is the shared hook's close. The
     handler lives on the dialog so it works whether focus is in the
     search input, on the dialog, or on a row button — keydown bubbles
     up from all of them. Touch behaviour is untouched (tap = pick). */
  function onSheetKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      mouseActiveRef.current = false
      setHi((h) => Math.min(h + 1, items.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      mouseActiveRef.current = false
      setHi((h) => Math.max(h - 1, -1))
    } else if (e.key === 'Enter' && hi >= 0) {
      e.preventDefault()
      pick(items[hi]?.id ?? null)
    }
  }

  return (
    <div>
      <span className="field-label" id={labelId}>{label}</span>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-labelledby={`${labelId} ${valueId}`}
        onClick={openSheet}
        className="press mt-2 flex min-h-12 w-full items-center gap-2 rounded-md border border-line bg-surface-raised px-3 text-left"
      >
        {selected ? (
          <>
            <span aria-hidden="true" className="team-rail h-9 w-1 shrink-0 rounded-full" style={{ background: TEAM_RAIL_COLORS[selected.team] ?? 'var(--color-muted)' }} />
            {/* Two lines like DriverRow: the name truncates on line 1
                and the team gets the full trigger width on line 2, so
                the team suffix can never be clipped off the edge,
                however long the name is. */}
            <span id={valueId} className="min-w-0 flex-1">
              <span className="block truncate text-base font-semibold leading-snug text-ink">#{selected.number} {selected.name}</span>
              <span className="block truncate text-[13px] font-semibold leading-snug text-muted">{selected.team}</span>
            </span>
          </>
        ) : (
          <span id={valueId} className="min-w-0 flex-1 truncate text-base text-muted">— No pick yet —</span>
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
            onKeyDown={onSheetKeyDown}
            className="relative w-full max-w-xl rounded-t-xl border border-line bg-surface-elevated shadow-elevated"
          >
            <div aria-hidden="true" className="mx-auto mt-2 h-1 w-9 rounded-full bg-ink/25" />
            <div className="flex items-center justify-between px-4 pb-1 pt-3">
              <h3 className="text-base">{label}</h3>
              <button type="button" onClick={close} aria-label="Close picker" className="press hit-48 icon-btn flex h-9 w-9 items-center justify-center">
                <IconX />
              </button>
            </div>
            <div className="px-4 pb-2">
              <input
                type="search"
                value={query}
                onChange={(e) => { setQuery(e.target.value); setHi(-1) }}
                placeholder="Search drivers or teams"
                aria-label="Search drivers"
                autoComplete="off"
                className="w-full rounded-md border border-line bg-surface-raised px-3 py-2.5 text-base text-ink placeholder:text-muted"
              />
            </div>
            <ul role="listbox" aria-label={label} aria-activedescendant={hi >= 0 ? `${listId}-opt-${hi}` : undefined} onMouseMove={() => { mouseActiveRef.current = true }} className="max-h-[62dvh] overflow-y-auto px-2 pb-4 pt-1">
              <li>
                <button
                  type="button"
                  role="option"
                  id={`${listId}-opt-0`}
                  ref={(el) => { rowRefs.current[0] = el }}
                  aria-selected={value === null}
                  onClick={() => pick(null)}
                  onMouseEnter={() => { if (mouseActiveRef.current) setHi(0) }}
                  className={`press flex min-h-12 w-full items-center gap-3 rounded-md border px-2 text-left ${value === null ? 'row-selected border-f1red' : 'border-transparent'} ${hi === 0 ? 'row-kb-highlight' : ''}`}
                >
                  <span className="min-w-0 flex-1 truncate text-base text-muted">— No pick yet —</span>
                  <OptionCheck selected={value === null} />
                </button>
              </li>
              {visibleDrivers.map((d, idx) => (
                <li key={d.id}>
                  <button
                    type="button"
                    role="option"
                    id={`${listId}-opt-${idx + 1}`}
                    ref={(el) => { rowRefs.current[idx + 1] = el }}
                    aria-selected={value === d.id}
                    onClick={() => pick(d.id)}
                    onMouseEnter={() => { if (mouseActiveRef.current) setHi(idx + 1) }}
                    className={`press flex w-full items-center gap-3 rounded-md border px-2 py-1 text-left ${value === d.id ? 'row-selected border-f1red' : 'border-transparent'} ${hi === idx + 1 ? 'row-kb-highlight' : ''}`}
                  >
                    <div className="min-w-0 flex-1"><DriverRow driver={d} /></div>
                    <OptionCheck selected={value === d.id} />
                  </button>
                </li>
              ))}
              {visibleDrivers.length === 0 && (
                <li><p className="py-3 text-center text-sm text-muted">No drivers match “{query.trim()}”.</p></li>
              )}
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
    list, FilterChips pattern/style (48 dp chips, horizontal scroll).
    Selected = red fill, the one active-state language everywhere.
    Filtering only: pick/reorder/save/localStorage untouched. The
    single-pick lists and the bonus-picker sheet do NOT get this filter. */
export function AddDriversList({ remaining, full, onAdd }: {
  remaining: Driver2027[]
  full: boolean
  onAdd: (id: string) => void
}) {
  const [teamFilter, setTeamFilter] = useState<string | null>(null)
  /* Re-audit P2: search across the drivers (name or team), combined
     with the team chips — scrolling 22 rows to find one driver was
     the slow part of picking. */
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  /* FE-09: the filtered list is memoized — a keystroke re-renders
     this list (≤22 rows, themselves memoized) instead of re-filtering
     and re-rendering every row from scratch. */
  const visible = useMemo(
    () => remaining.filter((d) => (teamFilter === null || d.team === teamFilter) && (q === '' || d.name.toLowerCase().includes(q) || d.team.toLowerCase().includes(q))),
    [remaining, teamFilter, q],
  )
  return (
    <div>
      <div className="pt-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search drivers or teams"
          aria-label="Search drivers"
          autoComplete="off"
          className="w-full rounded-md border border-line bg-surface-raised px-3 py-2.5 text-base text-ink placeholder:text-muted"
        />
      </div>
      <div className="flex gap-2 overflow-x-auto pb-2 pt-2" role="group" aria-label="Filter drivers by team">
        <button
          type="button"
          onClick={() => setTeamFilter(null)}
          aria-pressed={teamFilter === null}
          className={`press flex min-h-12 shrink-0 items-center rounded-full border px-3 font-numbers text-[11px] font-bold uppercase tracking-wider ${teamFilter === null ? 'border-f1red bg-f1red text-on-accent' : 'border-line bg-surface-raised text-muted'}`}
        >
          All
        </button>
        {TEAMS_2027.map((t) => {
          const active = teamFilter === t
          return (
            <button
              key={t}
              type="button"
              onClick={() => setTeamFilter(t)}
              aria-pressed={active}
              className={`press flex min-h-12 shrink-0 items-center gap-2 rounded-full border px-3 font-numbers text-[11px] font-bold uppercase tracking-wider ${active ? 'border-f1red bg-f1red text-on-accent' : 'border-line bg-surface-raised text-muted'}`}
            >
              <span className="team-dot h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: TEAM_COLORS[t] ?? 'var(--color-muted)' }} aria-hidden="true" />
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
            <span className="flex shrink-0 items-center gap-1 pr-1 text-sm font-semibold text-f1red-text"><IconPlus /> Add</span>
          </button>
        ))}
        {remaining.length > 0 && visible.length === 0 && (
          <p className="py-3 text-center text-sm text-muted">
            {q !== '' ? `No drivers match “${query.trim()}”.` : `All ${teamFilter} drivers are already in your list.`}
          </p>
        )}
      </div>
    </div>
  )
}

/* ARCH-11: DriverSelectRow (dead code, 0 imports) was deleted here. */
