// Predict — the website's method, as-is (predict.tsx): pole section →
// Top 10 grid → bonus picks → sticky save bar, with repeat-last-picks.
// On sprint weekends a Grand Prix / Sprint tab switcher (website: two
// mono buttons, active = red) swaps the same flow to the sprint picks.
// One save per tab (the GP save writes the whole GP pick: Top 10 +
// pole + fastest lap + DNF, merged with the stored pick). Partial
// saves are allowed (user request 2026-12-01): any pick can be saved
// on its own (pole-only, bonus-only, partial Top 10); each saved pick
// earns its own points if correct, but only a submitted Top 10 avoids
// the −15. The user can complete and re-save before lock. M-08
// (2026-12-07): the save is a draft on this device — the CTA says
// so, and the −15 line lives in Rules, not on the save bar.
// PDF redesign batch (2026-12-07): one message per zone — a one-line
// explainer under the title, a lock grid (day-level locks, exact time
// TBD), section headers with +points badges, and a one-message save
// bar. The old "Action Needed" banner + "Start picking" jump are
// gone: the save-bar count, the lock grid and the pole section's
// Saved pill carry everything the banner said, once each. Session
// times do not exist in the 2027 data — lock rules are stated as
// rules ("when qualifying starts"), never invented times.

import { ScreenTitle } from '../components/ScreenTitle'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DRIVERS_2027, driverById, type Race2027 } from '../data/season2027'
import { PICKS_CHANGED_EVENT, store, type GpPick, type SprintPick } from '../lib/store'
import { MAX_SPRINT_POINTS } from '../lib/scoring'
import { isLocked, isPoleLocked, isSprintLocked, isSprintPoleLocked, lockCells } from '../lib/lock'
import { DNF_EXCLUDED, weekendChecklist, type PredictMode } from '../lib/predict'
import { smoothScrollBehavior } from '../lib/motion'
import { scrollFadeClass, useScrollFade } from '../lib/scrollFade'
import { usePolePick } from '../lib/usePolePick'
import { move } from '../lib/utils'
import { AddDriversList, OrderedPickRow, PickSelect } from '../components/DriverRow'
import { PoleSaveButton } from '../components/PoleSaveButton'
import { TrackStatus } from '../components/TrackStatus'
import { AlertBox } from '../components/AlertBox'
import { IconCheck } from '../components/icons'
import { IconX } from '../components/icons'

export type PredictTarget = {
  tab: 'race' | 'sprint'
  section: 'pole-section' | 'grid-section' | 'bonus-section' | 'sprint-pole-section' | 'sprint-grid-section'
}

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: smoothScrollBehavior(), block: 'start' })
}

export function PredictScreen({ race, target, onTargetHandled, onRules }: {
  race: Race2027 | null
  target: PredictTarget | null
  onTargetHandled: () => void
  onRules: () => void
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
     "Your weekend" checklist row reads the same state — saving from
     Predict updates it too. */
  const {
    pole, setPole, sprintPole, setSprintPole,
    poleDirty, sprintPoleDirty,
    saveGpPoleOnly, saveSprintPoleOnly,
  } = usePolePick(gpRound, { gp: initialScan.gp, sp: initialScan.sp })
  /* PROD-06: a pole-only save flashes its own text — it must never
     read as a full save. 'gp-pole'/'sprint-pole' = pole saved, Top 10
     still needed; 'gp'/'sprint' = the whole pick saved. */
  const [savedFlash, setSavedFlash] = useState<'gp' | 'gp-pole' | 'sprint' | 'sprint-pole' | null>(null)
  /* Weekend checklist (Arena take): SAVED picks only — re-read on
     picks-changed so a save below updates it in place. */
  const [picksTick, setPicksTick] = useState(0)
  useEffect(() => {
    const onChange = () => setPicksTick((t) => t + 1)
    window.addEventListener(PICKS_CHANGED_EVENT, onChange)
    return () => window.removeEventListener(PICKS_CHANGED_EVENT, onChange)
  }, [])
  const savedChecklist = useMemo(
    () => weekendChecklist(store.gpPick(gpRound), store.sprintPick(gpRound)),
    [gpRound, picksTick],
  )
  const checklistTimerRef = useRef<number | null>(null)
  useEffect(() => () => {
    if (checklistTimerRef.current !== null) window.clearTimeout(checklistTimerRef.current)
  }, [])
  const goChecklistSection = useCallback((mode: PredictMode) => {
    const sprintMode = mode === 'sprint' || mode === 'sprintPole'
    setSprintTab(sprintMode ? 'sprint' : 'race')
    const section = mode === 'pole' ? 'pole-section'
      : mode === 'bonus' ? 'bonus-section'
      : mode === 'sprintPole' ? 'sprint-pole-section'
      : mode === 'sprint' ? 'sprint-grid-section'
      : 'grid-section'
    if (checklistTimerRef.current !== null) window.clearTimeout(checklistTimerRef.current)
    checklistTimerRef.current = window.setTimeout(() => {
      checklistTimerRef.current = null
      scrollToSection(section)
    }, 60)
  }, [])
  const [saveError, setSaveError] = useState<string | null>(null)
  /* Gemini fix 2: sticky context strip once hero scrolls out. */
  const heroRef = useRef<HTMLDivElement>(null)
  const { ref: jumpChipsRef, scrolled: jumpChipsScrolled } = useScrollFade()
  const [heroVisible, setHeroVisible] = useState(true)
  useEffect(() => {
    const el = heroRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(
      ([e]) => {
        if (el.offsetParent === null) return
        if (window.scrollY < 48) {
          setHeroVisible(true)
          return
        }
        setHeroVisible(e.isIntersecting || e.boundingClientRect.top > 0)
      },
      { rootMargin: '-76px 0px 0px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [race?.round])

  /* Undo snackbar (re-audit P2): Remove and Repeat-last used to destroy
     work silently. Both snapshot the picks first and offer Undo for ~6s;
     saving clears it. */
  const [undo, setUndo] = useState<{ message: string; restore: () => void } | null>(null)
  useEffect(() => {
    if (!undo) return
    const t = window.setTimeout(() => setUndo(null), 6000)
    return () => window.clearTimeout(t)
  }, [undo])

  /* P3-22: the three inline handlers (sprint tabs, snackbar Undo /
     Dismiss) are stable callbacks — fresh arrows on every render
     would void a future memo() on the rows below. */
  const handleSprintTab = useCallback((t: 'race' | 'sprint') => () => setSprintTab(t), [])
  const handleUndoRestore = useCallback(() => {
    undo?.restore()
    setUndo(null)
  }, [undo])
  const dismissUndo = useCallback(() => setUndo(null), [])

  /* P3-2: the row added just now enters with a 160 ms fade+slide
     (see .pick-row-enter) — the id clears on the next add, so a
     re-render alone never re-animates a row. */
  const [justAddedId, setJustAddedId] = useState<string | null>(null)
  const addToTop10 = useCallback((id: string) => {
    setTop10((prev) => [...prev, id])
    setJustAddedId(id)
  }, [])
  const addToTop8 = useCallback((id: string) => {
    setTop8((prev) => [...prev, id])
    setJustAddedId(id)
  }, [])

  const remainingTop10 = useMemo(() => DRIVERS_2027.filter((d) => !top10.includes(d.id)), [top10])
  const remainingTop8 = useMemo(() => DRIVERS_2027.filter((d) => !top8.includes(d.id)), [top8])
  const lockTimelineCells = useMemo(() => (race ? lockCells(race, activeTab) : []), [race, activeTab])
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


  /* Pole-only / partial saves (user request 2026-12-01, corrected
     same day): ANY pick can be saved — pole-only, bonus-only, a
     partial Top 10, any combination. Each saved pick earns its own
     points if correct (pole +3, FL +3, DNF +1; unfilled Top 10 slots
     score 0). But a partial save does NOT avoid the −15: the penalty
     is tied ONLY to the Top 10 and applies whenever the Top 10 is not
     submitted by lock. Only a submitted Top 10 avoids it. Note: no
     scoring engine exists in the app (scoring.ts is display rows
     only) — "submitted" is defined by a saved pick existing in
     storage, and the −15 rule lives in the Rules screen (M-08: it
     used to be repeated on this screen's save bar too). */
  const canSaveGp = pole !== null || fl !== null || dnf !== null || top10.length > 0
  const canSaveSprint = sprintPole !== null || top8.length > 0

  /* Shared save tail (all four save paths): storage failure shows
     the same line instead of flashing "Saved" for a pick that never
     persisted; success clears the error, flashes, drops Undo. The
     store's picks-changed event updates shared state from the same
     write — no direct setSaved*Pick here. Returns success. */
  function finishSave(ok: boolean, flash: 'gp' | 'gp-pole' | 'sprint' | 'sprint-pole'): boolean {
    if (!ok) {
      setSaveError('Couldn’t save on this device — storage may be full or unavailable. Your pick is still on screen; try again.')
      return false
    }
    setSaveError(null)
    setSavedFlash(flash)
    setUndo(null)
    return true
  }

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
    /* A save writes the current (valid or empty) DNF, so a previously
       invalidated stored DNF is gone for good — clear its note. */
    if (finishSave(store.saveGpPick(gpRound, pick), 'gp')) setDnfInvalidated(null)
  }

  function saveSprint() {
    if (sprintLocked) {
      setSaveError('Sprint picks are locked for this round — the sprint has started (or passed). Your saved picks are shown above and can’t be changed.')
      return
    }
    const nowIso = new Date().toISOString()
    const pick: SprintPick = { top8, pole: sprintPole, savedAt: nowIso }
    finishSave(store.saveSprintPick(gpRound, pick), 'sprint')
  }

  /* Pole-only save for the pole section's SAVE POLE button (audit fix):
     merges the pole into the stored pick — a Top 10 / FL / DNF draft
     on screen is NOT persisted by this button. The sticky save bar
     stays the only full save. */
  function saveGpPole() {
    if (poleLocked) {
      setSaveError('Pole picks are locked — qualifying has started.')
      return
    }
    finishSave(saveGpPoleOnly(), 'gp-pole')
  }

  function saveSprintPole() {
    if (sprintPoleLocked) {
      setSaveError('Sprint pole picks are locked — sprint qualifying has started.')
      return
    }
    finishSave(saveSprintPoleOnly(), 'sprint-pole')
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
      <div className="space-y-3">
        <ScreenTitle>Predict</ScreenTitle>
        <p className="text-sm2 leading-relaxed text-muted">The 2027 season is complete — see you in 2028.</p>
      </div>
    )
  }

  return (
    <div className="space-y-3 pb-40">
      {!heroVisible && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: smoothScrollBehavior() })}
          aria-label={`Back to top — Round ${race.round}, ${race.gp}, ${activeTab === 'race' ? 'Grand Prix' : 'Sprint'}`}
          className="press fixed left-1/2 top-[calc(62px+env(safe-area-inset-top,0px))] z-20 flex min-h-11 w-full max-w-xl -translate-x-1/2 items-center justify-center gap-2 border-b border-line bg-carbon/95 px-4 text-sm font-bold text-ink backdrop-blur-sm"
        >
          <span className="text-f1red-text">R{race.round}</span>
          <span className="truncate">{race.gp}</span>
          <span aria-hidden="true" className="text-muted">·</span>
          <span>{activeTab === 'race' ? 'Grand Prix' : 'Sprint'}</span>
        </button>
      )}
      {/* sr-only h1: visible title removed as redundant (main a11y). */}
      <h1 className="sr-only">Predict</h1>
      {/* PDF takeaway #5: one line — the whole job, no banner needed. */}

      {/* Re-audit P2: the tabs were 44px (min-h-11), below the Android
          48dp ideal; min-h-12 matches the skeleton's h-12. */}
      {race.sprint && (
        <div role="group" aria-label="Prediction sections" className="grid grid-cols-2 gap-1.5">
          {(['race', 'sprint'] as const).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={sprintTab === t}
              onClick={handleSprintTab(t)}
              className={`press min-h-12 touch-manipulation rounded-md border px-1 font-numbers text-2xs font-bold uppercase tracking-wider ${sprintTab === t ? 'border-f1red bg-surface-elevated text-ink' : 'border-line text-muted'}`}
            >
              {t === 'race' ? 'Grand Prix' : 'Sprint'}
            </button>
          ))}
        </div>
      )}

      <div ref={heroRef}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="eyebrow">Round {race.round}</p>
        <TrackStatus date={race.date} pastLabel="Locked" />
      </div>
      <div>
        {/* A11Y-02: this was a second <h1> — ScreenTitle is already the
            screen's one h1 ("Predict"), so the race name is an h2
            with the same styling. */}
        <h2 className="mt-1 text-2xl">{race.gp}</h2>
        <p className="text-sm text-muted">
          {race.circuit}
          {race.country ? ` · ${race.country}` : ''}
        </p>
      </div>
      </div>
      {/* PDF takeaway #2: lock grid. Day-level locks from the
          confirmed race/weekend dates + the interim rule (lib/lock.ts)
          — the exact session time is TBD, and the cells say so. The
          one-liner below states the rule in plain language (second
          PDF). This replaces the old lock line; the same words are
          not repeated anywhere else on the screen. */}
      <div className="carbon-panel grid grid-cols-3 divide-x divide-line px-1 py-2.5 sm:py-3" role="group" aria-label="Lock timeline">
        {lockTimelineCells.map((c) => (
          <div key={c.label} className="min-w-0 px-1.5 text-center">
            <p className="micro-label break-words leading-tight">{c.label}</p>
            <p className="mt-1 break-words text-xs2 font-bold leading-tight text-ink sm:text-sm2">{c.value}</p>
            <p className="mt-0.5 break-words text-2xs leading-tight text-muted">{c.sub}</p>
          </div>
        ))}
      </div>

      <div ref={jumpChipsRef} className={`${scrollFadeClass(jumpChipsScrolled)} flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`} role="group" aria-label="Jump to section">
        {([
          { label: 'Pole', done: savedChecklist.poleCode !== null, mode: 'pole' as PredictMode },
          { label: 'Top 10', done: savedChecklist.top10Count === 10, mode: 'race' as PredictMode },
          { label: 'FL', done: savedChecklist.flCode !== null, mode: 'bonus' as PredictMode },
          { label: 'DNF', done: savedChecklist.dnfCode !== null, mode: 'bonus' as PredictMode },
          ...(race.sprint
            ? [
                { label: 'Sprint Pole', done: savedChecklist.sprintPoleCode !== null, mode: 'sprintPole' as PredictMode },
                { label: 'Sprint 8', done: savedChecklist.top8Count === 8, mode: 'sprint' as PredictMode },
              ]
            : []),
        ]).map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => goChecklistSection(c.mode)}
            className={`press inline-flex min-h-11 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 font-numbers text-2xs font-bold uppercase tracking-wider ${c.done ? 'border-success/40 bg-success/15 text-success' : 'border-line bg-surface-raised text-muted'}`}
          >
            {c.done && <span className="scale-75" aria-hidden="true"><IconCheck /></span>}
            {c.label}
          </button>
        ))}
        <button type="button" onClick={onRules} className="press ml-auto inline-flex min-h-11 shrink-0 items-center whitespace-nowrap px-2 font-numbers text-2xs font-bold uppercase tracking-wider text-f1red-text">
          Rules →
        </button>
      </div>

      {tabLocked && (
        <p role="status" className="rounded-md border border-line bg-surface px-3 py-2 text-sm font-semibold text-ink">
          Picks are locked for this round — {activeTab === 'race' ? 'the race has started (or passed)' : 'the sprint has started (or passed)'}. Saved picks are shown below and can’t be changed.
        </p>
      )}

      {activeTab === 'race' ? (
        <>
          {/* PROD-01: a disabled fieldset disables every pick control
              inside it (native buttons/selects) — the pole section
              locks at qualifying, the grid + bonuses at race start. */}
          <fieldset disabled={poleLocked} className="m-0 min-w-0 border-0 p-0">
          <section
            id="pole-section"
className="scroll-mt-24 border-t border-line pt-4"
            aria-label="Pole position pick"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-xl">Who takes pole?</h3>
              <span className="pts-badge">+3 PTS</span>
            </div>
            <div className="mt-4">
              <PickSelect label="Q3 winner" value={pole} onChange={setPole} />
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
                lock grid above ("Pole locks at qualifying · Top 10
                and bonuses lock at race start"). This note no longer
                repeats it; it only says what the pole button does,
                or that the pole is locked. */}
            <p className="mt-2 text-xs text-muted">
              {poleLocked
                ? 'Pole picks are locked — qualifying has started.'
                : pole && !poleDirty
                  ? 'Saved — change the selection to update it.'
                  : 'Save it now and finish your top 10 later.'}
            </p>
          </section>
          </fieldset>

          <fieldset disabled={locked} className="m-0 min-w-0 border-0 p-0">
          <section id="grid-section" className="scroll-mt-24" aria-label="Top 10 picks">
            <div className="mb-1 flex items-center justify-between gap-2 border-t border-line pt-4">
              <h3 className="text-base">Your Top 10 ({top10.length}/10)</h3><span className="pts-badge">+3 PTS EXACT</span>
              {lastGp && top10.length < 10 && (
                <button type="button" onClick={repeatLastGp} className="press tap-target btn-quiet shrink-0 px-3">
                  Repeat last picks
                </button>
              )}
            </div>
            <div className="mb-3 h-1 overflow-hidden rounded-full bg-surface-raised" role="progressbar" aria-valuenow={top10.length} aria-valuemin={0} aria-valuemax={10} aria-label="Top 10 progress"><div className={`h-full rounded-full transition-[width] ${top10.length === 10 ? 'bg-success' : 'bg-f1red'}`} style={{ width: `${top10.length * 10}%` }} /></div>
            {top10.length === 0 && <p className="text-sm text-muted">No drivers yet. Build your grid from the 2027 entry list below.</p>}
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
                    isNew={justAddedId === id}
                    onMove={(dir) => setTop10(move(top10, i, dir))}
                    onRemove={() => removeFromTop10(id)}
                  />
                )
              })}
            </ol>
            <h3 className="micro-label mt-5">Available drivers</h3>
            {top10.length >= 10 && (
              <p className="mt-1 text-xs2 text-muted">Top 10 full — remove a driver above to swap.</p>
            )}
            <div className="mt-1">
              <AddDriversList remaining={remainingTop10} full={top10.length >= 10} onAdd={addToTop10} />
            </div>
          </section>

          {/* PDF takeaway #3: each bonus is its own headed block with
              its points badge — the points used to live only in the
              picker labels, one level down from where the eye lands. */}
          <section id="bonus-section" className="scroll-mt-24 space-y-4 border-t border-line pt-4" aria-label="Bonus picks">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xl">Fastest lap</h3>
                <span className="pts-badge">+3 PTS</span>
              </div>
              <div className="mt-3">
                <PickSelect label="Fastest lap driver" value={fl} onChange={setFl} />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xl">DNF call</h3>
                <span className="pts-badge">+1 PT</span>
              </div>
              <div className="mt-3">
                <PickSelect label="DNF pick (will not finish)" value={dnf} onChange={(v) => { setDnf(v); setDnfInvalidated(null) }} exclude={DNF_EXCLUDED} />
              </div>
              {/* PROD-05: the stored DNF was invalidated (excluded team
                  under the old rules) — name the driver so the empty
                  field is explained, not a silent loss. */}
              {dnfInvalidated && (
                <p className="mt-3 text-xs2 leading-relaxed text-f1red-text" role="status">
                  Your saved DNF pick ({driverById(dnfInvalidated)?.name ?? 'that driver'}) is no longer eligible — Cadillac and Aston Martin drivers can&apos;t be picked for DNF. Pick again.
                </p>
              )}
              <p className="mt-3 text-xs2 leading-relaxed text-muted">Cadillac and Aston Martin drivers can&apos;t be picked for DNF.</p>
            </div>
          </section>
          </fieldset>
        </>
      ) : (
        <>
          <fieldset disabled={sprintPoleLocked} className="m-0 min-w-0 border-0 p-0">
          <section
            id="sprint-pole-section"
className="scroll-mt-24 border-t border-line pt-4"
            aria-label="Sprint pole pick"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-xl">Who takes sprint pole?</h3>
              <span className="pts-badge">+1 PT</span>
            </div>
            <div className="mt-4">
              <PickSelect label="Sprint qualifying winner" value={sprintPole} onChange={setSprintPole} />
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
                : sprintPole && !sprintPoleDirty
                  ? 'Saved — change the selection to update it.'
                  : 'Save it now and finish your top 8 later.'}
            </p>
          </section>
          </fieldset>

          <fieldset disabled={sprintLocked} className="m-0 min-w-0 border-0 p-0">
          <section id="sprint-grid-section" className="scroll-mt-24" aria-label="Sprint Top 8 picks">
            <div className="mb-1 flex items-center justify-between gap-2 border-t border-line pt-4">
              <h3 className="text-base">Your Top 8 ({top8.length}/8)</h3><span className="pts-badge">+1 PT EXACT</span>
              {lastSprint && top8.length < 8 && (
                <button type="button" onClick={repeatLastSprint} className="press tap-target btn-quiet shrink-0 px-3">
                  Repeat last picks
                </button>
              )}
            </div>
            <div className="mb-3 h-1 overflow-hidden rounded-full bg-surface-raised" role="progressbar" aria-valuenow={top8.length} aria-valuemin={0} aria-valuemax={8} aria-label="Top 8 progress"><div className={`h-full rounded-full transition-[width] ${top8.length === 8 ? 'bg-success' : 'bg-f1red'}`} style={{ width: `${top8.length * 12.5}%` }} /></div>
            {top8.length === 0 && <p className="text-sm text-muted">No drivers yet. Build your sprint grid from the 2027 entry list below.</p>}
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
                    isNew={justAddedId === id}
                    onMove={(dir) => setTop8(move(top8, i, dir))}
                    onRemove={() => removeFromTop8(id)}
                  />
                )
              })}
            </ol>
            <h3 className="micro-label mt-5">Available drivers</h3>
            {top8.length >= 8 && (
              <p className="mt-1 text-xs2 text-muted">Top 8 full — remove a driver above to swap.</p>
            )}
            <div className="mt-1">
              <AddDriversList remaining={remainingTop8} full={top8.length >= 8} onAdd={addToTop8} />
            </div>
            <p className="mt-3 text-xs2 leading-relaxed text-muted">1 pt per exact place, +1 for sprint pole (max {MAX_SPRINT_POINTS}).</p>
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
          <button type="button" onClick={handleUndoRestore} className="press min-h-12 shrink-0 px-3 text-sm font-bold text-f1red-text">
            Undo
          </button>
          <button type="button" onClick={dismissUndo} aria-label="Dismiss" className="press hit-48 flex h-12 w-12 shrink-0 items-center justify-center text-muted">
            <IconX />
          </button>
        </div>
      )}

      {/* Centered save pill (user correction 2026-12-19, Concept 01):
          one red pill centered exactly like the reference — SAVE DRAFT
          bold, subline ONLY the count (7/10, sprint 7/8). Save flash
          temporarily replaces the count, then it returns. Floating
          above the circular tab bar; page bottom padding keeps the
          driver list clear. */}
      <div aria-hidden="true" className="floating-backdrop" />
      <div className="sticky bottom-[calc(5.75rem+env(safe-area-inset-bottom,0px))] z-30 flex flex-col items-center">
        {(() => {
          const isFullSaved =
            (activeTab === 'race' && savedFlash === 'gp') ||
            (activeTab === 'sprint' && savedFlash === 'sprint')
          const isPoleOnlyFlash =
            (activeTab === 'race' && savedFlash === 'gp-pole') ||
            (activeTab === 'sprint' && savedFlash === 'sprint-pole')
          const countLabel = activeTab === 'race' ? `${top10.length}/10` : `${top8.length}/8`
          const subLabel = isPoleOnlyFlash
            ? `Pole saved · ${countLabel}`
            : countLabel
          return (
            <button
              type="button"
              onClick={activeTab === 'race' ? saveGp : saveSprint}
              disabled={tabLocked || (activeTab === 'race' ? !canSaveGp : !canSaveSprint)}
              aria-label={
                tabLocked
                  ? 'Picks locked'
                  : ((activeTab === 'race' && !canSaveGp) || (activeTab === 'sprint' && !canSaveSprint))
                    ? 'Save draft — make a pick first'
                    : isFullSaved
                      ? `Draft saved on this device (${countLabel})`
                      : isPoleOnlyFlash
                        ? `Pole saved. Save full draft on this device (${countLabel})`
                        : `Save draft on this device (${countLabel})`
              }
              className={`press tap-target flex h-[48px] min-w-[200px] flex-col items-center justify-center rounded-full px-8 leading-tight transition-colors ${
                isFullSaved && !tabLocked
                  ? 'border border-success/50 bg-saved-surface text-success shadow-none'
                  : 'btn-primary !rounded-full shadow-[0_4px_12px_rgba(227,0,3,0.22)] disabled:shadow-none'
              }`}
            >
              <span className="text-sm font-extrabold uppercase tracking-[0.06em]" role={isFullSaved ? 'status' : undefined}>
                {tabLocked ? 'Picks locked' : isFullSaved ? 'Saved \u2713' : 'Save draft'}
              </span>
              {!isFullSaved && (
                <span className="text-2xs font-semibold normal-case tracking-normal opacity-90" role="status">
                  {subLabel}
                </span>
              )}
            </button>
          )
        })()}
        {saveError && (
          <div className="mt-2 w-full"><AlertBox role="alert">{saveError}</AlertBox></div>
        )}
      </div>
    </div>
  )
}
