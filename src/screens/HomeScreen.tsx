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
import { IconCheck } from '../components/icons'

/* --- Home (Paddock) ------------------------------------------------------
   Race-first Home: the preview's race hero (round kicker, next-race
   card with the round's ghost track outline, boxed countdown, red CTA)
   in the app's Exo 2 / Rajdhani fonts with real data — then, exactly
   as before, the season progress bar, the weekend sessions and the
   rules link. The scoring grid was removed 2026-12-02 (it duplicated
   the Rules screen). The countdown turns red and pulses under 2h
   (website Countdown). B-01 (2026-12-07): the stat tiles and league
   snapshot were demo data — dropped; the league lives on Standings. */
function weekendRange(startIso: string, endIso: string): string {
  const s = new Date(`${startIso}T12:00:00Z`)
  const e = new Date(`${endIso}T12:00:00Z`)
  const wd = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' })
  const mo = (d: Date) => d.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' })
  const startPart = s.getUTCMonth() === e.getUTCMonth()
    ? `${wd(s)} ${s.getUTCDate()}`
    : `${wd(s)} ${s.getUTCDate()} ${mo(s)}`
  return `${startPart} – ${wd(e)} ${e.getUTCDate()} ${mo(e)} ${e.getUTCFullYear()}`
}

/** One row of the "Your weekend" checklist (PDF takeaway #4): a green
    check square when done, the value on the right. */
function ChecklistRow({ label, done, value }: { label: string; done: boolean; value: string }) {
  return (
    <li className="flex items-center justify-between gap-2">
      <span className="flex min-w-0 items-center gap-2.5">
        <span
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded ${done ? 'bg-success text-on-accent' : 'border border-line'}`}
          aria-hidden="true"
        >
          {done ? <IconCheck /> : null}
        </span>
        <span className="text-sm font-bold uppercase tracking-wide text-ink">{label}</span>
      </span>
      <span className="shrink-0 font-numbers text-sm font-bold text-ink">{value}</span>
    </li>
  )
}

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
  const countdown = useCountdown(upcoming?.date ?? '2027-03-14', active)
  const pad = (v: number) => String(v).padStart(2, '0')
  /* FE-08: the 1 s tick used to re-parse the ghost track path/viewBox,
     re-format the weekend range and rebuild the session list on every
     tick. All three are memoized on [upcoming] — a tick now only
     recomputes the countdown digits. */
  const sessions = useMemo(() => (upcoming ? sessionsFor(upcoming) : []), [upcoming])
  const ghostPath = useMemo(() => (upcoming ? trackOutlinePath(upcoming.circuit) : null), [upcoming])
  const ghostViewBox = useMemo(() => (upcoming ? trackOutlineViewBox(upcoming.circuit) : '0 0 100 100'), [upcoming])
  const rangeLabel = useMemo(
    () => (upcoming ? weekendRange(upcoming.weekendStart, upcoming.weekendEnd) : null),
    [upcoming],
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
    () => (upcoming ? weekendChecklist(store.gpPick(upcoming.round)) : null),
    [upcoming, picksTick],
  )
  const kicker = !upcoming
    ? 'Season complete'
    : upcoming.round === 1
      ? 'Season opener · Round 1'
      : upcoming.round === RACES_2027.length
        ? `Season finale · Round ${upcoming.round}`
        : `Round ${upcoming.round}`
  /* ARCH-07: shared isRacePast — the 1 s countdown tick already
     refreshes `now` here, so no visibility hook is needed. */
  const now = Date.now()
  const nextIdx = sessions.findIndex((s) => new Date(`${s.date}T23:59:59Z`).getTime() >= now)
  const doneCount = RACES_2027.filter((r) => isRacePast(r, now)).length
  /* Red pulse in the final 2h before race day (website Countdown:
     under 2h → text-primary + animate-pulse). */
  const hot = !countdown.done && countdown.d === 0 && countdown.h < 2
  return (
    <div className="space-y-4">
      <div>
        <p className="eyebrow">{kicker}</p>
        <section className="race-hero mt-2" aria-labelledby="next-gp-heading">
          {ghostPath && (
            <svg className="hero-track" viewBox={ghostViewBox} fill="none" aria-hidden="true">
              <path d={ghostPath} strokeWidth={1.5} strokeLinejoin="round" />
            </svg>
          )}
          <div className="relative flex items-center justify-between gap-2">
            <span className="hero-eyebrow">Next race</span>
            {upcoming?.sprint && <span className="inline-flex shrink-0 items-center rounded-full bg-f1red px-2 py-0.5 text-2xs font-bold tracking-[0.08em] text-on-accent">SPRINT</span>}
          </div>
          <h1 id="next-gp-heading" className="title relative mt-2">
            {upcoming ? (
              <>
                {/* Two-font lockup (user pick 2026-12-04): first word in
                    Allura, the rest in Exo 2 700 italic. */}
                <span className="lockup-script">{upcoming.shortName.split(' ')[0]}</span>{' '}
                <span className="lockup-surname">{[...upcoming.shortName.split(' ').slice(1), 'GP'].join(' ')}</span>
              </>
            ) : (
              'Season complete'
            )}
          </h1>
          {upcoming && (
            <p className="hero-meta relative mt-1">
              {upcoming.circuit} · {rangeLabel}
            </p>
          )}
          {upcoming ? (
            <div
              className={`count-boxes relative ${hot ? 'countdown-hot animate-pulse' : ''}`}
              role="timer"
              aria-label={countdown.done ? 'Race day' : `Next race in ${countdown.d} days, ${countdown.h} hours, ${countdown.m} minutes and ${countdown.s} seconds`}
            >
              {countdown.done ? (
                <span className="num flex-1 py-2 text-center text-lg2 font-black">RACE DAY</span>
              ) : (
                <>
                  <div className="count-box"><b>{pad(countdown.d)}</b><span>Days</span></div>
                  <div className="count-box"><b>{pad(countdown.h)}</b><span>Hrs</span></div>
                  <div className="count-box"><b>{pad(countdown.m)}</b><span>Min</span></div>
                  {countdown.d <= 7 && <div className="count-box"><b>{pad(countdown.s)}</b><span>Sec</span></div>}
                </>
              )}
            </div>
          ) : (
            <p className="hero-meta relative mt-4">The 2027 season is complete — see you in 2028.</p>
          )}
        </section>
      </div>

      {/* B-01: the stat tiles (Your pts / League rank / Best round)
          and the league snapshot below were demo-league numbers — they
          are dropped entirely. The hero stays: its identity is its
          layout, not the numbers under it. The league lives on the
          Standings tab (empty until the backend wires it). */}

      <button type="button" onClick={() => goPredict('race')} className="hero-cta press tap-target">
        Make your prediction
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
      </button>

      {upcoming && checklist && (
        <section className="carbon-panel p-4" aria-label="Your weekend picks">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base">Your weekend</h2>
            <button type="button" onClick={() => goPredict('race')} className="press tap-target text-sm font-bold text-f1red-text">
              Edit picks →
            </button>
          </div>
          {/* Second PDF: weekend target — what the weekend is worth. */}
          <p className="mt-2 text-xs2 leading-relaxed text-muted">
            <span className="font-bold uppercase tracking-wide text-ink">Weekend target · {maxPointsForWeekend(upcoming.sprint)} points available</span>
            <br />
            {upcoming.sprint
              ? 'Ten GP positions, pole, fastest lap and DNF, plus sprint grid and sprint pole.'
              : 'Ten GP positions, pole, fastest lap and DNF.'}
          </p>
          <ul className="mt-3 space-y-2.5">
            <ChecklistRow label="Top 10" done={checklist.top10Count === 10} value={`${checklist.top10Count} / 10`} />
            <ChecklistRow label="Pole" done={checklist.poleCode !== null} value={checklist.poleCode ?? '—'} />
            <ChecklistRow label="Fastest lap" done={checklist.flCode !== null} value={checklist.flCode ?? '—'} />
            <ChecklistRow label="DNF" done={checklist.dnfCode !== null} value={checklist.dnfCode ?? '—'} />
          </ul>
        </section>
      )}

      <section aria-label="Season progress">
        <div className="flex items-center justify-between">
          <span className="micro-label">Season progress</span>
          <span className="micro-label">{doneCount} / {RACES_2027.length} races</span>
        </div>
        <div className="mt-2 flex gap-1" role="img" aria-label={`${doneCount} of ${RACES_2027.length} races completed`}>
          {RACES_2027.map((r) => (
            <span
              key={r.round}
              title={r.gp}
              className={`h-2 flex-1 rounded-sm ${isRacePast(r, now) ? 'bg-f1red' : r.round === upcoming?.round ? 'animate-pulse bg-f1red' : 'bg-surface-raised'}`}
            />
          ))}
        </div>
      </section>

      <section aria-labelledby="sessions-heading">
        <h2 id="sessions-heading" className="mb-3 text-base">Weekend sessions</h2>
        <ol className="space-y-2">
          {sessions.map((s, i) => (
            <SessionRow
              key={s.key}
              index={i}
              session={s}
              status={nextIdx === -1 ? 'done' : i === nextIdx ? 'next' : i < nextIdx ? 'done' : 'open'}
              onPick={goPredict}
              onResults={onResults}
              now={countdown.now}
            />
          ))}
        </ol>
        <p className="mt-2 text-xs leading-relaxed text-muted">Tap a session to make its pick; finished sessions open Results.</p>
        <button type="button" onClick={onResults} className="press tap-target mt-1 w-full text-left text-sm font-semibold text-f1red-text">
          Results · completed rounds →
        </button>
      </section>

      {/* The "How scoring works" grid lived here (audit §2) — removed:
          it duplicated the Rules screen and pushed the primary task a
          full viewport down. One quiet link row keeps it discoverable. */}
      <button type="button" onClick={onRules} className="press tap-target flex h-12 w-full items-center text-xs2 font-semibold text-muted">
        See the full rules →
      </button>
    </div>
  )
}
