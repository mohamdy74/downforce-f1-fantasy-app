// TrackStatus pill (website predict.tsx TrackStatus, date-based — the
// app has race dates, not session start times, so no times are invented):
//   future race → "Track open" (green, pulsing dot)
//   race day    → "Closing soon" (red text, pulsing dot — the site uses
//                 gold here; gold is P1/winner only in the app, so the
//                 urgent state is red)
//   past race   → "Completed" (green) on the Weekend page, or "Locked"
//                 (filled red) on Predict, where the picks are what is
//                 locked — pass pastLabel="Locked" there.

export function TrackStatus({ date, pastLabel = 'Completed' }: {
  date: string
  pastLabel?: 'Completed' | 'Locked'
}) {
  const raceEnd = new Date(`${date}T23:59:59Z`).getTime()
  const now = Date.now()
  const todayUtc = new Date().toISOString().slice(0, 10)
  const base = 'inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1 font-numbers text-[11px] font-bold uppercase tracking-widest'
  if (now > raceEnd) {
    return pastLabel === 'Locked' ? (
      <span className={`${base} border-f1red bg-f1red text-on-accent`}>{pastLabel}</span>
    ) : (
      <span className={`${base} border-success/40 bg-success/15 text-success`}>{pastLabel}</span>
    )
  }
  if (date === todayUtc) {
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
