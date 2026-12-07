// Shared pole-pick state for Predict's pole sections and the Paddock
// "Your weekend" checklist row (audit §1/§3): one state, backed by
// the store (localStorage) — the checklist row reads the same state,
// it is NOT a second source of truth. Saving from either screen
// updates both via the picks-changed event the store fires after
// every successful save.

import { useEffect, useRef, useState } from 'react'
import { PICKS_CHANGED_EVENT, store, type GpPick, type ScanPicks, type SprintPick } from './store'
import { DNF_EXCLUDED } from './predict'

/* ARCH-03: the hook takes the current round's pick when the caller
   already read it (PredictScreen's one scanPicks walk) instead of
   re-reading the store 4× in its initializers. Without `initial` it
   still reads the store itself, so standalone callers keep working. */
export function usePolePick(round: number, initial?: Pick<ScanPicks, 'gp' | 'sp'>) {
  const [pole, setPole] = useState<string | null>(() => initial?.gp?.pole ?? store.gpPick(round)?.pole ?? null)
  const [sprintPole, setSprintPole] = useState<string | null>(() => initial?.sp?.pole ?? store.sprintPick(round)?.pole ?? null)
  const [savedGpPick, setSavedGpPick] = useState<GpPick | null>(() => initial?.gp ?? store.gpPick(round))
  const [savedSprintPick, setSavedSprintPick] = useState<SprintPick | null>(() => initial?.sp ?? store.sprintPick(round))

  const poleSaved = savedGpPick?.pole ?? null
  const poleDirty = poleSaved !== pole
  const sprintPoleSaved = savedSprintPick?.pole ?? null
  const sprintPoleDirty = sprintPoleSaved !== sprintPole

  /* A save from the other screen: adopt the saved pole only when this
     screen has no unsaved pole change — a dirty draft is the user's
     in-progress work and must not be overwritten. */
  useEffect(() => {
    const onPicksChanged = () => {
      const gp = store.gpPick(round)
      const sp = store.sprintPick(round)
      setSavedGpPick(gp)
      setSavedSprintPick(sp)
      setPole((cur) => (cur === poleSaved ? (gp?.pole ?? null) : cur))
      setSprintPole((cur) => (cur === sprintPoleSaved ? (sp?.pole ?? null) : cur))
    }
    window.addEventListener(PICKS_CHANGED_EVENT, onPicksChanged)
    return () => window.removeEventListener(PICKS_CHANGED_EVENT, onPicksChanged)
  }, [round, poleSaved, sprintPoleSaved])

  /* The round only changes when the season advances — a draft belongs
     to the old round, so re-read from the store. The first run is
     skipped: the initializers above already read this round's pick
     (from `initial` or the store), so re-reading on mount would
     repeat the ARCH-03 parse storm for the same values. */
  const firstRoundEffectRef = useRef(true)
  useEffect(() => {
    if (firstRoundEffectRef.current) {
      firstRoundEffectRef.current = false
      return
    }
    const gp = store.gpPick(round)
    const sp = store.sprintPick(round)
    setSavedGpPick(gp)
    setSavedSprintPick(sp)
    setPole(gp?.pole ?? null)
    setSprintPole(sp?.pole ?? null)
  }, [round])

  /* Pole-only save for the Paddock card: merges the pole into the
     stored pick (Top 10 / FL / DNF untouched). An excluded-team DNF
     stored under the old rules is dropped, not re-persisted. */
  function saveGpPoleOnly(): boolean {
    const stored = store.gpPick(round)
    const pick: GpPick = {
      top10: stored?.top10 ?? [],
      pole,
      fastestLap: stored?.fastestLap ?? null,
      dnf: stored?.dnf && !DNF_EXCLUDED.includes(stored.dnf) ? stored.dnf : null,
      savedAt: new Date().toISOString(),
    }
    return store.saveGpPick(round, pick)
  }

  function saveSprintPoleOnly(): boolean {
    const stored = store.sprintPick(round)
    const pick: SprintPick = {
      top8: stored?.top8 ?? [],
      pole: sprintPole,
      savedAt: new Date().toISOString(),
    }
    return store.saveSprintPick(round, pick)
  }

  return {
    pole,
    setPole,
    sprintPole,
    setSprintPole,
    savedGpPick,
    savedSprintPick,
    poleSaved,
    poleDirty,
    sprintPoleSaved,
    sprintPoleDirty,
    saveGpPoleOnly,
    saveSprintPoleOnly,
  }
}
