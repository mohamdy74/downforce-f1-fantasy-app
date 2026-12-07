// Home session row (website tower-row): number + session name + day/date
// + countdown + status pill. The next session is red-tinted with a red
// PICK pill and a red left border; later sessions are tower rows with an
// OPEN pill; past sessions get a green DONE pill. Tapping a row opens
// the matching Predict mode — except a finished (DONE) row, which opens
// Results instead: the row promises history, not a fresh pick form
// (PROD-16). Session times do not exist in the 2027
// data — day/date only, never invented times.

import type { PredictMode, SessionInfo } from '../lib/predict'
import { countdownParts, fmtDay } from '../lib/utils'
import { StatusPill } from './StatusPill'

export type SessionStatus = 'next' | 'open' | 'done'

/* `now` comes from HomeTab's single countdown tick — the rows derive
   their countdowns from it instead of each owning a 1s interval. */
export function SessionRow({ index, session, status, onPick, onResults, now }: {
  index: number
  session: SessionInfo
  status: SessionStatus
  onPick: (mode: PredictMode) => void
  /** Where a finished (DONE) row goes — Results, not Predict. */
  onResults?: () => void
  now: number
}) {
  const cd = countdownParts(session.date, now)
  const dayLabel = fmtDay(session.date)
  // Minutes only matter on the day itself — before that, days+hours is
  // enough and keeps the row to two lines.
  const countdownText = cd.done ? '' : cd.d > 0 ? `${cd.d}d ${cd.h}h` : cd.h > 0 ? `${cd.h}h ${cd.m}m` : `${cd.m}m`
  const statusText = status === 'done' ? 'done' : status === 'next' ? 'pick now' : 'open'
  return (
    <li>
      <button
        type="button"
        onClick={() => (status === 'done' ? onResults?.() : onPick(session.mode))}
        aria-label={status === 'done'
          ? `${session.name}, ${dayLabel}, done — view results`
          : `${session.name}, ${dayLabel}${countdownText ? `, starts in ${countdownText}` : ''}, ${statusText}`}
        style={status === 'next' ? { borderLeftColor: 'var(--color-f1red)' } : undefined}
        className={`press tap-target tower-row flex w-full items-center gap-3 px-3 py-2 text-left ${status === 'next' ? 'row-next' : ''}`}
      >
        <span className="num w-6 shrink-0 text-center text-base font-bold text-muted">{index + 1}.</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold text-ink">{session.name}</span>
          <span className="block text-[13px] text-muted">
            {dayLabel}{countdownText ? ` · ${countdownText}` : ''}
          </span>
        </span>
        {status === 'next' ? (
          <StatusPill tone="red">PICK</StatusPill>
        ) : status === 'done' ? (
          <StatusPill tone="green">DONE</StatusPill>
        ) : (
          <StatusPill tone="muted-outline">OPEN</StatusPill>
        )}
      </button>
    </li>
  )
}
