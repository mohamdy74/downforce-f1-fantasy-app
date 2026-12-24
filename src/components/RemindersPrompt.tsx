import { useEffect, useRef } from 'react'
import { BottomSheet } from './BottomSheet'
import { IconBell } from './icons'

export function RemindersPrompt({
  open,
  busy,
  onEnable,
  onDismiss,
}: {
  open: boolean
  busy: boolean
  onEnable: () => void
  onDismiss: () => void
}) {
  const sheetRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open) {
      sheetRef.current?.focus()
    }
  }, [open])

  if (!open) return null

  return (
    <BottomSheet
      label="Race reminders"
      onClose={busy ? () => {} : onDismiss}
      sheetRef={sheetRef}
      closeLabel="Close reminders prompt"
      dismissLabel="Dismiss reminders prompt"
    >
      <div className="space-y-4 px-4 pb-6 pt-2">
        <div className="flex items-start gap-3 rounded-lg border border-line border-l-4 border-l-f1red bg-surface px-3.5 py-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-f1red/15 text-f1red-text" aria-hidden="true">
            <IconBell filled />
          </span>
          <div className="min-w-0">
            <p className="font-bold text-ink">Turn on race reminders?</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Get automatic native alerts before Qualifying, Sprint, and Grand Prix lock — only for your upcoming 3 rounds, and cancelled automatically once you save your picks.
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onEnable}
            className="press tap-target btn-primary w-full px-4"
          >
            {busy ? 'Enabling…' : 'Enable reminders'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onDismiss}
            className="press tap-target w-full rounded-lg border border-line bg-transparent px-4 font-medium text-muted"
          >
            Not now
          </button>
        </div>
      </div>
    </BottomSheet>
  )
}
