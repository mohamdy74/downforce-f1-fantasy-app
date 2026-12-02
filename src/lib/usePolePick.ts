// Shared pole-pick state for Predict's pole sections and the Paddock
// pole card (audit §1/§3): one state, backed by the store
// (localStorage) — the Paddock card is a second trigger, NOT a second
// source of truth. Saving from either screen updates both via the
// picks-changed event the store fires after every successful save.

import { useEffect, useState } from 'react'
import { PICKS_CHANGED_EVENT, store, type GpPick, type SprintPick } from './store'
import { DNF_EXCLUDED } from './predict'

export function usePolePick(round: number) {
  const [pole, setPole] = useState<string | null>(() => store.gpPick(round)?.pole ?? null)
  const [sprintPole, setSprintPole] = useState<string | null>(() => store.sprintPick(round)?.pole ?? null)
  const [savedGpPick, setSavedGpPick] = useState<GpPick | null>(() => store.gpPick(round))
  const [savedSprintPick, setSavedSprintPick] = useState<SprintPick | null>(() => store.sprintPick(round))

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
     to the old round, so re-read from the store. */
  useEffect(() => {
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
