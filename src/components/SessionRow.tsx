// Home session row — inner straight red rail for next session (no curved border crescent)
// countdown runs to the official session start (its pick lock).

import type { PredictMode, SessionInfo } from '../lib/predict'
import { countdownToLockParts } from '../lib/utils'
import { fmtSessionName, t, useLang } from '../lib/i18n'
import { cairoDayLabel, cairoTimeLabel } from '../lib/lock'
import { StatusPill } from './StatusPill'

export type SessionStatus = 'next' | 'open' | 'done'

export function SessionRow({ index, session, status, saved = false, onPick, onResults, now }: {
  index: number
  session: SessionInfo
  status: SessionStatus
  /** True when the user already saved a pick for this session (checklist). */
  saved?: boolean
  onPick: (mode: PredictMode) => void
  onResults?: () => void
  now: number
}) {
  const { lang } = useLang()
  const startMs = new Date(session.startUtc).getTime()
  const cd = countdownToLockParts(session.startUtc, now)
  const dayLabel = `${cairoDayLabel(startMs)} · ${cairoTimeLabel(startMs)} ${lang === 'ar' ? 'القاهرة' : 'Cairo'}`
  const countdownText = cd.done ? '' : cd.d > 0 ? `${cd.d}d ${cd.h}h` : cd.h > 0 ? `${cd.h}h ${cd.m}m` : `${cd.m}m`
  return (
    <li>
      <button
        type="button"
        onClick={() => (status === 'done' ? onResults?.() : onPick(session.mode))}
        className={`press tap-target tower-row relative flex w-full items-center gap-3 overflow-hidden px-3 py-2 text-start ${status === 'next' && !saved ? 'row-next border-s-0 ps-4' : ''}`}
      >
        {status === 'next' && !saved && (
          <span aria-hidden="true" className="absolute bottom-2.5 start-1.5 top-2.5 w-1 rounded-full bg-f1red" />
        )}
        <span aria-hidden="true" className="num df-ltr w-6 shrink-0 text-center text-base font-bold text-muted">{index + 1}.</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm2 font-semibold text-ink">{fmtSessionName(session.name, lang)}</span>
          <span className="block text-xs2 text-muted">
            {dayLabel}{countdownText ? <> · <span className="df-ltr">{countdownText}</span></> : ''}
          </span>
        </span>
        {status === 'done' ? (
          <StatusPill tone="green">{t('common.done', lang)}</StatusPill>
        ) : saved ? (
          <StatusPill tone="green">{t('common.saved', lang)}</StatusPill>
        ) : status === 'next' ? (
          <StatusPill tone="red">{t('common.pick', lang)}</StatusPill>
        ) : (
          <StatusPill tone="muted-outline">{t('common.open', lang)}</StatusPill>
        )}
      </button>
    </li>
  )
}
