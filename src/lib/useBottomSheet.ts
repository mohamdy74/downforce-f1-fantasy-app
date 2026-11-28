// Shared bottom-sheet behaviour (F-2.2): the bonus-pick driver picker
// (PickSelect), the header menu (HeaderMenu) and the H2H player picker
// (PlayerPicker) all open the same dark bottom sheet. One hook owns the
// open state, the Escape close, focus in on open / back to the trigger
// on close, and the body scroll lock — so the three sheets can never
// drift apart again. The sheet shell markup (backdrop + drag handle +
// dialog) stays in each component: their contents differ (listbox /
// menu views / plain list), and the backdrop click is a plain onClick.

import { useCallback, useEffect, useRef, useState } from 'react'

export function useBottomSheet() {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)

  const openSheet = useCallback(() => setOpen(true), [])
  const closeSheet = useCallback(() => setOpen(false), [])

  useEffect(() => {
    if (!open) return
    sheetRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      triggerRef.current?.focus()
    }
  }, [open])

  return { open, openSheet, closeSheet, sheetRef, triggerRef }
}
