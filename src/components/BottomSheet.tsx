// Shared bottom-sheet shell with smooth enter/exit animation and swipe-to-dismiss.
// Behaviour (open state, Escape, focus trap, scroll lock) lives in useBottomSheet.

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject, type TouchEvent } from 'react'
import { createPortal } from 'react-dom'
import { IconX } from './icons'

const EXIT_MS = 160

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
  const closingRef = useRef(false)
  const exitTimerRef = useRef<number | null>(null)
  const [dragY, setDragY] = useState(0)
  const [entered, setEntered] = useState(false)
  const [exiting, setExiting] = useState(false)

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current)
    }
  }, [])

  function requestClose() {
    if (closingRef.current) return
    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) {
      onClose()
      return
    }
    closingRef.current = true
    setExiting(true)
    exitTimerRef.current = window.setTimeout(() => {
      onClose()
    }, EXIT_MS)
  }

  function onHandleTouchStart(e: TouchEvent<HTMLDivElement>) {
    if (exiting) return
    startYRef.current = e.touches[0]?.clientY ?? null
  }
  function onHandleTouchMove(e: TouchEvent<HTMLDivElement>) {
    if (exiting || startYRef.current === null) return
    const dy = (e.touches[0]?.clientY ?? startYRef.current) - startYRef.current
    setDragY(dy > 0 ? dy : 0)
  }
  function onHandleTouchEnd() {
    if (exiting) return
    if (dragY > 96) {
      startYRef.current = null
      requestClose()
      return
    }
    setDragY(0)
    startYRef.current = null
  }

  const dragging = dragY > 0 && !exiting
  const backdropOpacity = dragging ? Math.max(0.15, 1 - dragY / 360) : undefined
  const animClass = exiting ? 'sheet-exit' : !entered && !dragging ? 'sheet-enter' : ''
  const transitionClass = dragging || exiting ? '' : 'transition-transform duration-150 ease-out'

  const sheet = (
    <div className="fixed inset-0 z-[60] flex items-end justify-center">
      <button
        type="button"
        aria-label={closeLabel ?? `Close ${label} picker`}
        onClick={requestClose}
        style={backdropOpacity !== undefined ? { opacity: backdropOpacity } : undefined}
        className={`absolute inset-0 bg-black/70 ${exiting ? 'sheet-backdrop-exit' : 'sheet-backdrop-enter'}`}
      />
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        onAnimationEnd={() => {
          if (!exiting) setEntered(true)
        }}
        style={dragging ? { transform: `translateY(${dragY}px)` } : undefined}
        className={`relative w-full max-w-xl rounded-t-xl border border-line bg-surface-elevated shadow-elevated will-change-transform ${animClass} ${transitionClass}`}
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
            <button type="button" onClick={requestClose} aria-label={dismissLabel ?? 'Close picker'} className="press hit-48 icon-btn flex h-9 w-9 items-center justify-center">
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
