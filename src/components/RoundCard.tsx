// Weekend round capsule (user 2026-12-19): compact pill card —
// round label in a circle, GP name + city/date + SPRINT/NEXT pills,
// track outline. No bell on the card; the reminder toggle lives in
// the race-detail view. Names use the short form ("São Paulo GP")
// and carry a title fallback so a truncated name (e.g. "United
// States GP") is still fully readable. Tapping opens race detail.

import { memo } from 'react'
import type { Race2027 } from '../data/season2027'
import { fmtCircuit, fmtDayLocale, fmtRaceShort, t, useLang } from '../lib/i18n'
import { StatusPill } from './StatusPill'
import { TrackOutline } from './TrackOutline'

/* FE-11: memoized — the 24 thumbnails already read the FE-01 layout
   cache, but the card itself re-rendered on every filter change.
   onOpen takes the race instead of closing over the row, so
   WeekendScreen can pass a stable useCallback identity and memo()
   actually skips the untouched cards. */
export const RoundCard = memo(function RoundCard({ race, isNext, isCompleted, onOpen }: {
  race: Race2027
  isNext: boolean
  isCompleted: boolean
  onOpen: (race: Race2027) => void
}) {
  const { lang } = useLang()
  return (
    <article className={`cv-auto carbon-panel round-capsule ${isNext ? 'border-f1red' : ''}`}>
      <button
        type="button"
        onClick={() => onOpen(race)}
        className="press tap-target flex w-full min-w-0 items-center gap-2.5 py-2 pr-4 pl-2 text-start"
      >
        <span className="num df-ltr flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface-raised text-sm font-bold text-ink">
          R{race.round}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-base leading-tight font-semibold text-ink">{fmtRaceShort(race, lang)}</span>
            {isNext && <StatusPill tone="red">{t('common.next', lang)}</StatusPill>}
          </span>
          <span className="mt-0.5 flex flex-wrap items-center gap-1.5">
            <span className="truncate text-xs2 text-muted">{fmtCircuit(race, lang)} · {fmtDayLocale(race.date, lang)}</span>
            {race.sprint && <StatusPill tone="muted-outline">{t('common.sprint', lang)}</StatusPill>}
            {isCompleted && <StatusPill tone="green">{t('common.completed', lang)}</StatusPill>}
          </span>
        </span>
        <span className="flex shrink-0 items-center justify-center" aria-hidden="true">
          <TrackOutline circuit={race.circuit} monochrome monoTone={isNext ? 'accent' : 'muted'} className="h-10 w-14" />
        </span>
      </button>
    </article>
  )
})
