// Weekend — the website's Weekend tab slot, with the agreed spec (NOT
// the website's Weekend page layout): track-outline cards; tapping a
// race opens the race detail with the large track outline in its
// sector colours (S1/S2/S3, no turn numbers), the start point
// marked, the track facts below (turns · race laps · length), and the
// session times below (official starts, shown in Egypt time). Completed rounds are marked
// above like the website: the RoundChips bar (completed rounds + the
// next race, last 6, most recent first) at the top of the detail, plus
// a green COMPLETED pill. Turn data: src/data/tracks2027.ts (verified
// against Wikipedia / formula1.com).

import { useCallback, useMemo, useState } from 'react'
import { RACES_2027, type Race2027 } from '../data/season2027'
import { trackData } from '../data/tracks2027'
import { SECTOR_COLORS, SECTOR_COLORS_LIGHT, SPEED_COLORS, SPEED_COLORS_LIGHT } from '../data/trackOutlines'
import { scrollFadeClass, useScrollFade } from '../lib/scrollFade'
import { getGlobalRemindersChoice } from '../lib/notifications'
import { isRacePast, useVisibleNow } from '../lib/utils'
import { cairoTimeLabel } from '../lib/lock'
import { FilterChips } from '../components/FilterChips'
import { Notice } from '../components/ui'
import { RoundCard } from '../components/RoundCard'
import { StatusPill } from '../components/StatusPill'
import { TrackOutline, DETAIL_STROKE } from '../components/TrackOutline'
import { TrackFacts } from '../components/TrackFacts'
import { TrackStatus } from '../components/TrackStatus'
import { IconBell, IconChevronLeft, IconX } from '../components/icons'
import { fmtCircuit, fmtCountry, fmtDateLocale, fmtRaceGp, fmtSessionName, t, useLang } from '../lib/i18n'

type WeekendFilter = 'upcoming' | 'all' | 'completed'

/* Official session starts from the season data (FIA/F1, published
   2026-12-09), displayed in Egypt time (Africa/Cairo). */
function sessionsForDetail(race: Race2027): { name: string; startUtc: string; isRace: boolean }[] {
  return race.sessions.map((x) => ({ name: x.name, startUtc: x.startUtc, isRace: x.key === 'race' }))
}

export function WeekendScreen({ goPredict, weekendRace, onOpenRace, onCloseRace, onResults }: {
  goPredict: () => void
  weekendRace: Race2027 | null
  onOpenRace: (r: Race2027) => void
  onCloseRace: () => void
  onResults: () => void
}) {
  const { lang } = useLang()
  const [filter, setFilter] = useState<WeekendFilter>('upcoming')
  const globalRemindersOn = getGlobalRemindersChoice() === 'on'
  /* P3-27: the "tap a race / tap the bell" hint repeats what the
     detail bell already labels — it shows once and dismisses for
     good (localStorage), instead of sitting under the filter forever. */
  const [hintVisible, setHintVisible] = useState(() => {
    try {
      return localStorage.getItem('weekend-hint-dismissed') !== '1'
    } catch {
      return true
    }
  })
  const dismissHint = useCallback(() => {
    try {
      localStorage.setItem('weekend-hint-dismissed', '1')
    } catch {
      /* storage unavailable — the hint just shows again next visit */
    }
    setHintVisible(false)
  }, [])
  /* ARCH-07: `now` refreshes on return to foreground/focus
     (useVisibleNow) instead of freezing at render — a mounted
     Weekend list left open past midnight no longer shows yesterday's
     race as upcoming. */
  const now = useVisibleNow()
  const rounds = filter === 'all' ? RACES_2027 : filter === 'upcoming' ? RACES_2027.filter((r) => !isRacePast(r, now)) : RACES_2027.filter((r) => isRacePast(r, now))
  const nextRound = RACES_2027.find((r) => !isRacePast(r, now))?.round
  /* FE-11/FE-12: stable callback so memo(RoundCard) actually skips
     the 23 untouched cards on a filter change — the old inline
     arrow was a fresh identity every render. The reminder toggle
     lives in the race detail (M-05), not on the capsule cards. */
  const handleOpenRace = useCallback((race: Race2027) => {
    onOpenRace(race)
  }, [onOpenRace])

  if (weekendRace) {
    return (
      <WeekendDetail
        race={weekendRace}
        isNext={weekendRace.round === nextRound}
        isCompleted={isRacePast(weekendRace, now)}
        reminderOn={globalRemindersOn}
        onBack={onCloseRace}
        onOpenRace={onOpenRace}
        onPredict={goPredict}
        onResults={onResults}
      />
    )
  }

  return (
    <div className="space-y-3">
      <h1 className="sr-only">{t('weekend.title', lang)}</h1>
      <FilterChips
        options={[
          { id: 'upcoming' as const, label: t('common.upcoming', lang) },
          { id: 'all' as const, label: t('common.allRounds', lang) },
          { id: 'completed' as const, label: t('common.completed', lang) },
        ]}
        value={filter}
        onChange={setFilter}
        ariaLabel="Weekend filter"
      />
      {hintVisible && (
        <div className="flex items-start gap-2">
          <p className="min-w-0 flex-1 text-sm leading-relaxed text-muted">{t('weekend.hint', lang)}</p>
          <button type="button" onClick={dismissHint} aria-label="Dismiss hint" className="press hit-48 flex h-9 w-9 shrink-0 items-center justify-center text-muted">
            <IconX />
          </button>
        </div>
      )}
      {rounds.length === 0 ? (
        <Notice>{t('weekend.emptyCompleted', lang)}</Notice>
      ) : (
        <div className="space-y-2">
          {rounds.map((r) => (
            <RoundCard
              key={r.round}
              race={r}
              isNext={r.round === nextRound}
              isCompleted={isRacePast(r, now)}
              onOpen={handleOpenRace}
            />
          ))}
        </div>
      )}
      <button onClick={goPredict} className="press tap-target btn-primary w-full px-4">{t('weekend.predictNext', lang)}</button>
    </div>
  )
}

/* Race detail: RoundChips bar (website) + track + turns + sessions. */
function WeekendDetail({ race, isNext, isCompleted, reminderOn, onBack, onOpenRace, onPredict, onResults }: {
  race: Race2027
  isNext: boolean
  isCompleted: boolean
  reminderOn: boolean
  onBack: () => void
  onOpenRace: (r: Race2027) => void
  onPredict: () => void
  onResults: () => void
}) {
  const { lang, isAr } = useLang()
  /* ARCH-07: same shared past check + foreground-refreshed `now`
     as the list above — the detail is a separate render root. */
  const now = useVisibleNow()
  const { ref: chipsRef, scrolled: chipsScrolled } = useScrollFade()
  const [focusSector, setFocusSector] = useState<0 | 1 | 2 | null>(null)
  const [trackMode, setTrackMode] = useState<'sectors' | 'speed'>('sectors')
  const nextRound = RACES_2027.find((r) => !isRacePast(r, now))?.round
  // Website RoundChips rule: rounds with results + the current weekend,
  // last 6, most recent first.
  const chips = RACES_2027.filter((r) => isRacePast(r, now) || r.round === nextRound).slice(-6).reverse()
  const data = trackData(race.circuit)
  const sessions = useMemo(
    () =>
      sessionsForDetail(race).map((s) => {
        const ms = new Date(s.startUtc).getTime()
        return {
          ...s,
          weekday: new Date(ms).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'short', timeZone: 'Africa/Cairo' }),
          dayNum: Number(new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', timeZone: 'Africa/Cairo' })),
          time: cairoTimeLabel(ms),
          isRaceDay: s.isRace,
        }
      }),
    [race, lang],
  )
  /* P3-22: stable chip handler factory — the old inline arrow was a
     fresh identity per chip per render. */
  const handleOpenChip = useCallback((r: Race2027) => () => onOpenRace(r), [onOpenRace])

  return (
    <div className="df-fade-up space-y-3 pt-1">
      <h1 className="sr-only">Weekend</h1>
      <div>
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to all weekends"
          className="press tap-target btn-quiet flex items-center gap-1 px-3"
        >
          <span className={isAr ? 'df-flip-rtl inline-flex' : 'inline-flex'}><IconChevronLeft /></span> {t('common.back', lang)}
        </button>
      </div>

      {chips.length > 1 && (
        <div ref={chipsRef} className={`${scrollFadeClass(chipsScrolled)} flex gap-1.5 overflow-x-auto py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`} role="group" aria-label="Rounds">
          {chips.map((r) => {
            const on = r.round === race.round
            return (
              <button
                key={r.round}
                type="button"
                onClick={handleOpenChip(r)}
                aria-pressed={on}
                className={`press flex min-h-11 shrink-0 items-center rounded-full border px-3.5 font-numbers text-2xs font-bold uppercase tracking-widest ${on ? 'border-f1red bg-f1red/15 text-f1red-text' : 'border-line text-muted'}`}
              >
                R{r.round}
              </button>
            )
          })}
        </div>
      )}

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="eyebrow">{isAr ? `الجولة ${race.round}` : `Round ${race.round}`}</p>
          <TrackStatus race={race} />
        </div>
        {/* A11Y-02 (Weekend half): the race name was the screen's
            <h1>, rendered AFTER ScreenTitle's <h2> — inverted
            heading order. It is now an <h2> with the same styling;
            ScreenTitle becoming the <h1> is the other half. */}
        <h2 className="mt-1 text-3xl">{fmtRaceGp(race, lang)}</h2>
        <p className="text-sm text-muted">
          {fmtCircuit(race, lang)}
          {race.country ? ` · ${fmtCountry(race, lang)}` : ''}
          {` · ${fmtDateLocale(race.date, lang)}`}
        </p>
        {/* PROD-13: a flagged round's one-line caveat (Race2027.note)
            surfaces here — R17 Türkiye carries one (FIA circuit
            homologation). */}
        {race.note && <p className="mt-1 text-sm leading-relaxed text-muted">{race.note}</p>}
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {race.sprint && <StatusPill tone="red-outline">{t('common.sprint', lang)}</StatusPill>}
          {isCompleted && <StatusPill tone="green">{t('common.completed', lang)}</StatusPill>}
          {isNext && <StatusPill tone="red">{t('common.next', lang)}</StatusPill>}
        </div>
      </div>

      <section className={`carbon-panel ${trackMode === 'speed' ? 'px-1.5 pb-3 pt-2.5' : 'px-3 pb-4 pt-3'}`} aria-label="Track">
        <div className="mb-1 flex items-center justify-end gap-1" role="group" aria-label="Track view mode">
          {([
            { id: 'sectors' as const, label: t('weekend.sectors', lang) },
            { id: 'speed' as const, label: t('weekend.corners', lang) },
          ]).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTrackMode(opt.id)}
              aria-pressed={trackMode === opt.id}
              className={`press flex min-h-9 items-center rounded-full border px-3 font-numbers text-2xs font-bold uppercase tracking-widest ${trackMode === opt.id ? 'border-ink bg-surface-raised text-ink' : 'border-line text-muted'}`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <TrackOutline
          key={`${race.circuit}-${trackMode}`}
          circuit={race.circuit}
          showStart
          showSectors
          animate={trackMode === 'sectors'}
          colorMode={trackMode}
          highlightSector={trackMode === 'sectors' ? focusSector : null}
          strokeWidth={DETAIL_STROKE[race.circuit] ?? 1.65}
          className={trackMode === 'speed' ? 'mx-auto h-[350px] w-full sm:h-[390px]' : 'mx-auto h-72 w-full'}
        />
        {trackMode === 'sectors' ? (
          <div className="mt-1 flex items-center justify-center gap-1.5" role="group" aria-label="Highlight sector">
            {(['S1', 'S2', 'S3'] as const).map((label, idx) => {
              const i = idx as 0 | 1 | 2
              const active = focusSector === i
              const isLight = typeof document !== 'undefined' && document.documentElement.classList.contains('light')
              const swatch = isLight ? SECTOR_COLORS_LIGHT[i] : SECTOR_COLORS[i]
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setFocusSector((prev) => (prev === i ? null : i))}
                  aria-pressed={active}
                  className={`press flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 font-numbers text-2xs font-bold uppercase tracking-widest ${active ? 'border-ink bg-surface-raised text-ink' : 'border-line text-muted'}`}
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: swatch }} aria-hidden="true" />
                  {label}
                </button>
              )
            })}
          </div>
        ) : (
          <div className="mt-1 flex items-center justify-center gap-3 font-numbers text-2xs font-bold uppercase tracking-widest text-muted" aria-label="Corner speed legend">
            {([t('weekend.fast', lang), t('weekend.medium', lang), t('weekend.braking', lang)] as const).map((label, idx) => {
              const isLight = typeof document !== 'undefined' && document.documentElement.classList.contains('light')
              const swatch = isLight ? SPEED_COLORS_LIGHT[idx] : SPEED_COLORS[idx]
              return (
                <span key={label} className="flex min-h-11 items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: swatch }} aria-hidden="true" />
                  {label}
                </span>
              )
            })}
          </div>
        )}
        {data ? (
          <TrackFacts data={data} circuit={race.circuit} sprint={race.sprint} />
        ) : (
          <p className="mt-3 text-xs2 text-muted">{t('weekend.trackDataTbd', lang)}</p>
        )}
      </section>

      <section className="carbon-panel p-3.5" aria-label="Weekend schedule">
        <h2 className="text-xl">{t('weekend.schedule', lang)}</h2>
        <p className="mt-1 text-xs2 leading-relaxed text-muted">
          {t('weekend.scheduleNote', lang)}
        </p>
        {/* Fixed aligned columns — day/date | session | Egypt time —
            so every row lines up whatever the session name's length.
            Day/date are the Cairo day of the start (Las Vegas race
            lands Sunday in Cairo). */}
        <div className="mt-3 divide-y divide-line">
          {sessions.map((s, idx) => (
              <div
                key={s.name}
                className={`flex items-center gap-3 py-2.5 first:pt-0 last:pb-0 ${idx < 3 ? `df-stagger-${idx + 1}` : 'df-fade-up'}`}
              >
                <span className="w-12 shrink-0 text-center">
                  <span className={`block text-2xs font-bold uppercase tracking-widest ${s.isRaceDay ? 'text-f1red-text' : 'text-muted'}`}>{s.weekday}</span>
                  <span className={`num block text-xl font-black leading-tight ${s.isRaceDay ? 'text-f1red-text' : 'text-ink'}`}>{s.dayNum}</span>
                </span>
                <span className="min-w-0 flex-1 truncate text-sm2 font-semibold text-ink">{fmtSessionName(s.name, lang)}</span>
                <span className="shrink-0 font-numbers text-sm font-bold text-ink">{s.time}</span>
              </div>
          ))}
        </div>
      </section>

      {/* M-05: a real reminder now. Without a confirmed race time the
          intent is stored and the button says so — the notification
          is scheduled only once the session time is published. */}
      <div
        role="status"
        className="flex w-full items-center justify-center gap-2 rounded-lg border border-line bg-surface-raised px-3 py-2.5 text-xs font-semibold text-muted"
      >
        <span className={reminderOn ? 'inline-flex text-success' : 'inline-flex text-muted'}>
          <IconBell filled={reminderOn} />
        </span>
        <span>
          {reminderOn
            ? t('weekend.remindersOn', lang)
            : t('weekend.remindersOff', lang)}
        </span>
      </div>
      {isNext && (
        <button type="button" onClick={onPredict} className="press tap-target btn-primary w-full px-4">
          {t('weekend.predictThis', lang)}
        </button>
      )}
      {isCompleted && (
        <button type="button" onClick={onResults} className="press tap-target btn-quiet w-full px-4">
          {t('weekend.viewResults', lang)}
        </button>
      )}
    </div>
  )
}
