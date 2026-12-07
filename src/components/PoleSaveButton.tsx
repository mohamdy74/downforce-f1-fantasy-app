// Dedicated pole-save button (audit §1): inside the pole section, under
// the picker. PROD-06: this is a QUIET secondary action — the sticky
// save bar is the screen's one primary save, so a pole-only save must
// never look like it. The saved state is a green tint + green text
// (btn-saved) so it reads "done", not "dead" — the empty state keeps
// the raised-surface + muted-text disabled look. The existing green
// SAVED ✓ pill in the card header stays as the second confirmation.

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
      className={`press tap-target mt-3 h-12 w-full px-4 ${state === 'saved' ? 'btn-saved' : 'btn-quiet'}`}
    >
      {state === 'saved' ? savedLabel : saveLabel}
    </button>
  )
}
