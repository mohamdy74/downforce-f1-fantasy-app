// Predict (v10) — focused step-tab architecture:
//   Grand Prix: Pole | Top 10 | Bonuses
//   Sprint:     Sprint Pole | Sprint 8
// Keeps the exact public signature expected by App.tsx (RoundPicker
// sits directly above, so the duplicated big GP title block is gone).
// Top 10 / Sprint 8 use SlotGridEditor: fixed P1-P10/P1-P8 slots,
// auto-advancing BottomSheet picker, Tap-to-Swap, ↑/↓ a11y nudges,
// and Repeat last picks with 6s Undo.

import { ScreenTitle } from '../components/ScreenTitle'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { driverById, type Race2027 } from '../data/season2027'
import { PICKS_CHANGED_EVENT, store, type GpPick, type SprintPick } from '../lib/store'
import { MAX_SPRINT_POINTS } from '../lib/scoring'
import { isLocked, isPoleLocked, isSprintLocked, isSprintPoleLocked, lockCells } from '../lib/lock'
import { DNF_EXCLUDED, weekendChecklist } from '../lib/predict'
import { usePolePick } from '../lib/usePolePick'
import { cancelSessionReminder } from '../lib/notifications'
import { PickSelect } from '../components/DriverRow'
import { SlotGridEditor } from '../components/SlotGridEditor'
import { TrackStatus } from '../components/TrackStatus'
import { AlertBox } from '../components/AlertBox'
import { IconX } from '../components/icons'
import { fmtCircuit, fmtCountry, t, useLang } from '../lib/i18n'

export type PredictTarget = {
  tab: 'race' | 'sprint'
  section: 'pole-section' | 'grid-section' | 'bonus-section' | 'sprint-pole-section' | 'sprint-grid-section'
}

type GpStep = 'pole' | 'top10' | 'bonuses'
type SprintStep = 'sprintPole' | 'sprint8'

function padSlots(list: string[], count: number): (string | null)[] {
  return Array.from({ length: count }, (_, i) => list[i] ?? null)
}

function compactSlots(slots: (string | null)[]): string[] {
  return slots.filter((id): id is string => id !== null && Boolean(driverById(id)))
}

export function PredictScreen({ race, target, onTargetHandled, onRules }: {
  race: Race2027 | null
  target: PredictTarget | null
  onTargetHandled: () => void
  onRules: () => void
}) {
  const { lang, isAr } = useLang()
  const gpRound = race?.round ?? 1
  const [sprintTab, setSprintTab] = useState<'race' | 'sprint'>('race')
  const [gpStep, setGpStep] = useState<GpStep>('pole')
  const [sprintStep, setSprintStep] = useState<SprintStep>('sprintPole')
  const activeTab = race?.sprint ? sprintTab : 'race'

  const locked = isLocked(race)
  const poleLocked = isPoleLocked(race)
  const sprintLocked = isSprintLocked(race)
  const sprintPoleLocked = isSprintPoleLocked(race)

  const [initialScan] = useState(() => store.scanPicks(gpRound))
  const [top10Slots, setTop10Slots] = useState<(string | null)[]>(() => padSlots(initialScan.gp?.top10 ?? [], 10))
  const [fl, setFl] = useState<string | null>(() => initialScan.gp?.fastestLap ?? null)
  const [dnf, setDnf] = useState<string | null>(() => {
    const v = initialScan.gp?.dnf ?? null
    return v !== null && DNF_EXCLUDED.includes(v) ? null : v
  })
  const [dnfInvalidated, setDnfInvalidated] = useState<string | null>(() => {
    const v = initialScan.gp?.dnf ?? null
    return v !== null && DNF_EXCLUDED.includes(v) ? v : null
  })
  const [top8Slots, setTop8Slots] = useState<(string | null)[]>(() => padSlots(initialScan.sp?.top8 ?? [], 8))

  const {
    pole, setPole, sprintPole, setSprintPole,
    poleDirty, sprintPoleDirty,
    saveGpPoleOnly, saveSprintPoleOnly,
  } = usePolePick(gpRound, { gp: initialScan.gp, sp: initialScan.sp })

  const [savedFlash, setSavedFlash] = useState<'pole' | 'top10' | 'bonuses' | 'sprintPole' | 'sprint8' | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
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

  const [undo, setUndo] = useState<{ message: string; restore: () => void } | null>(null)
  useEffect(() => {
    if (!undo) return
    const t = window.setTimeout(() => setUndo(null), 6000)
    return () => window.clearTimeout(t)
  }, [undo])

  const handleUndoRestore = useCallback(() => {
    undo?.restore()
    setUndo(null)
  }, [undo])
  const dismissUndo = useCallback(() => setUndo(null), [])

  const [lastGp, setLastGp] = useState(() => initialScan.lastGp)
  const [lastSprint, setLastSprint] = useState(() => initialScan.lastSprint)
  const lockTimelineCells = useMemo(() => (race ? lockCells(race, activeTab, lang) : []), [race, activeTab, lang])

  const top10Count = useMemo(() => top10Slots.filter(Boolean).length, [top10Slots])
  const top8Count = useMemo(() => top8Slots.filter(Boolean).length, [top8Slots])
  const bonusesCount = (fl ? 1 : 0) + (dnf ? 1 : 0)

  // Round-rollover sync (keeps drafts safe when the active round changes)
  const prevRoundRef = useRef(gpRound)
  useEffect(() => {
    const prevRound = prevRoundRef.current
    if (prevRound === gpRound) return
    prevRoundRef.current = gpRound
    const storedGp = store.gpPick(prevRound)
    const storedSp = store.sprintPick(prevRound)
    const prevTop10 = compactSlots(top10Slots)
    const prevTop8 = compactSlots(top8Slots)
    const sameList = (a: string[], b: string[]) => a.length === b.length && a.every((v, i) => v === b[i])
    let lost = false
    if (!sameList(prevTop10, storedGp?.top10 ?? []) || fl !== (storedGp?.fastestLap ?? null) || dnf !== (storedGp?.dnf ?? null)) {
      if (!store.saveGpPick(prevRound, { top10: prevTop10, pole: storedGp?.pole ?? null, fastestLap: fl, dnf, savedAt: new Date().toISOString() })) lost = true
    }
    if (!sameList(prevTop8, storedSp?.top8 ?? [])) {
      if (!store.saveSprintPick(prevRound, { top8: prevTop8, pole: storedSp?.pole ?? null, savedAt: new Date().toISOString() })) lost = true
    }
    const nextScan = store.scanPicks(gpRound)
    setTop10Slots(padSlots(nextScan.gp?.top10 ?? [], 10))
    setFl(nextScan.gp?.fastestLap ?? null)
    const nextDnf = nextScan.gp?.dnf ?? null
    setDnf(nextDnf !== null && DNF_EXCLUDED.includes(nextDnf) ? null : nextDnf)
    setDnfInvalidated(nextDnf !== null && DNF_EXCLUDED.includes(nextDnf) ? nextDnf : null)
    setTop8Slots(padSlots(nextScan.sp?.top8 ?? [], 8))
    setLastGp(nextScan.lastGp)
    setLastSprint(nextScan.lastSprint)
    setSavedFlash(null)
    setUndo(null)
    if (lost) {
      setSaveError(`Your unsaved R${prevRound} picks couldn't be saved — that round had locked. Your R${gpRound} picks are shown below.`)
    }
  }, [gpRound])

  // Deep-link targets from Paddock / WeekendChecklist switch directly to the matching step
  useEffect(() => {
    if (!target) return
    setSprintTab(target.tab)
    if (target.tab === 'sprint') {
      setSprintStep(target.section === 'sprint-grid-section' ? 'sprint8' : 'sprintPole')
    } else {
      if (target.section === 'grid-section') setGpStep('top10')
      else if (target.section === 'bonus-section') setGpStep('bonuses')
      else setGpStep('pole')
    }
    onTargetHandled()
  }, [target, onTargetHandled])

  function finishSave(ok: boolean, flash: 'pole' | 'top10' | 'bonuses' | 'sprintPole' | 'sprint8'): boolean {
    if (!ok) {
      setSaveError('Couldn’t save on this device — storage may be full or unavailable. Your pick is still on screen; try again.')
      return false
    }
    setSaveError(null)
    setSavedFlash(flash)
    if (flash === 'pole' || flash === 'sprintPole') {
      void cancelSessionReminder(gpRound, flash)
    } else if (flash === 'top10') {
      void cancelSessionReminder(gpRound, 'gp')
    } else if (flash === 'sprint8') {
      void cancelSessionReminder(gpRound, 'sprint')
    }
    setUndo(null)
    return true
  }

  function saveGpDraft(flash: 'top10' | 'bonuses') {
    if (locked) {
      setSaveError('Picks are locked for this round — the race has started (or passed).')
      return
    }
    if (dnf !== null && DNF_EXCLUDED.includes(dnf)) {
      setSaveError('That DNF pick is no longer eligible — Cadillac and Aston Martin drivers can’t be picked for DNF.')
      return
    }
    const existing = store.gpPick(gpRound)
    const pick: GpPick = {
      top10: compactSlots(top10Slots),
      pole: pole ?? existing?.pole ?? null,
      fastestLap: fl,
      dnf,
      savedAt: new Date().toISOString(),
    }
    if (finishSave(store.saveGpPick(gpRound, pick), flash)) setDnfInvalidated(null)
  }

  function saveSprintDraft() {
    if (sprintLocked) {
      setSaveError('Sprint picks are locked for this round — the sprint has started (or passed).')
      return
    }
    const existing = store.sprintPick(gpRound)
    const pick: SprintPick = {
      top8: compactSlots(top8Slots),
      pole: sprintPole ?? existing?.pole ?? null,
      savedAt: new Date().toISOString(),
    }
    finishSave(store.saveSprintPick(gpRound, pick), 'sprint8')
  }

  function saveGpPole() {
    if (poleLocked) {
      setSaveError('Pole picks are locked — qualifying has started.')
      return
    }
    finishSave(saveGpPoleOnly(), 'pole')
  }

  function saveSprintPole() {
    if (sprintPoleLocked) {
      setSaveError('Sprint pole picks are locked — sprint qualifying has started.')
      return
    }
    finishSave(saveSprintPoleOnly(), 'sprintPole')
  }

  function removeTop10Slot(id: string, index: number) {
    const prev = top10Slots
    const next = [...prev]
    next[index] = null
    setTop10Slots(next)
    setSavedFlash(null)
    const d = driverById(id)
    setUndo({
      message: `Removed ${d?.name.split(' ').slice(-1)[0] ?? 'driver'} from P${index + 1}.`,
      restore: () => setTop10Slots(prev),
    })
  }

  function removeTop8Slot(id: string, index: number) {
    const prev = top8Slots
    const next = [...prev]
    next[index] = null
    setTop8Slots(next)
    setSavedFlash(null)
    const d = driverById(id)
    setUndo({
      message: `Removed ${d?.name.split(' ').slice(-1)[0] ?? 'driver'} from P${index + 1}.`,
      restore: () => setTop8Slots(prev),
    })
  }

  function repeatLastGp() {
    if (!lastGp) return
    const pick = lastGp.pick
    const prev = { top10Slots, pole, fl, dnf }
    setTop10Slots(padSlots(pick.top10.filter((id) => driverById(id)).slice(0, 10), 10))
    setPole(pick.pole && driverById(pick.pole) ? pick.pole : null)
    setFl(pick.fastestLap && driverById(pick.fastestLap) ? pick.fastestLap : null)
    if (pick.dnf && DNF_EXCLUDED.includes(pick.dnf)) setDnfInvalidated(pick.dnf)
    setDnf(pick.dnf && driverById(pick.dnf) && !DNF_EXCLUDED.includes(pick.dnf) ? pick.dnf : null)
    setSavedFlash(null)
    setUndo({
      message: `Loaded your picks from R${lastGp.round}.`,
      restore: () => {
        setTop10Slots(prev.top10Slots)
        setPole(prev.pole)
        setFl(prev.fl)
        setDnf(prev.dnf)
      },
    })
  }

  function repeatLastSprint() {
    if (!lastSprint) return
    const pick = lastSprint.pick
    const prev = { top8Slots, sprintPole }
    setTop8Slots(padSlots(pick.top8.filter((id) => driverById(id)).slice(0, 8), 8))
    setSprintPole(pick.pole && driverById(pick.pole) ? pick.pole : null)
    setSavedFlash(null)
    setUndo({
      message: `Loaded your sprint picks from R${lastSprint.round}.`,
      restore: () => {
        setTop8Slots(prev.top8Slots)
        setSprintPole(prev.sprintPole)
      },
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

  // Active save-bar config — strictly bound to the current step so a Pole save never fakes Top 10!
  const saveBar = (() => {
    if (activeTab === 'race') {
      if (gpStep === 'pole') {
        const isSaved = Boolean(pole) && !poleDirty
        return {
          label: poleLocked ? t('predict.poleLocked', lang) : isSaved ? t('predict.poleSaved', lang) : t('predict.savePole', lang),
          sub: poleLocked ? t('predict.qualiStarted', lang) : isSaved ? t('predict.savedSeparate10', lang) : pole ? (driverById(pole)?.name ?? '') : t('predict.pickDriverFirst', lang),
          saved: isSaved && !poleLocked,
          disabled: poleLocked || !pole || !poleDirty,
          onClick: saveGpPole,
        }
      }
      if (gpStep === 'top10') {
        const isSaved = savedFlash === 'top10'
        return {
          label: locked ? t('predict.picksLocked', lang) : isSaved ? t('predict.top10Saved', lang) : t('predict.saveTop10', lang),
          sub: locked ? t('predict.raceStarted', lang) : `${top10Count}/10 · ${t('predict.savedOnDevice', lang)}`,
          saved: isSaved && !locked,
          disabled: locked || top10Count === 0,
          onClick: () => saveGpDraft('top10'),
        }
      }
      const isSaved = savedFlash === 'bonuses'
      return {
        label: locked ? t('predict.picksLocked', lang) : isSaved ? t('predict.bonusesSaved', lang) : t('predict.saveBonuses', lang),
        sub: locked ? t('predict.raceStarted', lang) : `${bonusesCount}/2 · ${t('predict.savedOnDevice', lang)}`,
        saved: isSaved && !locked,
        disabled: locked || bonusesCount === 0,
        onClick: () => saveGpDraft('bonuses'),
      }
    }
    if (sprintStep === 'sprintPole') {
      const isSaved = Boolean(sprintPole) && !sprintPoleDirty
      return {
        label: sprintPoleLocked ? t('predict.sprintPoleLocked', lang) : isSaved ? t('predict.sprintPoleSaved', lang) : t('predict.saveSprintPole', lang),
        sub: sprintPoleLocked ? t('predict.sqStarted', lang) : isSaved ? t('predict.savedSeparate8', lang) : sprintPole ? (driverById(sprintPole)?.name ?? '') : t('predict.pickDriverFirst', lang),
        saved: isSaved && !sprintPoleLocked,
        disabled: sprintPoleLocked || !sprintPole || !sprintPoleDirty,
        onClick: saveSprintPole,
      }
    }
    const isSaved = savedFlash === 'sprint8'
    return {
      label: sprintLocked ? t('predict.sprintLocked', lang) : isSaved ? t('predict.sprint8Saved', lang) : t('predict.saveSprint8', lang),
      sub: sprintLocked ? t('predict.sprintStarted', lang) : `${top8Count}/8 · ${t('predict.savedOnDevice', lang)}`,
      saved: isSaved && !sprintLocked,
      disabled: sprintLocked || top8Count === 0,
      onClick: saveSprintDraft,
    }
  })()

  return (
    <div className="space-y-3 pb-56">
      <h1 className="sr-only">Predict — Round {race.round} {race.gp}</h1>

      {/* Compact single-line meta bar (no duplicated giant GP title below RoundPicker) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 truncate text-xs2 font-semibold text-muted">
          <span className="font-numbers df-ltr font-bold uppercase tracking-wider text-f1red-text">R{race.round}</span>
          {' · '}
          {fmtCircuit(race, lang)}
          {race.country ? `، ${fmtCountry(race, lang)}` : ''}
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <TrackStatus race={race} pastLabel={t('common.locked', lang)} />
          <button
            type="button"
            onClick={onRules}
            className="press inline-flex min-h-11 items-center px-1 font-numbers text-2xs font-bold uppercase tracking-wider text-f1red-text"
          >
            {t('common.rules', lang)} {isAr ? '←' : '→'}
          </button>
        </div>
      </div>

      {/* Single-line aligned 3-column Lock Timeline */}
      <div className="carbon-panel grid grid-cols-3 divide-x divide-line rtl:divide-x-reverse px-1 py-2.5" role="group" aria-label="Lock timeline">
        {lockTimelineCells.map((c) => (
          <div key={c.label} className="min-w-0 px-1.5 text-center">
            <p className="micro-label truncate leading-tight">{c.label}</p>
            <p className="mt-1 truncate text-xs2 font-bold leading-tight text-ink sm:text-sm2">{c.value}</p>
            <p className="mt-0.5 truncate text-2xs leading-tight text-muted">{c.sub}</p>
          </div>
        ))}
      </div>

      {/* Sprint weekend format switcher */}
      {race.sprint && (
        <div role="group" aria-label="Weekend format" className="grid grid-cols-2 gap-1.5">
          {(['race', 'sprint'] as const).map((tabKey) => (
            <button
              key={tabKey}
              type="button"
              aria-pressed={activeTab === tabKey}
              onClick={() => setSprintTab(tabKey)}
              className={`press min-h-11 touch-manipulation rounded-md border px-2 font-numbers text-2xs font-bold uppercase tracking-wider ${
                activeTab === tabKey ? 'border-f1red bg-surface-elevated text-ink' : 'border-line text-muted'
              }`}
            >
              {tabKey === 'race' ? t('predict.grandPrix', lang) : t('predict.sprint', lang)}
            </button>
          ))}
        </div>
      )}

      {/* Focused Step Tabs */}
      {activeTab === 'race' ? (
        <div role="tablist" aria-label="Grand Prix prediction steps" className="grid grid-cols-3 gap-1 rounded-md border border-line bg-surface-raised p-1">
          {([
            { id: 'pole' as const, label: t('predict.pole', lang), sub: savedChecklist.poleCode ? `${t('predict.saved', lang)} ✓` : pole ? t('predict.unsaved', lang) : t('predict.pick', lang), done: Boolean(savedChecklist.poleCode) },
            { id: 'top10' as const, label: t('predict.top10', lang), sub: savedChecklist.top10Count === 10 ? '10/10 ✓' : `${top10Count}/10`, done: savedChecklist.top10Count === 10 },
            { id: 'bonuses' as const, label: t('predict.bonuses', lang), sub: (savedChecklist.flCode && savedChecklist.dnfCode) ? '2/2 ✓' : `${bonusesCount}/2`, done: Boolean(savedChecklist.flCode && savedChecklist.dnfCode) },
          ]).map((tab) => {
            const active = gpStep === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setGpStep(tab.id)}
                className={`press flex min-h-12 flex-col items-center justify-center rounded-sm px-1 text-center transition-colors ${
                  active ? 'bg-surface-elevated text-ink shadow-sm' : 'text-muted'
                }`}
              >
                <span className="font-numbers text-xs2 font-bold uppercase tracking-wider">{tab.label}</span>
                <span className={`text-2xs font-semibold ${tab.done ? 'text-success' : 'opacity-80'}`}>{tab.sub}</span>
              </button>
            )
          })}
        </div>
      ) : (
        <div role="tablist" aria-label="Sprint prediction steps" className="grid grid-cols-2 gap-1 rounded-md border border-line bg-surface-raised p-1">
          {([
            { id: 'sprintPole' as const, label: t('predict.sprintPole', lang), sub: savedChecklist.sprintPoleCode ? `${t('predict.saved', lang)} ✓` : sprintPole ? t('predict.unsaved', lang) : t('predict.pick', lang), done: Boolean(savedChecklist.sprintPoleCode) },
            { id: 'sprint8' as const, label: t('predict.sprint8', lang), sub: savedChecklist.top8Count === 8 ? '8/8 ✓' : `${top8Count}/8`, done: savedChecklist.top8Count === 8 },
          ]).map((tab) => {
            const active = sprintStep === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSprintStep(tab.id)}
                className={`press flex min-h-12 flex-col items-center justify-center rounded-sm px-1 text-center transition-colors ${
                  active ? 'bg-surface-elevated text-ink shadow-sm' : 'text-muted'
                }`}
              >
                <span className="font-numbers text-xs2 font-bold uppercase tracking-wider">{tab.label}</span>
                <span className={`text-2xs font-semibold ${tab.done ? 'text-success' : 'opacity-80'}`}>{tab.sub}</span>
              </button>
            )
          })}
        </div>
      )}

      {/* Active step content */}
      {activeTab === 'race' && gpStep === 'pole' && (
        <fieldset disabled={poleLocked} className="m-0 min-w-0 border-0 p-0">
          <section className="carbon-panel p-4" aria-label="Pole position pick">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-xl">{t('predict.whoTakesPole', lang)}</h2>
              <span className="pts-badge" dir="ltr">+3 PTS</span>
            </div>
            <div className="mt-4">
              <PickSelect label={t('predict.q3Winner', lang)} value={pole} onChange={(v) => { setPole(v); setSavedFlash(null) }} />
            </div>
            <p className="mt-3 text-xs2 leading-relaxed text-muted">
              {poleLocked
                ? t('predict.poleLockedHint', lang)
                : t('predict.poleHint', lang)}
            </p>
          </section>
        </fieldset>
      )}

      {activeTab === 'race' && gpStep === 'top10' && (
        <fieldset disabled={locked} className="m-0 min-w-0 border-0 p-0">
          <section className="space-y-3" aria-label="Top 10 picks">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-lg">{t('predict.yourTop10', lang)} (<span className="df-ltr">{top10Count}/10</span>)</h2>
                <p className="text-2xs text-muted">{t('predict.top10Hint', lang)}</p>
              </div>
              {lastGp && (
                <button type="button" onClick={repeatLastGp} className="press tap-target btn-quiet shrink-0 px-3">
                  {t('predict.repeat', lang)} R{lastGp.round}
                </button>
              )}
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-surface-raised" role="progressbar" aria-valuenow={top10Count} aria-valuemin={0} aria-valuemax={10} aria-label="Top 10 progress">
              <div className={`h-full rounded-full transition-[width] ${top10Count === 10 ? 'bg-success' : 'bg-f1red'}`} style={{ width: `${top10Count * 10}%` }} />
            </div>
            <SlotGridEditor
              slotCount={10}
              values={top10Slots}
              disabled={locked}
              onChange={(next) => { setTop10Slots(next); setSavedFlash(null) }}
              onRemove={removeTop10Slot}
            />
          </section>
        </fieldset>
      )}

      {activeTab === 'race' && gpStep === 'bonuses' && (
        <fieldset disabled={locked} className="m-0 min-w-0 border-0 p-0">
          <section className="space-y-3" aria-label="Bonus picks">
            <div className="carbon-panel p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl">{t('predict.fastestLap', lang)}</h2>
                <span className="pts-badge" dir="ltr">+3 PTS</span>
              </div>
              <div className="mt-3">
                <PickSelect label={t('predict.flDriver', lang)} value={fl} onChange={(v) => { setFl(v); setSavedFlash(null) }} />
              </div>
            </div>
            <div className="carbon-panel p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl">{t('predict.dnfCall', lang)}</h2>
                <span className="pts-badge" dir="ltr">+1 PT</span>
              </div>
              <div className="mt-3">
                <PickSelect label={t('predict.dnfDriver', lang)} value={dnf} onChange={(v) => { setDnf(v); setDnfInvalidated(null); setSavedFlash(null) }} exclude={DNF_EXCLUDED} />
              </div>
              {dnfInvalidated && (
                <p className="mt-3 text-xs2 leading-relaxed text-f1red-text" role="status">
                  Your saved DNF pick ({driverById(dnfInvalidated)?.name ?? 'that driver'}) is no longer eligible — {t('predict.dnfExclusion', lang)} Pick again.
                </p>
              )}
              <p className="mt-3 text-xs2 leading-relaxed text-muted">Cadillac and Aston Martin drivers can&apos;t be picked for DNF.</p>
            </div>
          </section>
        </fieldset>
      )}

      {activeTab === 'sprint' && sprintStep === 'sprintPole' && (
        <fieldset disabled={sprintPoleLocked} className="m-0 min-w-0 border-0 p-0">
          <section className="carbon-panel p-4" aria-label="Sprint pole pick">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-xl">{t('predict.whoTakesSprintPole', lang)}</h2>
              <span className="pts-badge" dir="ltr">+1 PT</span>
            </div>
            <div className="mt-4">
              <PickSelect label={t('predict.sqWinner', lang)} value={sprintPole} onChange={(v) => { setSprintPole(v); setSavedFlash(null) }} />
            </div>
            <p className="mt-3 text-xs2 leading-relaxed text-muted">
              {sprintPoleLocked
                ? t('predict.sprintPoleLockedHint', lang)
                : t('predict.sprintPoleHint', lang)}
            </p>
          </section>
        </fieldset>
      )}

      {activeTab === 'sprint' && sprintStep === 'sprint8' && (
        <fieldset disabled={sprintLocked} className="m-0 min-w-0 border-0 p-0">
          <section className="space-y-3" aria-label="Sprint Top 8 picks">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-lg">{t('predict.sprintTop8', lang)} (<span className="df-ltr">{top8Count}/8</span>)</h2>
                <p className="text-2xs text-muted">1 pt per exact place, +1 pole (max {MAX_SPRINT_POINTS})</p>
              </div>
              {lastSprint && (
                <button type="button" onClick={repeatLastSprint} className="press tap-target btn-quiet shrink-0 px-3">
                  {t('predict.repeat', lang)} R{lastSprint.round}
                </button>
              )}
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-surface-raised" role="progressbar" aria-valuenow={top8Count} aria-valuemin={0} aria-valuemax={8} aria-label="Sprint Top 8 progress">
              <div className={`h-full rounded-full transition-[width] ${top8Count === 8 ? 'bg-success' : 'bg-f1red'}`} style={{ width: `${top8Count * 12.5}%` }} />
            </div>
            <SlotGridEditor
              slotCount={8}
              values={top8Slots}
              disabled={sprintLocked}
              onChange={(next) => { setTop8Slots(next); setSavedFlash(null) }}
              onRemove={removeTop8Slot}
            />
          </section>
        </fieldset>
      )}

      {/* Undo snackbar */}
      {undo && (
        <div
          role="status"
          className="fixed bottom-[calc(10.25rem+env(safe-area-inset-bottom,0px))] left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 items-center gap-3 rounded-md border border-line bg-surface-elevated px-3 py-2.5 shadow-elevated"
        >
          <span className="min-w-0 flex-1 truncate text-sm text-ink">{undo.message}</span>
          <button type="button" onClick={handleUndoRestore} className="press min-h-12 shrink-0 px-3 text-sm font-bold text-f1red-text">
            {t('common.undo', lang)}
          </button>
          <button type="button" onClick={dismissUndo} aria-label={t('common.dismiss', lang)} className="press hit-48 flex h-12 w-12 shrink-0 items-center justify-center text-muted">
            <IconX />
          </button>
        </div>
      )}

      {/* Honest step-bound sticky save bar */}
      <div aria-hidden="true" className="floating-backdrop" />
      <div className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] left-1/2 z-30 flex w-full max-w-xl -translate-x-1/2 flex-col items-center px-3">
        <button
          type="button"
          onClick={saveBar.onClick}
          disabled={saveBar.disabled}
          aria-label={`${saveBar.label} — ${saveBar.sub}`}
          className={`press tap-target flex h-[52px] w-full flex-col items-center justify-center rounded-full px-6 leading-tight transition-colors ${
            saveBar.saved
              ? 'btn-saved df-save-pop !rounded-full border border-success/60 bg-saved-surface text-success shadow-none disabled:opacity-100'
              : 'btn-primary !rounded-full border border-transparent shadow-[0_6px_18px_rgba(227,0,3,0.28)] disabled:border-line disabled:shadow-none'
          }`}
        >
          <span className="text-sm font-extrabold uppercase tracking-[0.06em]" role={saveBar.saved ? 'status' : undefined}>
            {saveBar.label}
          </span>
          <span className="text-2xs font-semibold normal-case tracking-normal opacity-90" role="status">
            {saveBar.sub}
          </span>
        </button>
        {saveError && (
          <div className="mt-2 w-full"><AlertBox role="alert">{saveError}</AlertBox></div>
        )}
      </div>
    </div>
  )
}
