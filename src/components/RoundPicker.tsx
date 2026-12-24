// Round picker (Predict, Arena M-02): the last native <select> in
// the app. Same shared pieces as the player/driver pickers
// (useBottomSheet + OptionCheck): dark surface, drag handle, backdrop
// + Escape close, focus in/out, body scroll lock, 48dp rows, red
// selected state. The options carry their full label ("R1 · Bahrain —
// next race", "R7 · Canada — locked", …) so the sheet shows the same
// copy the old <select> built; splitRoundLabel renders it as two
// lines (name / date + status) so the suffix is never truncated.
// `value` null = the upcoming round is the implicit choice (season
// complete shows `emptyLabel`).
import { useEffect, useId, useRef, useState } from 'react'
import { useBottomSheet } from '../lib/useBottomSheet'
import { smoothScrollBehavior } from '../lib/motion'
import { OptionCheck } from './OptionCheck'
import { BottomSheet } from './BottomSheet'
import { IconChevronDown } from './icons'
import { useLang } from '../lib/i18n'

export interface RoundOption {
  round: number
  label: string
}

/** Split a round label ("R1 · Bahrain Grand Prix · 2027-03-14 —
 *  next race") into a title line and a date/status line, so the
 *  "— next race" / "— locked" suffix is never truncated away (preview
 *  defect: the sheet and the trigger showed "— next ra…"). Falls back
 *  to the whole label as the title when the format is unexpected. */
export function splitRoundLabel(label: string): { title: string; meta: string } {
  let rest = label
  let suffix = ''
  for (const s of [' — next race', ' — locked']) {
    if (rest.endsWith(s)) {
      suffix = s.trim()
      rest = rest.slice(0, -s.length)
      break
    }
  }
  const parts = rest.split(' · ')
  if (parts.length !== 3) return { title: label, meta: '' }
  const [round, gp, date] = parts as [string, string, string]
  return { title: `${round} · ${gp}`, meta: suffix === '' ? date : `${date} ${suffix}` }
}

export function RoundPicker({ label, value, options, emptyLabel, onChange }: {
  label: string
  value: number | null
  options: RoundOption[]
  emptyLabel: string
  onChange: (round: number) => void
}) {
  const { isAr } = useLang()
  const { open, openSheet, closeSheet, sheetRef, triggerRef } = useBottomSheet()
  const labelId = useId()
  const valueId = useId()
  const listId = useId()
  const [hi, setHi] = useState(-1)
  const rowRefs = useRef<(HTMLButtonElement | null)[]>([])
  useEffect(() => {
    if (open) setHi(-1)
  }, [open])
  useEffect(() => {
    if (hi >= 0) rowRefs.current[hi]?.scrollIntoView({ block: 'nearest', behavior: smoothScrollBehavior() })
  }, [hi])

  const current = options.find((o) => o.round === value)
  const split = current ? splitRoundLabel(current.label) : null

  function pick(round: number) {
    onChange(round)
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
      const opt = options[hi]
      if (opt !== undefined) pick(opt.round)
    }
  }

  return (
    <div>
      <span className="field-label" id={labelId}>{isAr && label === 'Round' ? 'الجولة' : label}</span>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-labelledby={`${labelId} ${valueId}`}
        onClick={openSheet}
        className="press mt-2 flex min-h-12 w-full items-center gap-2 rounded-md border border-line bg-surface-raised px-3 text-start"
      >
        {split ? (
          <span id={valueId} className="min-w-0 flex-1">
            <span className="block truncate text-base font-semibold leading-snug text-ink">{split.title}</span>
            {split.meta !== '' && (
              <span className="block truncate text-sm leading-snug text-muted">{split.meta}</span>
            )}
          </span>
        ) : (
          <span id={valueId} className="min-w-0 flex-1 truncate text-base font-semibold text-ink">
            {emptyLabel}
          </span>
        )}
        <span className="shrink-0 text-muted" aria-hidden="true"><IconChevronDown /></span>
      </button>
      {open && (
        <BottomSheet label={label} onClose={closeSheet} sheetRef={sheetRef} onKeyDown={onSheetKeyDown}>
          <ul role="listbox" aria-label={label} aria-activedescendant={hi >= 0 ? `${listId}-opt-${hi}` : undefined} className="max-h-[62dvh] overflow-y-auto px-2 pb-4 pt-1">
            {options.map((o, idx) => {
              const parts = splitRoundLabel(o.label)
              return (
              <li key={o.round}>
                <button
                  type="button"
                  role="option"
                  id={`${listId}-opt-${idx}`}
                  ref={(el) => { rowRefs.current[idx] = el }}
                  aria-selected={value === o.round}
                  onClick={() => pick(o.round)}
                  onMouseEnter={() => setHi(idx)}
                  className={`press flex min-h-12 w-full items-center gap-3 rounded-md border px-3 py-1.5 text-start ${value === o.round ? 'row-selected border-f1red' : 'border-transparent'} ${hi === idx ? 'row-kb-highlight' : ''}`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-base font-semibold leading-snug text-ink">{parts.title}</span>
                    {parts.meta !== '' && (
                      <span className="block truncate text-sm leading-snug text-muted">{parts.meta}</span>
                    )}
                  </span>
                  <OptionCheck selected={value === o.round} />
                </button>
              </li>
              )
            })}
          </ul>
        </BottomSheet>
      )}
    </div>
  )
}
