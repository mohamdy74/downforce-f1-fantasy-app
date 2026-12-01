// Weekend — the website's Weekend tab slot, with the agreed spec (NOT
// the website's Weekend page layout): track-outline cards; tapping a
// race opens the race detail with the large white track outline,
// T1..Tn labels on the track, the turn count + the start point marked,
// and the session times below (date + Egypt time, TBD until confirmed
// from formula1.com — never invented). Completed rounds are marked
// above like the website: the RoundChips bar (completed rounds + the
// next race, last 6, most recent first) at the top of the detail, plus
// a green COMPLETED pill. Turn data: src/data/tracks2027.ts (verified
// against Wikipedia / formula1.com).

import { useState } from 'react'
import { RACES_2027, type Race2027 } from '../data/season2027'
import { trackData } from '../data/tracks2027'
import { store } from '../lib/store'
import { addDaysIso, fmtDate, fmtDay } from '../lib/utils'
import { ScreenTitle } from '../components/ScreenTitle'
import { FilterChips } from '../components/FilterChips'
import { Notice } from '../components/ui'
import { RoundCard } from '../components/RoundCard'
import { StatusPill } from '../components/StatusPill'
import { TrackOutline, DETAIL_STROKE } from '../components/TrackOutline'
import { TrackStatus } from '../components/TrackStatus'
import { IconChevronLeft } from '../components/icons'

type WeekendFilter = 'upcoming' | 'all' | 'completed'

/* Session days follow the F1 weekend format (FP1+FP2 Friday, FP3+Quali
   Saturday, race Sunday; sprint weekends: SQ Friday, sprint Saturday).
   Only the DAY is shown, taken from the confirmed weekend dates — the
   TIME is always TBD until formula1.com publishes it. `time` is the
   confirmed start time (Egypt time) once published; until then it stays
   unset and the row shows the TBD pill. */
function sessionsForDetail(race: Race2027): { name: string; date: string; time?: string }[] {
  const fri = race.weekendStart
  const sat = addDaysIso(race.weekendStart, 1)
  if (race.sprint) {
    return [
      { name: 'Practice 1', date: fri },
      { name: 'Sprint Qualifying', date: fri },
      { name: 'Sprint', date: sat },
      { name: 'Qualifying', date: sat },
      { name: 'Grand Prix', date: race.date },
    ]
  }
  return [
    { name: 'Practice 1', date: fri },
    { name: 'Practice 2', date: fri },
    { name: 'Practice 3', date: sat },
    { name: 'Qualifying', date: sat },
    { name: 'Grand Prix', date: race.date },
  ]
}

export function WeekendScreen({ goPredict, weekendRace, onOpenRace, onCloseRace, onResults }: {
  goPredict: () => void
  weekendRace: Race2027 | null
  onOpenRace: (r: Race2027) => void
  onCloseRace: () => void
  onResults: () => void
}) {
  const [filter, setFilter] = useState<WeekendFilter>('upcoming')
  const [reminders, setReminders] = useState<string[]>(() => store.reminders())
  const now = Date.now()
  const isPast = (r: Race2027) => new Date(`${r.date}T23:59:59Z`).getTime() < now
  const rounds = filter === 'all' ? RACES_2027 : filter === 'upcoming' ? RACES_2027.filter((r) => !isPast(r)) : RACES_2027.filter(isPast)
  const nextRound = RACES_2027.find((r) => !isPast(r))?.round

  if (weekendRace) {
    return (
      <WeekendDetail
        race={weekendRace}
        isNext={weekendRace.round === nextRound}
        isCompleted={isPast(weekendRace)}
        reminderOn={reminders.includes(String(weekendRace.round))}
        onToggleReminder={() => setReminders(store.toggleReminder(weekendRace.round))}
        onBack={onCloseRace}
        onOpenRace={onOpenRace}
        onPredict={goPredict}
        onResults={onResults}
      />
    )
  }

  return (
    <div className="space-y-4">
      <ScreenTitle>Weekend</ScreenTitle>
      <FilterChips
        options={[
          { id: 'upcoming' as const, label: 'Upcoming' },
          { id: 'all' as const, label: 'All Rounds' },
          { id: 'completed' as const, label: 'Completed' },
        ]}
        value={filter}
        onChange={setFilter}
        ariaLabel="Weekend filter"
      />
      <p className="micro-label">Weekend · 2027</p>
      <p className="text-sm leading-relaxed text-muted">Tap a race for its track, turns and session times. Tap the bell to set a local reminder on this device.</p>
      {rounds.length === 0 ? (
        <Notice>No completed rounds yet — the 2027 season starts {fmtDate(RACES_2027[0]!.date)}. Results will appear here once racing starts.</Notice>
      ) : (
        <div className="space-y-2">
          {rounds.map((r) => (
            <RoundCard
              key={r.round}
              race={r}
              isNext={r.round === nextRound}
              isCompleted={isPast(r)}
              reminderOn={reminders.includes(String(r.round))}
              onToggleReminder={() => setReminders(store.toggleReminder(r.round))}
              onOpen={() => onOpenRace(r)}
            />
          ))}
        </div>
      )}
      <button onClick={goPredict} className="press tap-target btn-primary w-full px-4">Predict the next GP</button>
    </div>
  )
}

/* Race detail: RoundChips bar (website) + track + turns + sessions. */
function WeekendDetail({ race, isNext, isCompleted, reminderOn, onToggleReminder, onBack, onOpenRace, onPredict, onResults }: {
  race: Race2027
  isNext: boolean
  isCompleted: boolean
  reminderOn: boolean
  onToggleReminder: () => void
  onBack: () => void
  onOpenRace: (r: Race2027) => void
  onPredict: () => void
  onResults: () => void
}) {
  const now = Date.now()
  const isPast = (r: Race2027) => new Date(`${r.date}T23:59:59Z`).getTime() < now
  const nextRound = RACES_2027.find((r) => !isPast(r))?.round
  // Website RoundChips rule: rounds with results + the current weekend,
  // last 6, most recent first.
  const chips = RACES_2027.filter((r) => isPast(r) || r.round === nextRound).slice(-6).reverse()
  const data = trackData(race.circuit)
  const sessions = sessionsForDetail(race)

  return (
    <div className="space-y-4">
      <div>
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to all weekends"
          className="press tap-target btn-quiet flex items-center gap-1 px-3"
        >
          <IconChevronLeft /> Back
        </button>
      </div>

      <div className="flex gap-1.5 overflow-x-auto py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Rounds">
        {chips.map((r) => {
          const on = r.round === race.round
          return (
            <button
              key={r.round}
              type="button"
              onClick={() => onOpenRace(r)}
              aria-pressed={on}
              className={`press flex min-h-12 shrink-0 items-center rounded-full border px-3.5 font-numbers text-[11px] font-bold uppercase tracking-widest ${on ? 'border-f1red bg-f1red/15 text-f1red-text' : 'border-line text-muted'}`}
            >
              R{r.round}
            </button>
          )
        })}
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="eyebrow">Round {race.round}</p>
          <TrackStatus date={race.date} />
        </div>
        <h1 className="mt-1 text-3xl">{race.gp}</h1>
        <p className="text-sm text-muted">
          {race.circuit}
          {race.country ? ` · ${race.country}` : ''}
          {` · ${fmtDate(race.date)}`}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {race.sprint && <StatusPill tone="red-outline">SPRINT</StatusPill>}
          {isCompleted && <StatusPill tone="green">COMPLETED</StatusPill>}
          {isNext && <StatusPill tone="red-outline">NEXT</StatusPill>}
        </div>
      </div>

      <section className="carbon-panel px-3 pb-4 pt-3" aria-label="Track">
        <TrackOutline circuit={race.circuit} showStart showTurns turns={data?.turns} strokeWidth={DETAIL_STROKE[race.circuit] ?? 2.4} className="mx-auto h-72 w-full" />
        {data ? (
          <>
            <p className="micro-label mt-3">{data.turns} turns</p>
            <p className="mt-1 text-[13px] text-muted">Start/finish: {data.startStraight}</p>
            {race.circuit === 'Madrid' && (
              <p className="mt-2 text-[13px] text-muted">Track outline approximate — re-check against the official map before launch.</p>
            )}
          </>
        ) : (
          <p className="mt-3 text-[13px] text-muted">Turn data TBD.</p>
        )}
      </section>

      <section className="carbon-panel p-4" aria-label="Session times">
        <h2 className="text-xl">Session times</h2>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">
          Egypt time (Africa/Cairo) — confirmed from formula1.com when published.
        </p>
        <div className="mt-3 divide-y divide-line">
          {sessions.map((s) => (
            <div key={s.name} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
              <span className="min-w-0 flex-1 text-[15px] font-semibold text-ink">{s.name}</span>
              {/* Fixed-width right-aligned date/time column: every row's
                  date (and, once confirmed, the time directly under it)
                  lines up in the same column whatever the session
                  name's length. */}
              <span className="w-24 shrink-0 text-right">
                <span className="block text-[13px] leading-snug text-muted">{fmtDay(s.date)}</span>
                {s.time && <span className="block text-[13px] font-semibold leading-snug text-ink">{s.time}</span>}
              </span>
              <StatusPill tone="muted-outline">TBD</StatusPill>
            </div>
          ))}
        </div>
      </section>

      <button
        type="button"
        onClick={onToggleReminder}
        aria-pressed={reminderOn}
        className="press tap-target btn-quiet w-full px-4"
      >
        {reminderOn ? 'Reminder on ✓ — tap to turn off' : 'Set a reminder for this race'}
      </button>
      {isNext && (
        <button type="button" onClick={onPredict} className="press tap-target btn-primary w-full px-4">
          Predict this GP
        </button>
      )}
      {isCompleted && (
        <button type="button" onClick={onResults} className="press tap-target btn-quiet w-full px-4">
          View results
        </button>
      )}
    </div>
  )
}
