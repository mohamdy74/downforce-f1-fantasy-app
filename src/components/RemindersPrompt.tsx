import { useEffect, useRef } from 'react'
import { BottomSheet } from './BottomSheet'
import { IconBell } from './icons'
import { t, useLang } from '../lib/i18n'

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
  const { lang } = useLang()
  const sheetRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open) {
      sheetRef.current?.focus()
    }
  }, [open])

  if (!open) return null

  return (
    <BottomSheet
      label={t('profile.reminders', lang)}
      onClose={busy ? () => {} : onDismiss}
      sheetRef={sheetRef}
      closeLabel={t('reminders.closeAria', lang)}
      dismissLabel={t('reminders.dismissAria', lang)}
    >
      <div className="space-y-4 px-4 pb-6 pt-2">
        <div className="flex items-start gap-3 rounded-lg border border-line border-l-4 border-l-f1red bg-surface px-3.5 py-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-f1red/15 text-f1red-text" aria-hidden="true">
            <IconBell filled />
          </span>
          <div className="min-w-0">
            <p className="font-bold text-ink">{t('reminders.title', lang)}</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              {t('reminders.body', lang)}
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
            {busy ? t('reminders.enabling', lang) : t('reminders.enable', lang)}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onDismiss}
            className="press tap-target w-full rounded-lg border border-line bg-transparent px-4 font-medium text-muted"
          >
            {t('reminders.later', lang)}
          </button>
        </div>
      </div>
    </BottomSheet>
  )
}
