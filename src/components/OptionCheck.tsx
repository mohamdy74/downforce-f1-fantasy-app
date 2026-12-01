// Shared selected-state indicator: the red filled check in a selected
// option row, or the empty ring when unselected. Used by PickSelect,
// DriverSelectRow and the H2H PlayerPicker so the selected state looks
// identical everywhere. (Website: selection is red, not gold — gold is
// P1/winner only.)

import { IconCheck } from './icons'

export function OptionCheck({ selected }: { selected: boolean }) {
  return selected ? (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-f1red text-on-accent" aria-hidden="true">
      <IconCheck />
    </span>
  ) : (
    <span className="h-8 w-8 shrink-0 rounded-full border border-line" aria-hidden="true" />
  )
}
