// Home (Paddock) — extracted verbatim from App.tsx (ARCH-04):
// the app root owned auth + theme + updates + nav AND this ~170-line
// screen. Home edits no longer touch the app root. Props are
// unchanged from the inline version.
import { useEffect, useMemo, useState } from 'react'
import {
  RACES_2027,
  type Race2027,
} from '../data/season2027'
import { useCountdown, isRacePast } from '../lib/utils'
import { sessionsFor, weekendChecklist, type PredictMode } from '../lib/predict'
import { maxPointsForWeekend } from '../lib/scoring'
import { PICKS_CHANGED_EVENT, store } from '../lib/store'
import { SessionRow } from '../components/SessionRow'
import { trackOutlinePath, trackOutlineViewBox } from '../components/TrackOutline'
import { WeekendChecklist } from '../components/WeekendChecklist'
import { fmtCircuit, fmtRaceGp, fmtWeekendRange, t, useLang } from '../lib/i18n'

/* --- Home (Paddock) ------------------------------------------------------
   Race-first Home: the preview's race hero (round kicker, next-race
   card with the round's ghost track outline, boxed countdown, red CTA)
   in the app's Exo 2 / Rajdhani fonts with real data — then, exactly
   as before, the season progress bar, the weekend sessions and the
   rules link. The scoring grid was removed 2026-12-02 (it duplicated
   the Rules screen). The countdown turns red and pulses under 2h
   (website Countdown). B-01 (2026-12-07): the stat tiles and league
   snapshot were demo data — dropped; the league lives on Standings. */


export function HomeScreen({ upcoming, active, goPredict, onResults, onRules }: {
  upcoming: Race2027 | null
  active: boolean
  goPredict: (mode: PredictMode) => void
  onResults: () => void
  onRules: () => void
}) {
  // The countdown lives here, not in the App root: it used to re-render
  // the whole tree every second on every tab. It only ticks while Home
  // is the active tab (and pauses while the document is hidden); the
  // session rows derive their countdowns from the same tick.
  const { lang, isAr } = useLang()
  const raceStartUtc = upcoming?.sessions.find((x) => x.key === 'race')?.startUtc
  const countdown = useCountdown(raceStartUtc ?? upcoming?.date ?? '2027-03-14', active)
  const pad = (v: number) => String(v).padStart(2, '0')
  /* FE-08: the 1 s tick used to re-parse the ghost track path/viewBox,
     re-format the weekend range and rebuild the session list on every
     tick. All three are memoized on [upcoming] — a tick now only
     recomputes the countdown digits. */
  const sessions = useMemo(() => (upcoming ? sessionsFor(upcoming) : []), [upcoming])
  const ghostPath = useMemo(() => (upcoming ? trackOutlinePath(upcoming.circuit) : null), [upcoming])
  const ghostViewBox = useMemo(() => (upcoming ? trackOutlineViewBox(upcoming.circuit) : '0 0 100 100'), [upcoming])
  const rangeLabel = useMemo(
    () => (upcoming ? fmtWeekendRange(upcoming.weekendStart, upcoming.weekendEnd, lang) : null),
    [upcoming, lang],
  )
  /* PDF takeaway #4 — "Your weekend" checklist, derived from the SAVED
     pick for the upcoming round (a draft on Predict does not count).
     Re-reads on picks-changed as well as on the 1 s tick, so a save
     on Predict shows here the moment you come back. */
  const [picksTick, setPicksTick] = useState(0)
  useEffect(() => {
    const onChange = () => setPicksTick((t) => t + 1)
    window.addEventListener(PICKS_CHANGED_EVENT, onChange)
    return () => window.removeEventListener(PICKS_CHANGED_EVENT, onChange)
  }, [])
  const checklist = useMemo(
    () => (upcoming ? weekendChecklist(store.gpPick(upcoming.round), store.sprintPick(upcoming.round)) : null),
    [upcoming, picksTick],
  )
  const kicker = !upcoming
    ? t('home.seasonComplete', lang)
    : upcoming.round === 1
      ? (isAr ? 'افتتاحية الموسم · الجولة 1' : 'Season opener · Round 1')
      : upcoming.round === RACES_2027.length
        ? (isAr ? `ختام الموسم · الجولة ${upcoming.round}` : `Season finale · Round ${upcoming.round}`)
        : (isAr ? `الجولة ${upcoming.round}` : `Round ${upcoming.round}`)
  /* ARCH-07: shared isRacePast — the 1 s countdown tick already
     refreshes `now` here, so no visibility hook is needed. */
  const now = Date.now()
  const nextIdx = sessions.findIndex((s) => new Date(`${s.date}T23:59:59Z`).getTime() >= now)
  const doneCount = RACES_2027.filter((r) => isRacePast(r, now)).length
  /* Red pulse in the final 2h before race day (website Countdown:
     under 2h → text-primary + animate-pulse). */
  const hot = !countdown.done && countdown.d === 0 && countdown.h < 2
  return (
    <div className="space-y-3">
      <div>
        <p className="eyebrow">{kicker}</p>
        <section className="race-hero mt-2" aria-labelledby="next-gp-heading">
          {ghostPath && (
            <svg className="hero-track" viewBox={ghostViewBox} fill="none" aria-hidden="true">
              <path d={ghostPath} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
            </svg>
          )}
          <div className="relative flex items-center justify-between gap-2">
            {upcoming ? (
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-f1red/40 bg-f1red/15 px-2.5 py-0.5 font-numbers text-2xs font-bold uppercase tracking-[0.14em] text-f1red-text">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-f1red" />
                {t('home.nextRace', lang)}
              </span>
            ) : (
              <span className="hero-eyebrow">{t('home.seasonComplete', lang)}</span>
            )}
            {upcoming?.sprint && <span className="inline-flex shrink-0 items-center rounded-full border border-line bg-surface-raised px-2 py-0.5 font-numbers text-2xs font-bold tracking-[0.08em] text-ink">SPRINT</span>}
          </div>
          <h1 id="next-gp-heading" className="title relative mt-2">
            {upcoming ? (
              isAr ? (
                <span className="font-bold">{fmtRaceGp(upcoming, 'ar')}</span>
              ) : (
                <>
                  <span className="lockup-script">{upcoming.shortName.split(' ')[0]}</span>{' '}
                  <span className="lockup-surname">{[...upcoming.shortName.split(' ').slice(1), 'GP'].join(' ')}</span>
                </>
              )
            ) : (
              t('home.seasonComplete', lang)
            )}
          </h1>
          {upcoming && (
            <p className="hero-meta relative mt-1">
              {fmtCircuit(upcoming, lang)} · {rangeLabel}
            </p>
          )}
          {upcoming ? (
            <div
              className={`count-boxes relative ${hot ? 'countdown-hot animate-pulse' : ''}`}
              role="timer"
              aria-label={countdown.done ? 'Race day' : `Next race in ${countdown.d} days, ${countdown.h} hours, ${countdown.m} minutes and ${countdown.s} seconds`}
            >
              {countdown.done ? (
                <span className="num flex-1 py-2 text-center text-lg2 font-black">{t('home.raceDay', lang)}</span>
              ) : (
                <>
                  <div className="count-box"><b className="df-ltr">{pad(countdown.d)}</b><span>{t('home.days', lang)}</span></div>
                  <div className="count-box"><b className="df-ltr">{pad(countdown.h)}</b><span>{t('home.hrs', lang)}</span></div>
                  <div className="count-box"><b className="df-ltr">{pad(countdown.m)}</b><span>{t('home.min', lang)}</span></div>
                  {countdown.d <= 7 && <div className="count-box"><b className="df-ltr">{pad(countdown.s)}</b><span>{t('home.sec', lang)}</span></div>}
                </>
              )}
            </div>
          ) : (
            <p className="hero-meta relative mt-4">{t('home.seasonCompleteMsg', lang)}</p>
          )}
        </section>
      </div>

      {/* B-01: the stat tiles (Your pts / League rank / Best round)
          and the league snapshot below were demo-league numbers — they
          are dropped entirely. The hero stays: its identity is its
          layout, not the numbers under it. The league lives on the
          Standings tab (empty until the backend wires it). */}

      <button type="button" onClick={() => goPredict('race')} className="hero-cta press tap-target">
        {t('home.makePredictions', lang)}
        <svg className={isAr ? 'df-flip-rtl' : undefined} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
      </button>

      {upcoming && checklist && (
        <WeekendChecklist
          sprint={upcoming.sprint}
          checklist={checklist}
          maxPoints={maxPointsForWeekend(upcoming.sprint)}
          onPick={goPredict}
          onRules={onRules}
          compact
        />
      )}

      <section className="pt-1" aria-label="Season progress">
        <div className="flex items-center justify-between">
          <span className="micro-label">{t('home.seasonProgress', lang)}</span>
          <span className="micro-label"><span className="df-ltr">{doneCount} / {RACES_2027.length}</span> {t('home.races', lang)}</span>
        </div>
        <div className="mt-2 flex gap-1" role="img" aria-label={`${doneCount} of ${RACES_2027.length} races completed`}>
          {RACES_2027.map((r) => (
            <span
              key={r.round}
              className={`h-2 flex-1 rounded-sm ${isRacePast(r, now) ? 'bg-f1red' : r.round === upcoming?.round ? 'bg-f1red ring-1 ring-f1red-text/60' : 'bg-surface-raised'}`}
            />
          ))}
        </div>
      </section>

      <section className="pt-2" aria-labelledby="sessions-heading">
        <h2 id="sessions-heading" className="mb-3 text-base">{t('home.weekendSessions', lang)}</h2>
        <ol className="space-y-2">
          {sessions.map((s, i) => {
            const isSaved = checklist
              ? s.mode === 'pole'
                ? checklist.poleCode !== null
                : s.mode === 'sprintPole'
                  ? checklist.sprintPoleCode !== null
                  : s.mode === 'race'
                    ? checklist.top10Count === 10
                    : s.mode === 'sprint'
                      ? checklist.top8Count === 8
                      : false
              : false
            return (
              <SessionRow
                key={s.key}
                index={i}
                session={s}
                status={nextIdx === -1 ? 'done' : i === nextIdx ? 'next' : i < nextIdx ? 'done' : 'open'}
                saved={isSaved}
                onPick={goPredict}
                onResults={onResults}
                now={countdown.now}
              />
            )
          })}
        </ol>
        <p className="mt-2 text-xs leading-relaxed text-muted">{t('home.sessionsHint', lang)}</p>
        <button type="button" onClick={onResults} className="press tap-target mt-1 w-full text-start text-sm font-semibold text-f1red-text">
          {t('home.resultsLink', lang)} {isAr ? '←' : '→'}
        </button>
      </section>

      {/* The "How scoring works" grid lived here (audit §2) — removed:
          it duplicated the Rules screen and pushed the primary task a
          full viewport down. One quiet link row keeps it discoverable. */}
      {!checklist && (
        <button type="button" onClick={onRules} className="press tap-target flex h-12 w-full items-center text-xs2 font-semibold text-muted">
          {t('home.seeRules', lang)} {isAr ? '←' : '→'}
        </button>
      )}
    </div>
  )
}
