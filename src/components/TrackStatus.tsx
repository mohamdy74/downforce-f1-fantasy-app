// TrackStatus pill (website predict.tsx TrackStatus). The label now
// reflects the REAL client lock (lib/lock.ts), not the old cosmetic
// date flip — PROD-01: the pill used to say "Locked" only after race
// day 23:59:59Z while picks stayed editable all race day.
//   past the race lock (race start) → pastLabel
//   past the pole lock (qualifying start) → "Closing soon"
//   otherwise → "Track open"

import { isLocked, isPoleLocked, type LockRace } from '../lib/lock'
import { t, useLang } from '../lib/i18n'

export function TrackStatus({ race, pastLabel }: {
  race: LockRace
  pastLabel?: string
}) {
  const { lang } = useLang()
  const now = Date.now()
  const base = 'inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1 font-numbers text-2xs font-bold uppercase tracking-widest'
  if (isLocked(race, now)) {
    return pastLabel ? (
      <span className={`${base} border-f1red bg-f1red text-on-accent`}>{pastLabel ?? t('common.completed', lang)}</span>
    ) : (
      <span className={`${base} border-success/40 bg-success/15 text-success`}>{t('common.completed', lang)}</span>
    )
  }
  if (isPoleLocked(race, now)) {
    return (
      <span className={`${base} border-f1red-text/60 text-f1red-text`}>
        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-f1red-text" aria-hidden="true" />
        {t('common.closingSoon', lang)}
      </span>
    )
  }
  return (
    <span className={`${base} border-success/40 text-success`}>
      <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-success" aria-hidden="true" />
      {t('common.trackOpen', lang)}
    </span>
  )
}
