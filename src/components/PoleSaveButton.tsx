// Dedicated pole-save button (audit §1): inside the pole card, under
// the picker. One active-state language (red fill) when the pick is
// dirty; quiet disabled states otherwise — raised surface + muted text
// (btn-primary:disabled). The saved state keeps the existing green
// SAVED ✓ pill in the card header as the confirmation.

export type PoleSaveState = 'empty' | 'dirty' | 'saved'

export function PoleSaveButton({ state, saveLabel, savedLabel, onSave }: {
  state: PoleSaveState
  saveLabel: string
  savedLabel: string
  onSave: () => void
}) {
  return (
    <button
      type="button"
      onClick={onSave}
      disabled={state !== 'dirty'}
      className="press tap-target btn-primary mt-3 h-12 w-full px-4"
    >
      {state === 'saved' ? savedLabel : saveLabel}
    </button>
  )
}
