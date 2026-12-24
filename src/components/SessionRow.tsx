// Home session row — inner straight red rail for next session (no curved border crescent);
// countdown runs to the official session start (its pick lock).

import type { PredictMode, SessionInfo } from '../lib/predict'
import { cairoDayLabel, cairoTimeLabel } from '../lib/lock'
import { countdownToLockParts } from '../lib/utils'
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
  const startMs = new Date(session.startUtc).getTime()
  const cd = countdownToLockParts(session.startUtc, now)
  const dayLabel = `${cairoDayLabel(startMs)} · ${cairoTimeLabel(startMs)} Cairo`
  const countdownText = cd.done ? '' : cd.d > 0 ? `${cd.d}d ${cd.h}h` : cd.h > 0 ? `${cd.h}h ${cd.m}m` : `${cd.m}m`
  return (
    <li>
      <button
        type="button"
        onClick={() => (status === 'done' ? onResults?.() : onPick(session.mode))}
        className={`press tap-target tower-row relative flex w-full items-center gap-3 overflow-hidden px-3 py-2 text-left ${status === 'next' && !saved ? 'row-next border-l-0 pl-4' : ''}`}
      >
        {status === 'next' && !saved && (
          <span aria-hidden="true" className="absolute bottom-2.5 left-1.5 top-2.5 w-1 rounded-full bg-f1red" />
        )}
        <span aria-hidden="true" className="num w-6 shrink-0 text-center text-base font-bold text-muted">{index + 1}.</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm2 font-semibold text-ink">{session.name}</span>
          <span className="block text-xs2 text-muted">
            {dayLabel}{countdownText ? ` · ${countdownText}` : ''}
          </span>
        </span>
        {status === 'done' ? (
          <StatusPill tone="green">DONE</StatusPill>
        ) : saved ? (
          <StatusPill tone="green">SAVED</StatusPill>
        ) : status === 'next' ? (
          <StatusPill tone="red">PICK</StatusPill>
        ) : (
          <StatusPill tone="muted-outline">OPEN</StatusPill>
        )}
      </button>
    </li>
  )
}
