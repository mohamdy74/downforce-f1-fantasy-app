// Predict — the website's method, as-is (predict.tsx): pole section →
// Top 10 grid → bonus picks → sticky save bar, with the "Action Needed
// · n/10 Picked" banner, a "Start picking" jump button and
// repeat-last-picks. On sprint weekends a Grand Prix / Sprint tab
// switcher (website: two mono buttons, active = red) swaps the same
// flow to the sprint picks. One save per tab (the GP save writes the
// whole GP pick: Top 10 + pole + fastest lap + DNF, merged with the
// stored pick). Partial saves are allowed (user request 2026-12-01):
// any pick can be saved on its own (pole-only, bonus-only, partial
// Top 10); each saved pick earns its own points if correct, but only
// a submitted Top 10 avoids the −15. The user can complete and
// re-save before lock. The save bar carries the penalty + lock deadline
// (app: −15 for no picks, NOT the site's −25). Session times do not
// exist in the 2027 data — lock rules are stated as rules ("when
// qualifying starts"), never invented times.

import { useEffect, useRef, useState } from 'react'
import { DRIVERS_2027, driverById, type Race2027 } from '../data/season2027'
import { store, type GpPick, type SprintPick } from '../lib/store'
import { MAX_SPRINT_POINTS, NO_TOP10_PENALTY, maxPointsForWeekend } from '../lib/scoring'
import { isLocked, isPoleLocked, isSprintLocked, isSprintPoleLocked } from '../lib/lock'
import { DNF_EXCLUDED } from '../lib/predict'
import { usePolePick } from '../lib/usePolePick'
import { move } from '../lib/utils'
import { ScreenTitle } from '../components/ScreenTitle'
import { AddDriversList, OrderedPickRow, PickSelect } from '../components/DriverRow'
import { PoleSaveButton } from '../components/PoleSaveButton'
import { TrackStatus } from '../components/TrackStatus'
import { IconCheck, IconX } from '../components/icons'

export type PredictTarget = {
  tab: 'race' | 'sprint'
  section: 'pole-section' | 'grid-section' | 'sprint-pole-section' | 'sprint-grid-section'
}

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

/** "Action Needed" banner (website predict.tsx): red in the app — the
    site's banner is gold, but gold is P1/winner only here. */
function ActionBanner({ picked, total, poleName, headline, sub, onJump }: {
  picked: number
  total: number
  poleName: string | null
  headline: string
  sub: string
  onJump: () => void
}) {
  return (
    <div
      className="carbon-panel overflow-hidden p-3.5"
      style={{ borderColor: 'color-mix(in srgb, var(--color-f1red) 45%, var(--color-line))' }}
    >
      <div className="flex flex-col gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-f1red-text/50 bg-f1red/15 px-2.5 py-0.5 font-numbers text-[11px] font-bold uppercase tracking-widest text-f1red-text">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-f1red-text" aria-hidden="true" />
              Action Needed · {picked}/{total} Picked
            </span>
            {poleName && (
              <span className="inline-flex items-center gap-1 rounded-full border border-success/40 bg-success/15 px-2 py-0.5 font-numbers text-[11px] font-bold uppercase tracking-widest text-success">
                Pole: {poleName} ✓
              </span>
            )}
          </div>
          <p className="display mt-2 text-base font-extrabold uppercase text-ink">{headline}</p>
          <p className="mt-0.5 text-xs text-muted">{sub}</p>
        </div>
        {/* PROD-06: the jump control is a text link, not a third red
            button — the sticky save bar is the screen's one primary
            save, and the pole save below is quiet. */}
        <button type="button" onClick={onJump} className="press tap-target self-start px-2 text-left text-sm font-bold text-f1red-text">
          Start picking ↓
        </button>
      </div>
    </div>
  )
}

export function PredictScreen({ race, target, onTargetHandled }: {
  race: Race2027 | null
  target: PredictTarget | null
  onTargetHandled: () => void
}) {
  const gpRound = race?.round ?? 1
  const [sprintTab, setSprintTab] = useState<'race' | 'sprint'>('race')
  /* The sprint tab only exists on sprint weekends — a sprint jump target
     on a normal weekend falls back to the Grand Prix flow. */
  const activeTab = race?.sprint ? sprintTab : 'race'
  /* PROD-01 client lock (interim rule, lib/lock.ts — race date only,
     no session times invented): pole locks at qualifying (day before
     the race), Top 10 + bonuses at race start (race day 00:00 UTC).
     The store also refuses locked saves (defense in depth); the UI
     below only disables what the lock already forbids. */
  const locked = isLocked(race)
  const poleLocked = isPoleLocked(race)
  const sprintLocked = isSprintLocked(race)
  const sprintPoleLocked = isSprintPoleLocked(race)
  const tabLocked = activeTab === 'race' ? locked : sprintLocked
  /* ARCH-03 (done): one `scanPicks(gpRound)` walk reads the current
     round's GP + sprint picks AND the most recent earlier picks
     (repeat-last sources) — 2 reads for R1, 4 when the previous
     round has picks — and `usePolePick` takes that pick instead of
     re-reading the store. The old mount did ~54 reads (4
     initializers + usePolePick 4× + two independent up-to-23-round
     scans). The rollover effect below uses the same single walk. */
  const [initialScan] = useState(() => store.scanPicks(gpRound))
  const [top10, setTop10] = useState<string[]>(() => initialScan.gp?.top10 ?? [])
  const [fl, setFl] = useState<string | null>(() => initialScan.gp?.fastestLap ?? null)
  /* PROD-05: a stored DNF pick for an excluded team (saved under the
     old rules) is invalid: the field shows "No pick yet" AND the
     banner below says why + who — it used to vanish silently and get
     overwritten with null on the next save. The store-level rejection
     (saveGpPick) and the DB trigger are the other halves; they live
     in store.ts / the backend migration, not this file. */
  const [dnf, setDnf] = useState<string | null>(() => {
    const v = initialScan.gp?.dnf ?? null
    return v !== null && DNF_EXCLUDED.includes(v) ? null : v
  })
  const [dnfInvalidated, setDnfInvalidated] = useState<string | null>(() => {
    const v = initialScan.gp?.dnf ?? null
    return v !== null && DNF_EXCLUDED.includes(v) ? v : null
  })
  const [top8, setTop8] = useState<string[]>(() => initialScan.sp?.top8 ?? [])
  /* Pole state lives in the shared hook (audit §1/§3): the Paddock
     pole card is a second trigger on the same state — saving from
     either screen updates both. */
  const {
    pole, setPole, sprintPole, setSprintPole,
    savedGpPick, savedSprintPick, poleDirty, sprintPoleDirty,
    poleSaved, sprintPoleSaved, saveGpPoleOnly, saveSprintPoleOnly,
  } = usePolePick(gpRound, { gp: initialScan.gp, sp: initialScan.sp })
  /* PROD-06: a pole-only save flashes its own text — it must never
     read as a full save. 'gp-pole'/'sprint-pole' = pole saved, Top 10
     still needed; 'gp'/'sprint' = the whole pick saved. */
  const [savedFlash, setSavedFlash] = useState<'gp' | 'gp-pole' | 'sprint' | 'sprint-pole' | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)

  /* Undo snackbar (re-audit P2): Remove and Repeat-last used to destroy
     work silently. Both snapshot the picks first and offer Undo for ~6s;
     saving clears it. */
  const [undo, setUndo] = useState<{ message: string; restore: () => void } | null>(null)
  useEffect(() => {
    if (!undo) return
    const t = window.setTimeout(() => setUndo(null), 6000)
    return () => window.clearTimeout(t)
  }, [undo])

  const hasSavedGp = savedGpPick !== null && savedGpPick.top10.length === 10
  const hasSavedSprint = savedSprintPick !== null && savedSprintPick.top8.length === 8

  const remainingTop10 = DRIVERS_2027.filter((d) => !top10.includes(d.id))
  const remainingTop8 = DRIVERS_2027.filter((d) => !top8.includes(d.id))
  const [lastGp, setLastGp] = useState(() => initialScan.lastGp)
  const [lastSprint, setLastSprint] = useState(() => initialScan.lastSprint)

  /* ARCH-15: the round-rollover sync — this effect is what lets
     App.tsx drop `key={gpRound}`. Without it the draft state above
     (useState initializers, read once at mount) would keep showing
     the OLD round's draft under the NEW round's header after a
     rollover, and saveGp would write it under the new round.
     (Pole already syncs: usePolePick has its own round effect, which
     runs first — it resets pole/sprintPole to the new round's stored
     pick. A dirty old pole draft is therefore lost on rollover, same
     as under the old remount; only Top 10 / FL / DNF / Top 8 get the
     persist attempt below.)
     On rollover: a dirty draft is first persisted under the OLD round
     (partial saves are allowed, and a persisted Top 10 becomes the
     new round's repeat-last source). The store refuses that write
     when the old round has locked — rollover happens at 23:59:59Z on
     race day (nextRace), i.e. after the race lock, so in practice the
     persist fails and the notice below says so honestly instead of
     silently dropping the work. Then every round-scoped state resets
     to the new round's stored pick, and the undo snapshot (which
     would restore old-round values) is cleared. */
  const prevRoundRef = useRef(gpRound)
  useEffect(() => {
    const prevRound = prevRoundRef.current
    if (prevRound === gpRound) return
    prevRoundRef.current = gpRound
    const sameList = (a: string[], b: string[]) =>
      a.length === b.length && a.every((v, i) => v === b[i])
    const storedGp = store.gpPick(prevRound)
    const storedSp = store.sprintPick(prevRound)
    const gpDirty =
      !sameList(top10, storedGp?.top10 ?? []) ||
      fl !== (storedGp?.fastestLap ?? null) ||
      dnf !== (storedGp?.dnf ?? null)
    const sprintDirty = !sameList(top8, storedSp?.top8 ?? [])
    let lost = false
    if (gpDirty) {
      const ok = store.saveGpPick(prevRound, {
        top10,
        pole: storedGp?.pole ?? null,
        fastestLap: fl,
        dnf,
        savedAt: new Date().toISOString(),
      })
      if (!ok) lost = true
    }
    if (sprintDirty) {
      const ok = store.saveSprintPick(prevRound, {
        top8,
        pole: storedSp?.pole ?? null,
        savedAt: new Date().toISOString(),
      })
      if (!ok) lost = true
    }
    const nextScan = store.scanPicks(gpRound)
    const nextGp = nextScan.gp
    const nextSp = nextScan.sp
    setTop10(nextGp?.top10 ?? [])
    setFl(nextGp?.fastestLap ?? null)
    const nextDnf = nextGp?.dnf ?? null
    setDnf(nextDnf !== null && DNF_EXCLUDED.includes(nextDnf) ? null : nextDnf)
    setDnfInvalidated(nextDnf !== null && DNF_EXCLUDED.includes(nextDnf) ? nextDnf : null)
    setTop8(nextSp?.top8 ?? [])
    setLastGp(nextScan.lastGp)
    setLastSprint(nextScan.lastSprint)
    setSavedFlash(null)
    setUndo(null)
    if (lost) {
      setSaveError(
        `Your unsaved R${prevRound} picks couldn't be saved — that round had locked. Your R${gpRound} picks are shown below.`,
      )
    }
    // Deps are [gpRound] on purpose: the closure must read the
    // pre-rollover draft (the commit where gpRound changed), not a
    // later one. No react-hooks eslint plugin is configured in this
    // repo, so no exhaustive-deps rule fires on this.
  }, [gpRound])

  /* Jump target from Home (a session row) or the banner: switch to the
     right tab, then scroll to the section once it has rendered. */
  useEffect(() => {
    if (!target) return
    setSprintTab(target.tab)
    const t = window.setTimeout(() => {
      scrollToSection(target.section)
      onTargetHandled()
    }, 60)
    return () => window.clearTimeout(t)
  }, [target, onTargetHandled])

  const gpComplete = top10.length === 10
  const sprintComplete = top8.length === 8

  /* Pole-only / partial saves (user request 2026-12-01, corrected
     same day): ANY pick can be saved — pole-only, bonus-only, a
     partial Top 10, any combination. Each saved pick earns its own
     points if correct (pole +3, FL +3, DNF +1; unfilled Top 10 slots
     score 0). But a partial save does NOT avoid the −15: the penalty
     is tied ONLY to the Top 10 and applies whenever the Top 10 is not
     submitted by lock. Only a submitted Top 10 avoids it. Note: no
     scoring engine exists in the app (scoring.ts is display rows
     only) — "submitted" is defined by a saved pick existing in
     storage, and the −15 rule lives in docs/SCORING.md. */
  const canSaveGp = pole !== null || fl !== null || dnf !== null || top10.length > 0
  const canSaveSprint = sprintPole !== null || top8.length > 0

  function saveGp() {
    if (locked) {
      setSaveError('Picks are locked for this round — the race has started (or passed). Your saved picks are shown above and can’t be changed.')
      return
    }
    /* PROD-05: the store refuses an excluded-team DNF — say why here
       instead of the generic storage-failure line. (The picker
       excludes these drivers, so this only fires for a stale draft.) */
    if (dnf !== null && DNF_EXCLUDED.includes(dnf)) {
      setSaveError('That DNF pick is no longer eligible — Cadillac and Aston Martin drivers can’t be picked for DNF. Pick again.')
      return
    }
    const nowIso = new Date().toISOString()
    const pick: GpPick = { top10, pole, fastestLap: fl, dnf, savedAt: nowIso }
    if (!store.saveGpPick(gpRound, pick)) {
      // Storage can fail (full / private mode) — say so instead of
      // flashing "Saved locally" for a pick that never persisted.
      setSaveError('Couldn’t save on this device — storage may be full or unavailable. Your pick is still on screen; try again.')
      return
    }
    setSaveError(null)
    /* A save writes the current (valid or empty) DNF, so a previously
       invalidated stored DNF is gone for good — clear its note. */
    setDnfInvalidated(null)
    /* The store fires picks-changed on a successful save, so the
       shared pole state (and the Paddock card) updates from the same
       write — no direct setSavedGpPick here. */
    setSavedFlash('gp')
    setUndo(null)
  }

  function saveSprint() {
    if (sprintLocked) {
      setSaveError('Sprint picks are locked for this round — the sprint has started (or passed). Your saved picks are shown above and can’t be changed.')
      return
    }
    const nowIso = new Date().toISOString()
    const pick: SprintPick = { top8, pole: sprintPole, savedAt: nowIso }
    if (!store.saveSprintPick(gpRound, pick)) {
      setSaveError('Couldn’t save on this device — storage may be full or unavailable. Your pick is still on screen; try again.')
      return
    }
    setSaveError(null)
    /* Same as saveGp: the store's picks-changed event updates the
       shared sprint-pole state (and the Paddock card). */
    setSavedFlash('sprint')
    setUndo(null)
  }

  /* Pole-only save for the pole card's SAVE POLE button (audit fix):
     merges the pole into the stored pick — a Top 10 / FL / DNF draft
     on screen is NOT persisted by this button. The sticky save bar
     stays the only full save. */
  function saveGpPole() {
    if (poleLocked) {
      setSaveError('Pole picks are locked — qualifying has started.')
      return
    }
    if (!saveGpPoleOnly()) {
      setSaveError('Couldn’t save on this device — storage may be full or unavailable. Your pick is still on screen; try again.')
      return
    }
    setSaveError(null)
    setSavedFlash('gp-pole')
    setUndo(null)
  }

  function saveSprintPole() {
    if (sprintPoleLocked) {
      setSaveError('Sprint pole picks are locked — sprint qualifying has started.')
      return
    }
    if (!saveSprintPoleOnly()) {
      setSaveError('Couldn’t save on this device — storage may be full or unavailable. Your pick is still on screen; try again.')
      return
    }
    setSaveError(null)
    setSavedFlash('sprint-pole')
    setUndo(null)
  }

  /* Remove with Undo: snapshot the whole list first, so Undo restores
     the exact order even if the user adds another driver meanwhile. */
  function removeFromTop10(id: string) {
    const prev = top10
    const d = driverById(id)
    setTop10(prev.filter((x) => x !== id))
    setUndo({ message: `Removed ${d?.name.split(' ').slice(-1)[0] ?? 'driver'}.`, restore: () => setTop10(prev) })
  }

  function removeFromTop8(id: string) {
    const prev = top8
    const d = driverById(id)
    setTop8(prev.filter((x) => x !== id))
    setUndo({ message: `Removed ${d?.name.split(' ').slice(-1)[0] ?? 'driver'}.`, restore: () => setTop8(prev) })
  }

  /* Website repeatLast: copy the last race's saved Top 10 + pole + FL +
     DNF (sprint: Top 8 + sprint pole). Excluded-team DNF picks are
     dropped, not carried over. The current picks are snapshotted first
     so the snackbar's Undo can put them back. */
  function repeatLastGp() {
    if (!lastGp) return
    const pick = lastGp.pick
    const prev = { top10, pole, fl, dnf }
    setTop10(pick.top10.filter((id) => driverById(id)).slice(0, 10))
    setPole(pick.pole && driverById(pick.pole) ? pick.pole : null)
    setFl(pick.fastestLap && driverById(pick.fastestLap) ? pick.fastestLap : null)
    /* PROD-05: repeat-last drops an excluded-team DNF instead of
       carrying it over — say so, don't just swallow it. */
    if (pick.dnf && DNF_EXCLUDED.includes(pick.dnf)) setDnfInvalidated(pick.dnf)
    setDnf(pick.dnf && driverById(pick.dnf) && !DNF_EXCLUDED.includes(pick.dnf) ? pick.dnf : null)
    setSavedFlash(null)
    setUndo({
      message: `Loaded your picks from R${lastGp.round}.`,
      restore: () => { setTop10(prev.top10); setPole(prev.pole); setFl(prev.fl); setDnf(prev.dnf) },
    })
  }

  function repeatLastSprint() {
    if (!lastSprint) return
    const pick = lastSprint.pick
    const prev = { top8, sprintPole }
    setTop8(pick.top8.filter((id) => driverById(id)).slice(0, 8))
    setSprintPole(pick.pole && driverById(pick.pole) ? pick.pole : null)
    setSavedFlash(null)
    setUndo({
      message: `Loaded your sprint picks from R${lastSprint.round}.`,
      restore: () => { setTop8(prev.top8); setSprintPole(prev.sprintPole) },
    })
  }

  if (!race) {
    return (
      <div className="space-y-4">
        <ScreenTitle>Predict</ScreenTitle>
        <p className="text-[15px] leading-relaxed text-muted">The 2027 season is complete — see you in 2028.</p>
      </div>
    )
  }

  /* The banner's ✓ pill reflects the SAVED pole only (audit fix):
     a live draft must never show a ✓ — with no saved pole yet the
     pill is omitted entirely. UX-14: the pill is number + last name
     + team ("Pole: #4 Norris · McLaren ✓"), not name-only. */
  const savedPoleDriver = poleSaved ? driverById(poleSaved) : undefined
  const poleLastName = savedPoleDriver?.name.split(' ').slice(-1)[0] ?? null
  const poleChip = savedPoleDriver && poleLastName ? `#${savedPoleDriver.number} ${poleLastName} · ${savedPoleDriver.team}` : null
  const savedSprintPoleDriver = sprintPoleSaved ? driverById(sprintPoleSaved) : undefined
  const sprintPoleLastName = savedSprintPoleDriver?.name.split(' ').slice(-1)[0] ?? null
  const sprintPoleChip = savedSprintPoleDriver && sprintPoleLastName ? `#${savedSprintPoleDriver.number} ${sprintPoleLastName} · ${savedSprintPoleDriver.team}` : null

  return (
    <div className="space-y-4 pb-20">
      <ScreenTitle>Predict</ScreenTitle>

      {/* Re-audit P2: the tabs were 44px (min-h-11), below the Android
          48dp ideal; min-h-12 matches the skeleton's h-12. */}
      {race.sprint && (
        <div role="group" aria-label="Prediction sections" className="grid grid-cols-2 gap-1.5">
          {(['race', 'sprint'] as const).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={sprintTab === t}
              onClick={() => setSprintTab(t)}
              className={`press min-h-12 touch-manipulation rounded-md border px-1 font-numbers text-[11px] font-bold uppercase tracking-wider ${sprintTab === t ? 'border-f1red bg-f1red/15 text-f1red-text' : 'border-line text-muted'}`}
            >
              {t === 'race' ? 'Grand Prix' : 'Sprint'}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="eyebrow">Round {race.round}</p>
        <TrackStatus date={race.date} pastLabel="Locked" />
      </div>
      <div>
        {/* A11Y-02: this was a second <h1> — ScreenTitle is already the
            screen's one h1 ("Predict"), so the race name is an h2
            with the same styling. */}
        <h2 className="mt-1 text-3xl">{race.gp}</h2>
        <p className="text-sm text-muted">
          {race.circuit}
          {race.country ? ` · ${race.country}` : ''}
        </p>
      </div>
      {/* Sprint tab: the pole that closes at "qualifying" is the sprint
          pole — it closes at sprint qualifying (defects batch). */}
      <p className="text-[13px] leading-relaxed text-muted">
        {activeTab === 'race'
          ? 'Pole pick closes when qualifying starts · Top 10 & bonus picks close when the race starts.'
          : 'Sprint pole pick closes when sprint qualifying starts · Top 8 picks close when the sprint starts.'}
      </p>

      {tabLocked && (
        <p role="status" className="rounded-md border border-f1red/40 bg-f1red/10 px-3 py-2 text-sm font-semibold text-f1red-text">
          Picks are locked for this round — {activeTab === 'race' ? 'the race has started (or passed)' : 'the sprint has started (or passed)'}. Saved picks are shown below and can’t be changed.
        </p>
      )}

      {activeTab === 'race' ? (
        <>
          {/* PROD-15: no "Action Needed / Start picking" banner once
              picks are locked — the jump button would scroll to
              disabled sections and the headline ("Lock in your grid
              before lights out") is stale. The locked line above
              already says the round is closed. */}
          {!hasSavedGp && !locked && (
            <ActionBanner
              picked={top10.length}
              total={10}
              poleName={poleChip}
              headline="Lock in your grid before lights out"
              sub={`Complete your Top 10 & bonus picks before the race starts to score up to ${maxPointsForWeekend(race.sprint)} pts. Top 10 still needed — −${NO_TOP10_PENALTY} if not submitted.`}
              onJump={() => scrollToSection(poleLocked || pole ? 'grid-section' : 'pole-section')}
            />
          )}

          {/* PROD-01: a disabled fieldset disables every pick control
              inside it (native buttons/selects) — the pole section
              locks at qualifying, the grid + bonuses at race start. */}
          <fieldset disabled={poleLocked} className="m-0 min-w-0 border-0 p-0">
          <section
            id="pole-section"
            className="carbon-panel scroll-mt-24 p-4"
            style={{ borderLeftWidth: 4, borderLeftColor: 'var(--color-f1red)' }}
            aria-label="Pole position pick"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Pole position · +3</p>
                <h2 className="mt-1 text-xl">Who takes pole?</h2>
              </div>
              <span
                className={`shrink-0 rounded-full border px-2.5 py-0.5 font-numbers text-[11px] font-bold uppercase tracking-widest ${!pole ? 'border-line text-muted' : !poleDirty ? 'border-success/60 text-success' : 'border-f1red-text/60 text-f1red-text'}`}
              >
                {!pole ? 'No pick yet' : !poleDirty ? 'Saved ✓' : 'Not saved'}
              </span>
            </div>
            <div className="mt-4">
              <PickSelect label="Pole position (Q3 winner)" value={pole} onChange={setPole} />
            </div>
            <PoleSaveButton
              state={!pole ? 'empty' : poleDirty ? 'dirty' : 'saved'}
              saveLabel="SAVE POLE"
              savedLabel="POLE SAVED ✓"
              onSave={saveGpPole}
            />
            {/* Pole-only save (user request 2026-12-01): this button
                persists the pole alone — the Top 10 / bonus drafts
                stay on screen until the save bar saves them. */}
            {/* PROD-15: the deadline lives in ONE place per tab — the
                line above the sections ("Pole pick closes when
                qualifying starts · Top 10 & bonus picks close when
                the race starts"). This note no longer repeats it;
                it only says what the pole button does, or that the
                pole is locked. */}
            <p className="mt-2 text-xs text-muted">
              {poleLocked
                ? 'Pole picks are locked — qualifying has started.'
                : 'Save it now and finish your top 10 later.'}
            </p>
          </section>
          </fieldset>

          <fieldset disabled={locked} className="m-0 min-w-0 border-0 p-0">
          <section id="grid-section" className="scroll-mt-24" aria-label="Top 10 picks">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-base">Your Top 10 ({top10.length}/10)</h3>
              {lastGp && top10.length < 10 && (
                <button type="button" onClick={repeatLastGp} className="press tap-target btn-quiet shrink-0 px-3">
                  Repeat last picks
                </button>
              )}
            </div>
            {top10.length === 0 && <p className="text-sm text-muted">No drivers yet — pick from the list below.</p>}
            <ol className="divide-y divide-line">
              {top10.map((id, i) => {
                // A stored id that no longer exists in the data must not
                // crash the render (corrupt/hand-edited storage) — skip it.
                const d = driverById(id)
                if (!d) return null
                return (
                  <OrderedPickRow
                    key={id}
                    driver={d}
                    position={i + 1}
                    isLast={i === top10.length - 1}
                    onMove={(dir) => setTop10(move(top10, i, dir))}
                    onRemove={() => removeFromTop10(id)}
                  />
                )
              })}
            </ol>
            <div className="mt-3">
              <AddDriversList remaining={remainingTop10} full={top10.length >= 10} onAdd={(id) => setTop10([...top10, id])} />
            </div>
          </section>

          <section className="carbon-panel p-4" aria-label="Bonus picks">
            <h2 className="text-xl">Bonus picks</h2>
            <div className="mt-4 space-y-4">
              <PickSelect label="Fastest lap (+3)" value={fl} onChange={setFl} />
              <PickSelect label="DNF pick (will not finish) (+1)" value={dnf} onChange={(v) => { setDnf(v); setDnfInvalidated(null) }} exclude={DNF_EXCLUDED} />
              {/* PROD-05: the stored DNF was invalidated (excluded team
                  under the old rules) — name the driver so the empty
                  field is explained, not a silent loss. */}
              {dnfInvalidated && (
                <p className="text-[13px] leading-relaxed text-f1red-text" role="status">
                  Your saved DNF pick ({driverById(dnfInvalidated)?.name ?? 'that driver'}) is no longer eligible — Cadillac and Aston Martin drivers can&apos;t be picked for DNF. Pick again.
                </p>
              )}
              <p className="text-[13px] leading-relaxed text-muted">Cadillac and Aston Martin drivers can&apos;t be picked for DNF.</p>
            </div>
          </section>
          </fieldset>
        </>
      ) : (
        <>
          {!hasSavedSprint && !sprintLocked && (
            <ActionBanner
              picked={top8.length}
              total={8}
              poleName={sprintPoleChip}
              headline="Lock in your sprint grid"
              sub={`Complete your Top 8 & sprint pole before the sprint starts to score up to ${MAX_SPRINT_POINTS} pts.`}
              onJump={() => scrollToSection(sprintPoleLocked || sprintPole ? 'sprint-grid-section' : 'sprint-pole-section')}
            />
          )}

          <fieldset disabled={sprintPoleLocked} className="m-0 min-w-0 border-0 p-0">
          <section
            id="sprint-pole-section"
            className="carbon-panel scroll-mt-24 p-4"
            style={{ borderLeftWidth: 4, borderLeftColor: 'var(--color-f1red)' }}
            aria-label="Sprint pole pick"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Sprint pole · +1</p>
                <h2 className="mt-1 text-xl">Who takes sprint pole?</h2>
              </div>
              <span
                className={`shrink-0 rounded-full border px-2.5 py-0.5 font-numbers text-[11px] font-bold uppercase tracking-widest ${!sprintPole ? 'border-line text-muted' : !sprintPoleDirty ? 'border-success/60 text-success' : 'border-f1red-text/60 text-f1red-text'}`}
              >
                {!sprintPole ? 'No pick yet' : !sprintPoleDirty ? 'Saved ✓' : 'Not saved'}
              </span>
            </div>
            <div className="mt-4">
              <PickSelect label="Sprint pole" value={sprintPole} onChange={setSprintPole} />
            </div>
            <PoleSaveButton
              state={!sprintPole ? 'empty' : sprintPoleDirty ? 'dirty' : 'saved'}
              saveLabel="SAVE SPRINT POLE"
              savedLabel="SPRINT POLE SAVED ✓"
              onSave={saveSprintPole}
            />
            <p className="mt-2 text-xs text-muted">
              {sprintPoleLocked
                ? 'Sprint pole picks are locked — sprint qualifying has started.'
                : 'Save it now and finish your top 8 later.'}
            </p>
          </section>
          </fieldset>

          <fieldset disabled={sprintLocked} className="m-0 min-w-0 border-0 p-0">
          <section id="sprint-grid-section" className="scroll-mt-24" aria-label="Sprint Top 8 picks">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-base">Your Top 8 ({top8.length}/8)</h3>
              {lastSprint && top8.length < 8 && (
                <button type="button" onClick={repeatLastSprint} className="press tap-target btn-quiet shrink-0 px-3">
                  Repeat last picks
                </button>
              )}
            </div>
            {top8.length === 0 && <p className="text-sm text-muted">No drivers yet — pick from the list below.</p>}
            <ol className="divide-y divide-line">
              {top8.map((id, i) => {
                const d = driverById(id)
                if (!d) return null
                return (
                  <OrderedPickRow
                    key={id}
                    driver={d}
                    position={i + 1}
                    isLast={i === top8.length - 1}
                    onMove={(dir) => setTop8(move(top8, i, dir))}
                    onRemove={() => removeFromTop8(id)}
                  />
                )
              })}
            </ol>
            <div className="mt-3">
              <AddDriversList remaining={remainingTop8} full={top8.length >= 8} onAdd={(id) => setTop8([...top8, id])} />
            </div>
            <p className="mt-3 text-[13px] leading-relaxed text-muted">1 pt per exact place, +1 for sprint pole (max {MAX_SPRINT_POINTS}).</p>
          </section>
          </fieldset>
        </>
      )}

      {/* Undo snackbar: fixed above the save bar (12rem clears the bar
          even with a flash line showing), auto-dismisses after ~6s. */}
      {undo && (
        <div
          role="status"
          className="fixed bottom-[calc(12rem+env(safe-area-inset-bottom,0px))] left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 items-center gap-3 rounded-md border border-line bg-surface-elevated px-3 py-2.5 shadow-elevated"
        >
          <span className="min-w-0 flex-1 truncate text-sm text-ink">{undo.message}</span>
          <button type="button" onClick={() => { undo.restore(); setUndo(null) }} className="press shrink-0 text-sm font-bold text-f1red-text">
            Undo
          </button>
          <button type="button" onClick={() => setUndo(null)} aria-label="Dismiss" className="press hit-48 flex h-8 w-8 shrink-0 items-center justify-center text-muted">
            <IconX />
          </button>
        </div>
      )}

      {/* Sticky save bar (website): sits above the bottom nav; the
          screen's extra bottom padding keeps the last content from
          hiding behind it. */}
      <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] z-30 rounded-md border border-line bg-carbon p-3 shadow-elevated">
        <p className="text-center text-[13px] text-muted">
          {activeTab === 'race'
            ? `Top 10 not submitted = −${NO_TOP10_PENALTY} · Picks lock when the race starts`
            : 'Sprint picks lock when the sprint starts · No sprint picks = 0 (no penalty)'}
        </p>
        {/* A11Y-09: the disabled save button's explanation is linked
            to it via aria-describedby, so SR users get the reason. */}
        <button
          type="button"
          onClick={activeTab === 'race' ? saveGp : saveSprint}
          disabled={tabLocked || (activeTab === 'race' ? !canSaveGp : !canSaveSprint)}
          aria-describedby={!tabLocked && ((activeTab === 'race' && !canSaveGp) || (activeTab === 'sprint' && !canSaveSprint)) ? 'save-disabled-reason' : undefined}
          className="press tap-target btn-primary mt-2 h-12 w-full px-4"
        >
          {tabLocked
            ? 'Picks locked'
            : activeTab === 'race'
              ? gpComplete ? 'Lock in picks'
                : canSaveGp ? 'Save picks'
                : 'Pick a pole to save'
              : sprintComplete ? 'Save Sprint Top 8'
                : canSaveSprint ? 'Save picks'
                : 'Pick a sprint pole to save'}
        </button>
        {/* Explain the disabled button inline: any pick can be saved,
            but only a submitted Top 10 avoids the −15. */}
        {!tabLocked && ((activeTab === 'race' && !canSaveGp) || (activeTab === 'sprint' && !canSaveSprint)) && (
          <p id="save-disabled-reason" className="mt-2 text-center text-xs text-muted">
            {activeTab === 'race'
              ? `Pick a pole, a bonus, or add drivers — any pick can be saved now. Only a submitted Top 10 avoids the −${NO_TOP10_PENALTY}.`
              : 'Pick a sprint pole, or add drivers — any pick can be saved now.'}
          </p>
        )}
        {/* PROD-06: a pole-only save says so plainly — "Pole saved —
            Top 10 still needed" — so nobody mistakes it for a full
            save. A full save keeps the demo-save line. */}
        {((activeTab === 'race' && (savedFlash === 'gp' || savedFlash === 'gp-pole')) ||
          (activeTab === 'sprint' && (savedFlash === 'sprint' || savedFlash === 'sprint-pole'))) && (
          <p className="mt-2 flex items-center gap-2 text-sm text-success" role="status">
            <IconCheck />{' '}
            {savedFlash === 'gp-pole'
              ? 'Pole saved — Top 10 still needed.'
              : savedFlash === 'sprint-pole'
                ? 'Sprint pole saved — Top 8 still needed.'
                : 'Saved locally — this is a demo save, not a server submission.'}
          </p>
        )}
        {saveError && (
          <p className="mt-2 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
            {saveError}
          </p>
        )}
      </div>
    </div>
  )
}
