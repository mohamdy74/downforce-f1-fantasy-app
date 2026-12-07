// Shared bottom-sheet shell (Dec 7 P3-14): the overlay, backdrop,
// sheet, drag handle and header row were copy-pasted ×4 (PickSelect,
// HeaderMenu, PlayerPicker, RoundPicker) with identical classes.
// One component, same classes — only the label, the close callbacks
// and the children differ. The behaviour (open state, Escape, focus
// trap, scroll lock) stays in useBottomSheet.

import type { KeyboardEvent, ReactNode, RefObject } from 'react'
import { IconX } from './icons'

export function BottomSheet({ label, onClose, sheetRef, onKeyDown, children, closeLabel, dismissLabel }: {
  /** Dialog label — also the header title and the backdrop label base. */
  label: string
  /** Close action (backdrop tap + header X). */
  onClose: () => void
  sheetRef: RefObject<HTMLDivElement | null>
  /** Optional key handler on the dialog (arrow-key navigation). */
  onKeyDown?: (e: KeyboardEvent<HTMLDivElement>) => void
  children: ReactNode
  /** Backdrop aria-label; defaults to `Close ${label} picker`. */
  closeLabel?: string
  /** Header X aria-label; defaults to "Close picker". */
  dismissLabel?: string
}) {
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center">
      <button type="button" aria-label={closeLabel ?? `Close ${label} picker`} onClick={onClose} className="absolute inset-0 bg-black/70" />
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="relative w-full max-w-xl rounded-t-xl border border-line bg-surface-elevated shadow-elevated"
      >
        <div aria-hidden="true" className="mx-auto mt-2 h-1 w-9 rounded-full bg-ink/25" />
        <div className="flex items-center justify-between px-4 pb-1 pt-3">
          <h3 className="text-base">{label}</h3>
          <button type="button" onClick={onClose} aria-label={dismissLabel ?? 'Close picker'} className="press hit-48 icon-btn flex h-9 w-9 items-center justify-center">
            <IconX />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
