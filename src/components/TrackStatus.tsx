// TrackStatus pill (website predict.tsx TrackStatus). The label now
// reflects the REAL client lock (lib/lock.ts), not the old cosmetic
// date flip — PROD-01: the pill used to say "Locked" only after race
// day 23:59:59Z while picks stayed editable all race day.
//   past the race lock (race-day 00:00 UTC) → pastLabel
//     ("Locked" on Predict, "Completed" on Weekend)
//   past the pole lock (day before the race) → "Closing soon"
//     (pole is locked; race picks close at race-day 00:00 UTC)
//   otherwise → "Track open"

import { isLocked, isPoleLocked } from '../lib/lock'

export function TrackStatus({ date, pastLabel = 'Completed' }: {
  date: string
  pastLabel?: 'Completed' | 'Locked'
}) {
  // Only the race date is known here (no session times) — the lock
  // module derives both locks from it (see lib/lock.ts).
  const race = { date, weekendStart: date, sprint: false }
  const now = Date.now()
  const base = 'inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1 font-numbers text-[11px] font-bold uppercase tracking-widest'
  if (isLocked(race, now)) {
    return pastLabel === 'Locked' ? (
      <span className={`${base} border-f1red bg-f1red text-on-accent`}>{pastLabel}</span>
    ) : (
      <span className={`${base} border-success/40 bg-success/15 text-success`}>{pastLabel}</span>
    )
  }
  if (isPoleLocked(race, now)) {
    return (
      <span className={`${base} border-f1red-text/60 text-f1red-text`}>
        <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-f1red-text" aria-hidden="true" />
        Closing soon
      </span>
    )
  }
  return (
    <span className={`${base} border-success/40 text-success`}>
      <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-success" aria-hidden="true" />
      Track open
    </span>
  )
}
