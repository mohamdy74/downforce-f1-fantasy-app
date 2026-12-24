import { useEffect, useRef } from 'react'
import { BottomSheet } from './BottomSheet'
import type { UpdateInfo, UpdateProgress } from '../lib/updates'
import { t, useLang } from '../lib/i18n'

function formatMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function UpdatePrompt({
  updateInfo,
  open,
  downloading,
  progress,
  error,
  needsPermission,
  onDownload,
  onOpenSettings,
  onDismiss,
}: {
  updateInfo: UpdateInfo
  open: boolean
  downloading: boolean
  progress: UpdateProgress | null
  error: string | null
  needsPermission: boolean
  onDownload: () => void
  onOpenSettings: () => void
  onDismiss: () => void
}) {
  const { lang } = useLang()
  const sheetRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open) {
      sheetRef.current?.focus()
    }
  }, [open])

  if (!open || !updateInfo.available) return null

  const pct = progress && progress.percent >= 0 ? Math.min(100, Math.max(0, progress.percent)) : null
  const phase = progress?.phase ?? 'downloading'

  let statusText = t('update.ready', lang)
  if (downloading) {
    if (phase === 'verifying') {
      statusText = t('update.verifyingIntegrity', lang)
    } else if (phase === 'installing') {
      statusText = t('update.openingInstaller', lang)
    } else if (progress && progress.totalBytes > 0) {
      statusText = `${t('update.downloading', lang)} ${formatMb(progress.downloadedBytes)} / ${formatMb(progress.totalBytes)} (${pct ?? 0}%)`
    } else if (progress && progress.downloadedBytes > 0) {
      statusText = `${t('update.downloading', lang)} ${formatMb(progress.downloadedBytes)}…`
    } else {
      statusText = t('update.startingDownload', lang)
    }
  }

  return (
    <BottomSheet
      label={`${t('update.availableLabel', lang)} · ${updateInfo.version ?? t('update.newBuild', lang)}`}
      onClose={downloading ? () => {} : onDismiss}
      sheetRef={sheetRef}
      closeLabel={t('update.closeAria', lang)}
      dismissLabel={t('update.dismissAria', lang)}
    >
      <div className="space-y-4 px-4 pb-6 pt-2">
        <div className="rounded-lg border border-line border-l-4 border-l-f1red bg-surface px-3 py-3">
          <p className="font-bold text-ink">DOWNFORCE {updateInfo.version}</p>
          <p className="mt-1 text-sm text-muted">{statusText}</p>
        </div>

        {downloading && (
          <div className="space-y-1.5" role="status" aria-live="polite">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-ink/10">
              <div
                className="h-full rounded-full bg-f1red transition-all duration-200"
                style={{ width: `${phase === 'downloading' ? (pct ?? 35) : 100}%` }}
              />
            </div>
            <p className="text-right text-xs font-medium text-muted tabular-nums">
              {phase === 'verifying'
                ? 'SHA-256 check'
                : phase === 'installing'
                  ? t('update.readyInstall', lang)
                  : pct !== null
                    ? `${pct}%`
                    : `${t('update.downloading', lang)}…`}
            </p>
          </div>
        )}

        {error && !downloading && (
          <div className="rounded-lg border border-f1red/40 bg-f1red/10 px-3 py-2.5 text-sm text-ink" role="alert">
            {error}
          </div>
        )}

        <div className="flex flex-col gap-2">
          {needsPermission && !downloading ? (
            <>
              <button
                type="button"
                onClick={onOpenSettings}
                className="press tap-target btn-primary w-full px-4"
              >
                {t('update.allowInstalls', lang)}
              </button>
              <button
                type="button"
                onClick={onDownload}
                className="press tap-target w-full rounded-lg border border-line bg-surface px-4 font-semibold text-ink"
              >
                {t('update.allowedInstall', lang)}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onDownload}
              disabled={downloading}
              className="press tap-target btn-primary w-full px-4"
            >
              {downloading
                ? phase === 'verifying'
                  ? t('update.verifying', lang)
                  : phase === 'installing'
                    ? t('update.launchingInstaller', lang)
                    : pct !== null
                      ? `${t('update.downloading', lang)}… ${pct}%`
                      : `${t('update.downloading', lang)}…`
                : error
                  ? t('update.retry', lang)
                  : t('update.now', lang)}
            </button>
          )}

          {!downloading && (
            <button
              type="button"
              onClick={onDismiss}
              className="press tap-target w-full rounded-lg border border-line bg-transparent px-4 font-medium text-muted"
            >
              {t('update.later', lang)}
            </button>
          )}
        </div>
      </div>
    </BottomSheet>
  )
}
