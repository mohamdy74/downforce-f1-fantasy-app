// Fixed-slot ordered grid editor for Top 10 / Sprint Top 8.
// Combines three fast interaction modes without heavy DnD libraries:
//   1. Tap any empty slot -> shared BottomSheet opens with search + team
//      chips and auto-advances straight to the next empty slot.
//   2. Tap-to-Swap -> tap a slot's P# badge (then another slot) to swap
//      instantly instead of pressing Move-up 8 times.
//   3. Compact ↑/↓ buttons (accessibility & 1-step nudges) + × remove
//      wired to the parent's 6s Undo snackbar.

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { DRIVERS_2027, TEAMS_2027, TEAM_RAIL_COLORS, driverById, teamTextVar, type Driver2027 } from '../data/season2027'
import { useBottomSheet } from '../lib/useBottomSheet'
import { scrollFadeClass, useScrollFade } from '../lib/scrollFade'
import { BottomSheet } from './BottomSheet'
import { OptionCheck } from './OptionCheck'
import { IconChevronDown, IconChevronUp, IconX } from './icons'
import { t, useLang } from '../lib/i18n'

export interface SlotGridEditorProps {
  /** Number of slots (10 for Grand Prix Top 10, 8 for Sprint Top 8). */
  slotCount: number
  /** Current ordered list of driver IDs (may contain fewer than slotCount). */
  values: (string | null)[]
  /** Disables all slot edits when the round has locked. */
  disabled?: boolean
  /** Called whenever the whole slots array changes (pick, swap, nudge, remove). */
  onChange: (next: (string | null)[]) => void
  /** Optional hook when a driver is removed (lets parent trigger Undo). */
  onRemove?: (id: string, index: number) => void
  /** Called when the grid becomes full on auto-advance. */
  onComplete?: () => void
}

export function SlotGridEditor({
  slotCount,
  values,
  disabled = false,
  onChange,
  onRemove,
  onComplete,
}: SlotGridEditorProps) {
  const { lang } = useLang()
  const slots = useMemo(() => {
    const out: (string | null)[] = Array.from({ length: slotCount }, (_, i) => values[i] ?? null)
    return out
  }, [values, slotCount])

  const [swapFrom, setSwapFrom] = useState<number | null>(null)
  const [activeSlot, setActiveSlot] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const [teamFilter, setTeamFilter] = useState<string | null>(null)
  const [hi, setHi] = useState(-1)
  const rowRefs = useRef<(HTMLButtonElement | null)[]>([])
  const searchRef = useRef<HTMLInputElement>(null)
  const listId = useId()
  const { open, openSheet, closeSheet, sheetRef } = useBottomSheet()
  const { ref: chipsRef, scrolled: chipsScrolled } = useScrollFade()

  // Clear swap selection if locked or slot disappears
  useEffect(() => {
    if (disabled) setSwapFrom(null)
  }, [disabled])

  useEffect(() => {
    if (open) {
      setHi(-1)
    } else {
      setQuery('')
      setTeamFilter(null)
      setActiveSlot(null)
    }
  }, [open])

  const q = query.trim().toLowerCase()
  const visibleDrivers = useMemo(
    () =>
      DRIVERS_2027.filter(
        (d) =>
          (teamFilter === null || d.team === teamFilter) &&
          (q === '' || d.name.toLowerCase().includes(q) || d.team.toLowerCase().includes(q)),
      ),
    [teamFilter, q],
  )

  function openSlotPicker(index: number) {
    if (disabled) return
    setSwapFrom(null)
    setActiveSlot(index)
    setQuery('')
    setTeamFilter(null)
    openSheet()
  }

  function handleSwapTap(index: number) {
    if (disabled) return
    if (swapFrom === null) {
      if (!slots[index]) {
        openSlotPicker(index)
        return
      }
      setSwapFrom(index)
      return
    }
    if (swapFrom === index) {
      setSwapFrom(null)
      return
    }
    const next = [...slots]
    const tmp = next[swapFrom] ?? null
    next[swapFrom] = next[index] ?? null
    next[index] = tmp
    setSwapFrom(null)
    onChange(next)
  }

  function handleNudge(index: number, dir: -1 | 1) {
    if (disabled) return
    const target = index + dir
    if (target < 0 || target >= slotCount) return
    const next = [...slots]
    const tmp = next[target] ?? null
    next[target] = next[index] ?? null
    next[index] = tmp
    setSwapFrom(null)
    onChange(next)
  }

  function handleRemove(index: number) {
    if (disabled) return
    const removed = slots[index]
    if (!removed) return
    if (swapFrom === index) setSwapFrom(null)
    if (onRemove) {
      onRemove(removed, index)
      return
    }
    const next = [...slots]
    next[index] = null
    onChange(next)
  }

  function handlePickDriver(driverId: string) {
    if (activeSlot === null || disabled) return
    const next = [...slots]
    const existingIdx = next.indexOf(driverId)
    if (existingIdx !== -1 && existingIdx !== activeSlot) {
      next[existingIdx] = null
    }
    next[activeSlot] = driverId
    onChange(next)

    // Auto-advance to the next empty slot after activeSlot (wrapping once)
    let nextEmpty = -1
    for (let k = activeSlot + 1; k < slotCount; k++) {
      if (!next[k]) {
        nextEmpty = k
        break
      }
    }
    if (nextEmpty === -1) {
      nextEmpty = next.findIndex((id) => !id)
    }

    if (nextEmpty !== -1) {
      setActiveSlot(nextEmpty)
      setQuery('')
      setHi(-1)
      searchRef.current?.blur()
    } else {
      closeSheet()
      onComplete?.()
    }
  }

  function onSheetKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHi((h) => Math.min(h + 1, visibleDrivers.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHi((h) => Math.max(h - 1, -1))
    } else if (e.key === 'Enter' && hi >= 0) {
      e.preventDefault()
      const d = visibleDrivers[hi]
      if (d) handlePickDriver(d.id)
    }
  }

  const swapDriver = swapFrom !== null && slots[swapFrom] ? driverById(slots[swapFrom]!) : null

  return (
    <div className="space-y-2">
      {swapFrom !== null && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-md border border-f1red/45 bg-f1red/10 px-3 py-2 text-xs2 font-semibold text-ink"
        >
          <span className="min-w-0 flex-1 truncate">
            P{swapFrom + 1} selected{swapDriver ? ` (${swapDriver.name.split(' ').slice(-1)[0]})` : ''} — tap any slot to swap
          </span>
          <button
            type="button"
            onClick={() => setSwapFrom(null)}
            className="press min-h-9 shrink-0 rounded-full border border-line bg-surface-elevated px-3 text-2xs font-bold uppercase tracking-wider text-ink"
          >
            Cancel
          </button>
        </div>
      )}

      <ol className="space-y-1.5" aria-label={`Ordered Top ${slotCount} slots`}>
        {slots.map((id, i) => {
          const d: Driver2027 | undefined = id ? driverById(id) : undefined
          const isP1 = i === 0
          const isSwapSrc = swapFrom === i
          const isSwapTarget = swapFrom !== null && swapFrom !== i
          return (
            <li
              key={i}
              className={`flex min-h-14 items-center gap-2 rounded-md border px-2 py-1 transition-colors ${
                isSwapSrc
                  ? 'border-f1red bg-surface-elevated ring-1 ring-f1red/40'
                  : isSwapTarget
                    ? 'border-dashed border-f1red-text/70 bg-surface'
                    : isP1
                      ? 'border-line bg-gold/[0.07]'
                      : 'border-line bg-surface'
              }`}
            >
              <button
                type="button"
                disabled={disabled}
                onClick={() => handleSwapTap(i)}
                aria-label={
                  isSwapSrc
                    ? `Cancel swap for P${i + 1}`
                    : isSwapTarget
                      ? `Swap P${swapFrom! + 1} with P${i + 1}`
                      : d
                        ? `Select P${i + 1} (${d.name}) to swap`
                        : `Pick driver for P${i + 1}`
                }
                aria-pressed={isSwapSrc}
                className={`press num-display flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border text-sm font-black transition-colors ${
                  isSwapSrc
                    ? 'border-f1red bg-f1red text-on-accent'
                    : isP1
                      ? 'border-line bg-surface-raised text-gold-text'
                      : 'border-line bg-surface-raised text-ink'
                }`}
              >
                P{i + 1}
              </button>

              {d ? (
                <>
                  <span
                    aria-hidden="true"
                    className="team-rail h-8 w-1 shrink-0 rounded-full"
                    style={{ background: TEAM_RAIL_COLORS[d.team] ?? 'var(--color-muted)' }}
                  />
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => (swapFrom !== null ? handleSwapTap(i) : openSlotPicker(i))}
                    className="press min-w-0 flex-1 py-1 text-left"
                  >
                    <span className="block truncate text-sm2 font-semibold leading-tight text-ink">
                      <span className="num mr-1.5 font-bold" style={{ color: teamTextVar(d.team) }}>
                        #{d.number}
                      </span>
                      {d.name}
                    </span>
                    <span className="block truncate text-2xs text-muted">{d.team}</span>
                  </button>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={disabled || i === 0}
                      onClick={() => handleNudge(i, -1)}
                      aria-label={`Move ${d.name} up`}
                      className="press hit-48 flex h-9 w-9 items-center justify-center rounded-sm text-ink active:bg-surface-raised disabled:text-muted/35"
                    >
                      <IconChevronUp />
                    </button>
                    <button
                      type="button"
                      disabled={disabled || i === slotCount - 1}
                      onClick={() => handleNudge(i, 1)}
                      aria-label={`Move ${d.name} down`}
                      className="press hit-48 flex h-9 w-9 items-center justify-center rounded-sm text-ink active:bg-surface-raised disabled:text-muted/35"
                    >
                      <IconChevronDown />
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => handleRemove(i)}
                      aria-label={`Remove ${d.name} from P${i + 1}`}
                      className="press hit-48 flex h-9 w-9 items-center justify-center rounded-sm text-danger active:bg-surface-raised"
                    >
                      <IconX />
                    </button>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => (swapFrom !== null ? handleSwapTap(i) : openSlotPicker(i))}
                  className="press flex min-h-11 min-w-0 flex-1 items-center text-left text-sm text-muted"
                >
                  {isSwapTarget ? `Tap to move here (P${i + 1})` : `Tap to pick P${i + 1}…`}
                </button>
              )}
            </li>
          )
        })}
      </ol>

      {open && activeSlot !== null && (
        <BottomSheet
          label={`Who finishes P${activeSlot + 1}?`}
          onClose={closeSheet}
          sheetRef={sheetRef}
          onKeyDown={onSheetKeyDown}
        >
          <div className="px-4 pb-2">
            <p className="mb-2 text-xs2 text-muted">
              Select a driver — moves automatically to the next empty slot.
            </p>
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setHi(-1)
              }}
              placeholder={t('search.driversPlaceholder', lang)}
              aria-label={t('search.driversAria', lang)}
              autoComplete="off"
              className="field-input placeholder:text-muted"
            />
            <div
              ref={chipsRef}
              className={`${scrollFadeClass(chipsScrolled)} flex gap-1.5 overflow-x-auto pb-1 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`}
              role="group"
              aria-label="Filter drivers by team"
            >
              <button
                type="button"
                onClick={() => setTeamFilter(null)}
                aria-pressed={teamFilter === null}
                className={`press flex min-h-11 shrink-0 items-center rounded-full border px-3 font-numbers text-2xs font-bold uppercase tracking-wider ${
                  teamFilter === null ? 'border-f1red bg-f1red text-on-accent' : 'border-line bg-surface-raised text-muted'
                }`}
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
                    style={active ? { borderColor: TEAM_RAIL_COLORS[t] } : undefined}
                    className={`press flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 font-numbers text-2xs font-bold uppercase tracking-wider ${
                      active ? 'bg-surface-raised text-ink' : 'border-line bg-surface-raised text-muted'
                    }`}
                  >
                    <span
                      className="team-dot h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: TEAM_RAIL_COLORS[t] ?? 'var(--color-muted)' }}
                      aria-hidden="true"
                    />
                    {t}
                  </button>
                )
              })}
              <span aria-hidden="true" className="w-3 shrink-0" />
            </div>
          </div>

          <ul
            role="listbox"
            aria-label={`Select driver for P${activeSlot + 1}`}
            aria-activedescendant={hi >= 0 ? `${listId}-opt-${hi}` : undefined}
            className="max-h-[56dvh] overflow-y-auto px-2 pb-4 pt-1"
          >
            {visibleDrivers.map((d, idx) => {
              const existingIdx = slots.indexOf(d.id)
              const isCurrent = existingIdx === activeSlot
              return (
                <li key={d.id}>
                  <button
                    type="button"
                    role="option"
                    id={`${listId}-opt-${idx}`}
                    ref={(el) => {
                      rowRefs.current[idx] = el
                    }}
                    aria-selected={isCurrent}
                    onClick={() => handlePickDriver(d.id)}
                    className={`press flex min-h-12 w-full items-center gap-3 rounded-md border px-2 py-1 text-left ${
                      isCurrent ? 'row-selected border-f1red' : 'border-transparent'
                    } ${hi === idx ? 'row-kb-highlight' : ''}`}
                  >
                    <span
                      aria-hidden="true"
                      className="team-rail h-8 w-1 shrink-0 rounded-full"
                      style={{ background: TEAM_RAIL_COLORS[d.team] ?? 'var(--color-muted)' }}
                    />
                    <span className="num w-9 shrink-0 text-base font-bold" style={{ color: teamTextVar(d.team) }}>
                      #{d.number}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm2 font-semibold text-ink">{d.name}</span>
                      <span className="block truncate text-2xs text-muted">{d.team}</span>
                    </span>
                    {existingIdx !== -1 && !isCurrent && (
                      <span className="shrink-0 rounded-full border border-line bg-surface-raised px-2 py-0.5 font-numbers text-2xs font-bold text-muted">
                        P{existingIdx + 1}
                      </span>
                    )}
                    <OptionCheck selected={isCurrent} />
                  </button>
                </li>
              )
            })}
            {visibleDrivers.length === 0 && (
              <li>
                <p className="py-4 text-center text-sm text-muted">No drivers match “{query.trim()}”.</p>
              </li>
            )}
          </ul>
        </BottomSheet>
      )}
    </div>
  )
}
