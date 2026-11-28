// Home session row (APEX TELEMETRY, spec §4.3 S4): number + session name
// + day/date + countdown + status pill. The next session is red-tinted
// with a gold PICK pill; later sessions are dark with an OPEN pill;
// past sessions get a green DONE pill. Tapping a row opens the matching
// Predict mode. Session times do not exist in the 2027 data — day/date
// only, never invented times.

import type { PredictMode, SessionInfo } from '../lib/predict'
import { fmtDay, useCountdown } from '../lib/utils'
import { StatusPill } from './StatusPill'

export type SessionStatus = 'next' | 'open' | 'done'

export function SessionRow({ index, session, status, onPick }: {
  index: number
  session: SessionInfo
  status: SessionStatus
  onPick: (mode: PredictMode) => void
}) {
  const cd = useCountdown(session.date)
  const dayLabel = fmtDay(session.date)
  const countdownText = cd.done ? '' : `${cd.d}d ${cd.h}h`
  const statusText = status === 'done' ? 'done' : status === 'next' ? 'pick now' : 'open'
  return (
    <li>
      <button
        type="button"
        onClick={() => onPick(session.mode)}
        aria-label={`${session.name}, ${dayLabel}${countdownText ? `, starts in ${countdownText}` : ''}, ${statusText}`}
        className={`press tap-target flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left ${status === 'next' ? 'row-next border-f1red-text/40' : 'panel-at border-line'}`}
      >
        <span className="num w-6 shrink-0 text-center text-base font-bold text-muted">{index + 1}.</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold text-ink">{session.name}</span>
          <span className="block text-[13px] text-muted">
            {dayLabel}{countdownText ? ` · ${countdownText}` : ''}
          </span>
        </span>
        {status === 'next' ? (
          <StatusPill tone="gold">PICK</StatusPill>
        ) : status === 'done' ? (
          <StatusPill tone="green">DONE</StatusPill>
        ) : (
          <StatusPill tone="muted-outline">OPEN</StatusPill>
        )}
      </button>
    </li>
  )
}
