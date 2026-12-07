// H2H player picker (Head-to-Head, 1v1 tab): the two native
// <select>s opened the OS-white dropdown, so this is a custom in-app
// bottom sheet on the same shared pieces as the bonus-pick driver
// picker (useBottomSheet + OptionCheck): dark surface, drag handle,
// backdrop + Escape close, focus in/out, body scroll lock, 48dp rows,
// red selected state. H2H players are league players, not drivers,
// so there are no team-colour bars — just names.
//
// The `value`/`options` are the RAW demo keys ('Momo', 'Sara', …);
// `displayName` maps a raw key to what is shown (the resolved display
// name for the user, demo names for everyone else). The mapping is a
// prop, so a Profile name edit re-renders the options and the duel
// immediately — nothing is hard-coded here.

// `variant="hero"` is the big name card the H2H duel uses at the top
// (like the 2026 website's H2H): the name itself is the trigger —
// display font, italic, uppercase, black weight — with no visible
// label above it (the label stays sr-only for the button's
// aria-labelledby). Default variant keeps the field label + smaller
// trigger used elsewhere.

import { useEffect, useId, useRef, useState } from 'react'
import { useBottomSheet } from '../lib/useBottomSheet'
import { AvatarCircle } from './AvatarCircle'
import { OptionCheck } from './OptionCheck'
import { IconChevronDown, IconX } from './icons'

export function PlayerPicker({ label, value, options, displayName, avatarKey, onChange, variant = 'default' }: {
  label: string
  value: string
  options: string[]
  displayName: (raw: string) => string
  /** Stable identity key per raw name (user key for the demo persona,
      raw name otherwise) — drives the avatar colour. */
  avatarKey?: (raw: string) => string
  onChange: (raw: string) => void
  variant?: 'default' | 'hero'
}) {
  const { open, openSheet, closeSheet, sheetRef, triggerRef } = useBottomSheet()
  const labelId = useId()
  /* A11Y-06: the trigger's accessible name includes the current value
     (label + value ids) — same fix as PickSelect's trigger. */
  const valueId = useId()
  /* A11Y-05: arrow-key navigation, shared pattern with PickSelect —
     the sheet's options are the players; hi is the highlighted index
     (-1 = none), reset whenever the sheet opens. Enter picks the
     highlighted player; Escape is the shared hook's close. */
  const listId = useId()
  const [hi, setHi] = useState(-1)
  const rowRefs = useRef<(HTMLButtonElement | null)[]>([])
  useEffect(() => {
    if (open) setHi(-1)
  }, [open ])
  useEffect(() => {
    if (hi >= 0) rowRefs.current[hi]?.scrollIntoView({ block: 'nearest' })
  }, [hi])

  function pick(v: string) {
    onChange(v)
    closeSheet()
  }

  function onSheetKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHi((h) => Math.min(h + 1, options.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHi((h) => Math.max(h - 1, -1))
    } else if (e.key === 'Enter' && hi >= 0) {
      e.preventDefault()
      const v = options[hi]
      if (v !== undefined) pick(v)
    }
  }

  return (
    <div>
      <span className={variant === 'hero' ? 'sr-only' : 'field-label'} id={labelId}>{label}</span>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-labelledby={`${labelId} ${valueId}`}
        onClick={openSheet}
        className={
          variant === 'hero'
            ? 'press flex min-h-16 w-full items-center gap-2 rounded-md border border-line bg-surface-raised px-4 text-left'
            : 'press mt-2 flex min-h-12 w-full items-center gap-2 rounded-md border border-line bg-surface-raised px-3 text-left'
        }
      >
        <AvatarCircle name={displayName(value)} identityKey={avatarKey ? avatarKey(value) : value} size="sm" />
        <span id={valueId} className={variant === 'hero'
          ? 'display min-w-0 flex-1 truncate text-lg font-black uppercase text-ink'
          : 'min-w-0 flex-1 truncate text-base font-semibold text-ink'}>{displayName(value)}</span>
        <span className="shrink-0 text-muted" aria-hidden="true"><IconChevronDown /></span>
      </button>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center">
          <button type="button" aria-label={`Close ${label} picker`} onClick={closeSheet} className="absolute inset-0 bg-black/70" />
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
              <button type="button" onClick={closeSheet} aria-label="Close picker" className="press hit-48 icon-btn flex h-9 w-9 items-center justify-center">
                <IconX />
              </button>
            </div>
            <ul role="listbox" aria-label={label} aria-activedescendant={hi >= 0 ? `${listId}-opt-${hi}` : undefined} className="max-h-[62dvh] overflow-y-auto px-2 pb-4 pt-1">
              {options.map((n, idx) => (
                <li key={n}>
                  <button
                    type="button"
                    role="option"
                    id={`${listId}-opt-${idx}`}
                    ref={(el) => { rowRefs.current[idx] = el }}
                    aria-selected={value === n}
                    onClick={() => pick(n)}
                    onMouseEnter={() => setHi(idx)}
                    className={`press flex min-h-12 w-full items-center gap-3 rounded-md border px-3 text-left ${value === n ? 'row-selected border-f1red' : 'border-transparent'} ${hi === idx ? 'row-kb-highlight' : ''}`}
                  >
                    <AvatarCircle name={displayName(n)} identityKey={avatarKey ? avatarKey(n) : n} size="sm" />
                    <span className="min-w-0 flex-1 truncate text-base font-semibold text-ink">{displayName(n)}</span>
                    <OptionCheck selected={value === n} />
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
