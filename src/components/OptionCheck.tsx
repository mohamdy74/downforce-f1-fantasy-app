// Shared gold selected-state indicator (F-3.8): the gold filled check
// in a selected option row, or the empty ring when unselected. Used by
// PickSelect, DriverSelectRow and the H2H PlayerPicker so the selected
// state looks identical everywhere.

import { IconCheck } from './icons'

export function OptionCheck({ selected }: { selected: boolean }) {
  return selected ? (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold text-gold-ink" aria-hidden="true">
      <IconCheck />
    </span>
  ) : (
    <span className="h-8 w-8 shrink-0 rounded-full border border-line" aria-hidden="true" />
  )
}
