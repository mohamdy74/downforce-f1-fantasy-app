// Predict — the website's method, as-is (predict.tsx): pole section →
// Top 10 grid → bonus picks → sticky save bar, with the "Action Needed
// · n/10 Picked" banner, a "Start picking" jump button and
// repeat-last-picks. On sprint weekends a Grand Prix / Sprint tab
// switcher (website: two mono buttons, active = red) swaps the same
// flow to the sprint picks. One save per tab (the GP save writes the
// whole GP pick: Top 10 + pole + fastest lap + DNF, merged with the
// stored pick). The save bar carries the penalty + lock deadline
// (app: −15 for no picks, NOT the site's −25). Session times do not
// exist in the 2027 data — lock rules are stated as rules ("when
// qualifying starts"), never invented times.

import { useEffect, useState } from 'react'
import { DRIVERS_2027, driverById, type Race2027 } from '../data/season2027'
import { store, type GpPick, type SprintPick } from '../lib/store'
import { move } from '../lib/utils'
import { ScreenTitle } from '../components/ScreenTitle'
import { AddDriversList, OrderedPickRow, PickSelect } from '../components/DriverRow'
import { TrackStatus } from '../components/TrackStatus'
import { IconCheck } from '../components/icons'

export type PredictTarget = {
  tab: 'race' | 'sprint'
  section: 'pole-section' | 'grid-section' | 'sprint-pole-section' | 'sprint-grid-section'
}

/* DNF exclusion (2026-11-28 rule change): Cadillac and Aston Martin
   drivers are excluded from the DNF pick — the user considers them
   guaranteed DNF points. DNF-only: Pole and Fastest Lap still offer all
   22 drivers. */
const DNF_EXCLUDED_TEAMS = ['Cadillac', 'Aston Martin']
const DNF_EXCLUDED = DRIVERS_2027.filter((d) => DNF_EXCLUDED_TEAMS.includes(d.team)).map((d) => d.id)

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
      style={{ borderColor: 'color-mix(in srgb, var(--color-f1red) 45%, rgba(255, 255, 255, 0.14))' }}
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
        <button type="button" onClick={onJump} className="press tap-target btn-primary h-10 w-full shrink-0 px-4">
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
  const [top10, setTop10] = useState<string[]>(() => store.gpPick(gpRound)?.top10 ?? [])
  const [pole, setPole] = useState<string | null>(() => store.gpPick(gpRound)?.pole ?? null)
  const [fl, setFl] = useState<string | null>(() => store.gpPick(gpRound)?.fastestLap ?? null)
  /* A stored DNF pick for an excluded team (saved under the old rules)
     is invalid: the field shows "No pick yet" and the user must pick
     again. The stored value is overwritten with null on the next save. */
  const [dnf, setDnf] = useState<string | null>(() => {
    const v = store.gpPick(gpRound)?.dnf ?? null
    return v !== null && DNF_EXCLUDED.includes(v) ? null : v
  })
  const [top8, setTop8] = useState<string[]>(() => store.sprintPick(gpRound)?.top8 ?? [])
  const [sprintPole, setSprintPole] = useState<string | null>(() => store.sprintPick(gpRound)?.pole ?? null)
  const [savedGpPick, setSavedGpPick] = useState<GpPick | null>(() => store.gpPick(gpRound))
  const [savedSprintPick, setSavedSprintPick] = useState<SprintPick | null>(() => store.sprintPick(gpRound))
  const [savedFlash, setSavedFlash] = useState<'gp' | 'sprint' | null>(null)
  const [repeatFlash, setRepeatFlash] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)

  const hasSavedGp = savedGpPick !== null && savedGpPick.top10.length === 10
  const hasSavedSprint = savedSprintPick !== null && savedSprintPick.top8.length === 8
  const poleSaved = savedGpPick?.pole ?? null
  const poleDirty = (poleSaved ?? null) !== pole
  const sprintPoleSaved = savedSprintPick?.pole ?? null
  const sprintPoleDirty = (sprintPoleSaved ?? null) !== sprintPole

  const remainingTop10 = DRIVERS_2027.filter((d) => !top10.includes(d.id))
  const remainingTop8 = DRIVERS_2027.filter((d) => !top8.includes(d.id))
  const [lastGp] = useState(() => store.lastGpPick(gpRound))
  const [lastSprint] = useState(() => store.lastSprintPick(gpRound))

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

  function saveGp() {
    const nowIso = new Date().toISOString()
    const pick: GpPick = { top10, pole, fastestLap: fl, dnf, savedAt: nowIso }
    if (!store.saveGpPick(gpRound, pick)) {
      // Storage can fail (full / private mode) — say so instead of
      // flashing "Saved locally" for a pick that never persisted.
      setSaveError('Couldn’t save on this device — storage may be full or unavailable. Your pick is still on screen; try again.')
      return
    }
    setSaveError(null)
    setSavedGpPick(pick)
    setSavedFlash('gp')
    setRepeatFlash(null)
  }

  function saveSprint() {
    const nowIso = new Date().toISOString()
    const pick: SprintPick = { top8, pole: sprintPole, savedAt: nowIso }
    if (!store.saveSprintPick(gpRound, pick)) {
      setSaveError('Couldn’t save on this device — storage may be full or unavailable. Your pick is still on screen; try again.')
      return
    }
    setSaveError(null)
    setSavedSprintPick(pick)
    setSavedFlash('sprint')
    setRepeatFlash(null)
  }

  /* Website repeatLast: copy the last race's saved Top 10 + pole + FL +
     DNF (sprint: Top 8 + sprint pole). Excluded-team DNF picks are
     dropped, not carried over. */
  function repeatLastGp() {
    if (!lastGp) return
    const pick = lastGp.pick
    setTop10(pick.top10.filter((id) => driverById(id)).slice(0, 10))
    setPole(pick.pole && driverById(pick.pole) ? pick.pole : null)
    setFl(pick.fastestLap && driverById(pick.fastestLap) ? pick.fastestLap : null)
    setDnf(pick.dnf && driverById(pick.dnf) && !DNF_EXCLUDED.includes(pick.dnf) ? pick.dnf : null)
    setSavedFlash(null)
    setRepeatFlash(`Loaded your picks from R${lastGp.round}.`)
  }

  function repeatLastSprint() {
    if (!lastSprint) return
    const pick = lastSprint.pick
    setTop8(pick.top8.filter((id) => driverById(id)).slice(0, 8))
    setSprintPole(pick.pole && driverById(pick.pole) ? pick.pole : null)
    setSavedFlash(null)
    setRepeatFlash(`Loaded your sprint picks from R${lastSprint.round}.`)
  }

  if (!race) {
    return (
      <div className="space-y-4">
        <ScreenTitle>Predict</ScreenTitle>
        <p className="text-[15px] leading-relaxed text-muted">The 2027 season is complete — see you in 2028.</p>
      </div>
    )
  }

  const poleDriver = pole ? driverById(pole) : undefined
  const poleLastName = poleDriver?.name.split(' ').slice(-1)[0] ?? null
  const sprintPoleDriver = sprintPole ? driverById(sprintPole) : undefined
  const sprintPoleLastName = sprintPoleDriver?.name.split(' ').slice(-1)[0] ?? null

  return (
    <div className="space-y-4 pb-20">
      <ScreenTitle>Predict</ScreenTitle>

      {race.sprint && (
        <div role="group" aria-label="Prediction sections" className="grid grid-cols-2 gap-1.5">
          {(['race', 'sprint'] as const).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={sprintTab === t}
              onClick={() => setSprintTab(t)}
              className={`press min-h-11 touch-manipulation rounded-md border px-1 font-numbers text-[11px] font-bold uppercase tracking-wider ${sprintTab === t ? 'border-f1red bg-f1red/15 text-f1red-text' : 'border-line text-muted'}`}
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
        <h1 className="mt-1 text-3xl">{race.gp}</h1>
        <p className="text-sm text-muted">
          {race.circuit}
          {race.country ? ` · ${race.country}` : ''}
        </p>
      </div>
      <p className="text-[13px] leading-relaxed text-muted">
        Pole pick closes when qualifying starts · Top 10 &amp; bonus picks close when the race starts.
      </p>

      {activeTab === 'race' ? (
        <>
          {!hasSavedGp && (
            <ActionBanner
              picked={top10.length}
              total={10}
              poleName={poleLastName}
              headline="Lock in your grid before lights out"
              sub="Complete your Top 10 & bonus picks before the race starts to score up to 52 pts."
              onJump={() => scrollToSection(pole ? 'grid-section' : 'pole-section')}
            />
          )}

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
            <p className="mt-2 text-xs text-muted">
              Save it now and finish your top 10 later. You can change it until qualifying starts.
            </p>
          </section>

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
                    onMove={(dir) => setTop10(move(top10, i, dir))}
                    onRemove={() => setTop10(top10.filter((x) => x !== id))}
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
              <PickSelect label="DNF pick (will not finish) (+1)" value={dnf} onChange={setDnf} exclude={DNF_EXCLUDED} />
              <p className="text-[13px] leading-relaxed text-muted">Cadillac and Aston Martin drivers can&apos;t be picked for DNF.</p>
            </div>
          </section>
        </>
      ) : (
        <>
          {!hasSavedSprint && (
            <ActionBanner
              picked={top8.length}
              total={8}
              poleName={sprintPoleLastName}
              headline="Lock in your sprint grid"
              sub="Complete your Top 8 & sprint pole before the sprint starts to score up to 9 pts."
              onJump={() => scrollToSection(sprintPole ? 'sprint-grid-section' : 'sprint-pole-section')}
            />
          )}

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
            <p className="mt-2 text-xs text-muted">
              Save it now and finish your top 8 later. You can change it until sprint qualifying starts.
            </p>
          </section>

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
                    onMove={(dir) => setTop8(move(top8, i, dir))}
                    onRemove={() => setTop8(top8.filter((x) => x !== id))}
                  />
                )
              })}
            </ol>
            <div className="mt-3">
              <AddDriversList remaining={remainingTop8} full={top8.length >= 8} onAdd={(id) => setTop8([...top8, id])} />
            </div>
            <p className="mt-3 text-[13px] leading-relaxed text-muted">1 pt per exact place, +1 for sprint pole (max 9).</p>
          </section>
        </>
      )}

      {/* Sticky save bar (website): sits above the bottom nav; the
          screen's extra bottom padding keeps the last content from
          hiding behind it. */}
      <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] z-30 rounded-md border border-line bg-carbon p-3 shadow-elevated">
        <p className="text-center text-[13px] text-muted">
          {activeTab === 'race'
            ? 'No picks submitted = −15 · Picks lock when the race starts'
            : 'Sprint picks lock when the sprint starts · No sprint picks = 0 (no penalty)'}
        </p>
        <button
          type="button"
          onClick={activeTab === 'race' ? saveGp : saveSprint}
          disabled={activeTab === 'race' ? !gpComplete : !sprintComplete}
          className="press tap-target btn-primary mt-2 h-12 w-full px-4"
        >
          {activeTab === 'race'
            ? gpComplete ? 'Lock in picks' : `Add ${10 - top10.length} more driver${10 - top10.length === 1 ? '' : 's'} to save`
            : sprintComplete ? 'Save Sprint Top 8' : `Add ${8 - top8.length} more driver${8 - top8.length === 1 ? '' : 's'} to save`}
        </button>
        {(savedFlash === (activeTab === 'race' ? 'gp' : 'sprint')) && (
          <p className="mt-2 flex items-center gap-2 text-sm text-success" role="status">
            <IconCheck /> Saved locally — this is a demo save, not a server submission.
          </p>
        )}
        {repeatFlash && (
          <p className="mt-2 flex items-center gap-2 text-sm text-success" role="status">
            <IconCheck /> {repeatFlash}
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
