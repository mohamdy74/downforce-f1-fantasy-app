// Shared bottom-sheet shell with smooth enter animation and swipe-to-dismiss.
// Behaviour (open state, Escape, focus trap, scroll lock) lives in useBottomSheet.

import { useRef, useState, type KeyboardEvent, type ReactNode, type RefObject, type TouchEvent } from 'react'
import { createPortal } from 'react-dom'
import { IconX } from './icons'

export function BottomSheet({ label, onClose, sheetRef, onKeyDown, children, closeLabel, dismissLabel }: {
  /** Dialog label — also the header title and the backdrop label base. */
  label: string
  /** Close action (backdrop tap + header X + swipe down). */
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
  const startYRef = useRef<number | null>(null)
  const [dragY, setDragY] = useState(0)

  function onHandleTouchStart(e: TouchEvent<HTMLDivElement>) {
    startYRef.current = e.touches[0]?.clientY ?? null
  }
  function onHandleTouchMove(e: TouchEvent<HTMLDivElement>) {
    if (startYRef.current === null) return
    const dy = (e.touches[0]?.clientY ?? startYRef.current) - startYRef.current
    setDragY(dy > 0 ? dy : 0)
  }
  function onHandleTouchEnd() {
    if (dragY > 96) {
      setDragY(0)
      startYRef.current = null
      onClose()
      return
    }
    setDragY(0)
    startYRef.current = null
  }

  const sheet = (
    <div className="fixed inset-0 z-[60] flex items-end justify-center">
      <button
        type="button"
        aria-label={closeLabel ?? `Close ${label} picker`}
        onClick={onClose}
        className="sheet-backdrop-enter absolute inset-0 bg-black/70"
      />
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        style={dragY > 0 ? { transform: `translateY(${dragY}px)` } : undefined}
        className={`sheet-enter relative w-full max-w-xl rounded-t-xl border border-line bg-surface-elevated shadow-elevated ${dragY > 0 ? '' : 'transition-transform duration-150 ease-out'}`}
      >
        <div
          onTouchStart={onHandleTouchStart}
          onTouchMove={onHandleTouchMove}
          onTouchEnd={onHandleTouchEnd}
          onTouchCancel={onHandleTouchEnd}
          className="touch-none pt-2"
        >
          <div aria-hidden="true" className="mx-auto h-1 w-9 rounded-full bg-ink/25" />
          <div className="flex items-center justify-between px-4 pb-1 pt-3">
            <h3 className="text-base">{label}</h3>
            <button type="button" onClick={onClose} aria-label={dismissLabel ?? 'Close picker'} className="press hit-48 icon-btn flex h-9 w-9 items-center justify-center">
              <IconX />
            </button>
          </div>
        </div>
        {children}
      </div>
    </div>
  )
  return typeof document !== 'undefined' ? createPortal(sheet, document.body) : sheet
}
