import { useEffect, useMemo, useState } from 'react'
import { DRIVERS_2027, RACES_2027, driverById } from '../data/season2027'
import { getSupabase } from '../lib/supabase'
import { fmtDate } from '../lib/utils'
import { ScreenTitle } from '../components/ScreenTitle'
import { Notice } from '../components/ui'
import { IconChevronLeft } from '../components/icons'
import { fmtCircuit, fmtDateLocale, fmtRaceGp, t, useLang } from '../lib/i18n'

interface ResultRow {
  race_round: number
  driver_id: string
  position: number | null
  finished: boolean
  pole: boolean
  fastest_lap: boolean
  sprint_position: number | null
  sprint_pole: boolean
}

interface ScoreRow {
  race_round: number
  points: number
  breakdown: Record<string, unknown> | null
}

function driverShort(id: string | null | undefined): string {
  if (!id) return '—'
  const d = driverById(id) ?? DRIVERS_2027.find((x) => x.id === id)
  return d ? `#${d.number} ${d.name}` : id
}

function readNum(obj: Record<string, unknown> | null | undefined, key: string): number | null {
  if (!obj) return null
  const v = obj[key]
  return typeof v === 'number' && Number.isFinite(v) ? v : null
}

export function ResultsScreen({ onBack }: { onBack?: () => void }) {
  const { lang, isAr } = useLang()
  const [results, setResults] = useState<ResultRow[]>([])
  const [scores, setScores] = useState<ScoreRow[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedRound, setSelectedRound] = useState<number | null>(null)
  const [shareNote, setShareNote] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    void (async () => {
      try {
        const supabase = await getSupabase()
        if (!supabase) return
        const [{ data: resData }, { data: sessionData }] = await Promise.all([
          supabase.from('results').select('race_round, driver_id, position, finished, pole, fastest_lap, sprint_position, sprint_pole'),
          supabase.auth.getSession(),
        ])
        if (!alive) return
        const rows = (resData ?? []) as ResultRow[]
        setResults(rows)

        const uid = sessionData.session?.user.id
        if (uid) {
          const { data: scData } = await supabase
            .from('scores')
            .select('race_round, points, breakdown')
            .eq('user_id', uid)
          if (alive) setScores((scData ?? []) as ScoreRow[])
        }
      } catch {
        // Offline or no finalized results yet — gracefully show empty state.
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => { alive = false }
  }, [])

  const roundsWithResults = useMemo(() => {
    const set = new Set<number>()
    for (const r of results) set.add(r.race_round)
    return [...set].sort((a, b) => b - a)
  }, [results])

  const activeRound = selectedRound !== null && roundsWithResults.includes(selectedRound)
    ? selectedRound
    : (roundsWithResults[0] ?? null)

  const roundRows = useMemo(
    () => (activeRound === null ? [] : results.filter((r) => r.race_round === activeRound)),
    [results, activeRound],
  )

  const activeRace = useMemo(
    () => (activeRound === null ? null : RACES_2027.find((r) => r.round === activeRound) ?? null),
    [activeRound],
  )

  const podium = useMemo(() => {
    const p1 = roundRows.find((r) => r.position === 1)?.driver_id ?? null
    const p2 = roundRows.find((r) => r.position === 2)?.driver_id ?? null
    const p3 = roundRows.find((r) => r.position === 3)?.driver_id ?? null
    return { p1, p2, p3 }
  }, [roundRows])

  const poleId = roundRows.find((r) => r.pole)?.driver_id ?? null
  const flId = roundRows.find((r) => r.fastest_lap)?.driver_id ?? null
  const sprintPoleId = roundRows.find((r) => r.sprint_pole)?.driver_id ?? null
  const dnfRows = roundRows.filter((r) => !r.finished)
  const myScore = activeRound === null ? null : (scores.find((s) => s.race_round === activeRound) ?? null)

  const opener = RACES_2027[0]!

  async function handleShare() {
    if (!activeRace) return
    const lines = [
      `DOWNFORCE · R${activeRace.round} ${activeRace.gp}`,
      podium.p1 ? `P1: ${driverShort(podium.p1)}` : '',
      podium.p2 ? `P2: ${driverShort(podium.p2)}` : '',
      podium.p3 ? `P3: ${driverShort(podium.p3)}` : '',
      poleId ? `Pole: ${driverShort(poleId)}` : '',
      flId ? `Fastest Lap: ${driverShort(flId)}` : '',
      myScore ? `My points: ${myScore.points} pts` : '',
    ].filter(Boolean)
    const text = lines.join('\n')
    try {
      if (navigator.share) {
        await navigator.share({ title: `DOWNFORCE R${activeRace.round}`, text })
        setShareNote('Shared!')
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(text)
        setShareNote('Copied to clipboard!')
      }
    } catch {
      // User dismissed share sheet.
    }
  }

  return (
    <div className="space-y-3 pb-24">
      {onBack && (
        <div>
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to previous screen"
            className="press tap-target btn-quiet flex items-center gap-1 px-3"
          >
            <span className={isAr ? 'df-flip-rtl inline-flex' : 'inline-flex'}><IconChevronLeft /></span> {t('common.back', lang)}
          </button>
        </div>
      )}
      <ScreenTitle>{t('results.title', lang)}</ScreenTitle>

      {loading ? (
        <section className="carbon-panel p-4">
          <p className="text-sm text-muted">{t('results.loading', lang)}</p>
        </section>
      ) : activeRound === null || !activeRace ? (
        <>
          <Notice>
            {isAr ? `لسه ما فيش نتائج لموسم 2027 — الافتتاحية ${fmtDateLocale(opener.date, 'ar')} في ${fmtCircuit(opener, 'ar')}. المنصة وتفاصيل نقاطك هتظهر هنا بعد كل سباق.` : `No 2027 results yet — the season opens ${fmtDate(opener.date)} at ${opener.circuit}. Finalized podiums and your points breakdown appear here right after each race.`}
          </Notice>
          <section className="carbon-panel space-y-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-ink">{isAr ? 'الجولة 1' : 'Round 1'} · {fmtRaceGp(opener, lang)}</h2>
              <span className="pts-badge">{t('results.upcoming', lang)}</span>
            </div>
            <div className="grid grid-cols-3 items-end gap-2 pt-2 text-center">
              <div className="rounded-lg border border-line bg-surface-raised px-2 py-3">
                <p className="text-2xs font-bold text-muted">P2</p>
                <p className="mt-1 text-xs font-semibold text-muted">—</p>
              </div>
              <div className="rounded-lg border border-f1red/50 bg-f1red/10 px-2 py-5">
                <p className="text-2xs font-extrabold text-f1red-text">P1</p>
                <p className="mt-1 text-xs font-semibold text-muted">TBD</p>
              </div>
              <div className="rounded-lg border border-line bg-surface-raised px-2 py-2.5">
                <p className="text-2xs font-bold text-muted">P3</p>
                <p className="mt-1 text-xs font-semibold text-muted">—</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs text-muted">
              <div className="rounded-md border border-line bg-surface-raised px-3 py-2">{t('results.pole', lang)} · TBD</div>
              <div className="rounded-md border border-line bg-surface-raised px-3 py-2">{t('results.fastestLap', lang)} · TBD</div>
            </div>
          </section>
        </>
      ) : (
        <>
          {roundsWithResults.length > 1 && (
            <div className="carbon-panel p-3">
              <label className="block text-2xs font-bold uppercase tracking-wider text-muted" htmlFor="results-round">
                {t('results.completedRound', lang)}
              </label>
              <select
                id="results-round"
                value={activeRound}
                onChange={(e) => { setSelectedRound(Number(e.target.value)); setShareNote(null) }}
                className="mt-1 min-h-11 w-full rounded-md border border-line bg-surface-elevated px-3 text-sm font-bold text-ink"
              >
                {roundsWithResults.map((rn) => {
                  const r = RACES_2027.find((x) => x.round === rn)
                  return (
                    <option key={rn} value={rn}>
                      R{rn} · {r?.gp ?? `Round ${rn}`}
                    </option>
                  )
                })}
              </select>
            </div>
          )}

          {/* Podium */}
          <section className="carbon-panel space-y-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-2xs font-bold uppercase tracking-wider text-muted">Round {activeRace.round}</p>
                <h2 className="truncate text-lg font-extrabold text-ink">{activeRace.gp}</h2>
              </div>
              <button type="button" onClick={() => { void handleShare() }} className="press tap-target btn-quiet shrink-0 px-3 text-xs font-bold">
                Share
              </button>
            </div>
            {shareNote && <p className="text-2xs font-semibold text-success" role="status">{shareNote}</p>}

            <div className="grid grid-cols-3 items-end gap-2 pt-2 text-center">
              <div className="rounded-lg border border-line bg-surface-raised px-2 py-3">
                <p className="text-2xs font-bold text-muted">P2</p>
                <p className="mt-1 truncate text-xs font-bold text-ink">{driverById(podium.p2 ?? '')?.name.split(' ').slice(-1)[0] ?? '—'}</p>
              </div>
              <div className="rounded-lg border border-f1red/60 bg-f1red/10 px-2 py-5">
                <p className="text-2xs font-extrabold text-f1red-text">P1</p>
                <p className="mt-1 truncate text-xs font-extrabold text-ink">{driverById(podium.p1 ?? '')?.name.split(' ').slice(-1)[0] ?? '—'}</p>
              </div>
              <div className="rounded-lg border border-line bg-surface-raised px-2 py-2.5">
                <p className="text-2xs font-bold text-muted">P3</p>
                <p className="mt-1 truncate text-xs font-bold text-ink">{driverById(podium.p3 ?? '')?.name.split(' ').slice(-1)[0] ?? '—'}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
              <div className="rounded-md border border-line bg-surface-raised px-3 py-2">
                <span className="text-muted">Pole: </span>
                <span className="font-bold text-ink">{driverShort(poleId)}</span>
              </div>
              <div className="rounded-md border border-line bg-surface-raised px-3 py-2">
                <span className="text-muted">Fastest Lap: </span>
                <span className="font-bold text-ink">{driverShort(flId)}</span>
              </div>
              {sprintPoleId && (
                <div className="rounded-md border border-line bg-surface-raised px-3 py-2">
                  <span className="text-muted">Sprint Pole: </span>
                  <span className="font-bold text-ink">{driverShort(sprintPoleId)}</span>
                </div>
              )}
              {dnfRows.length > 0 && (
                <div className="rounded-md border border-line bg-surface-raised px-3 py-2">
                  <span className="text-muted">DNF: </span>
                  <span className="font-bold text-ink">
                    {dnfRows.map((d) => driverById(d.driver_id)?.name.split(' ').slice(-1)[0] ?? d.driver_id).join(', ')}
                  </span>
                </div>
              )}
            </div>
          </section>

          {/* My points breakdown */}
          <section className="carbon-panel space-y-2.5 p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-ink">Your Round Points</h2>
              <span className="pts-badge">{myScore ? `${myScore.points} PTS` : '—'}</span>
            </div>
            {!myScore ? (
              <p className="text-sm text-muted">No score recorded for your account in this round yet.</p>
            ) : (
              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  ['Top 10', readNum(myScore.breakdown, 'top10')],
                  ['Pole', readNum(myScore.breakdown, 'pole')],
                  ['Fastest Lap', readNum(myScore.breakdown, 'fastestLap')],
                  ['DNF', readNum(myScore.breakdown, 'dnf')],
                ].map(([label, val]) => (
                  <div key={String(label)} className="flex items-center justify-between rounded-md border border-line bg-surface-raised px-3 py-2">
                    <span className="text-muted">{label}</span>
                    <span className="font-bold tabular-nums text-ink">{val !== null ? `${val} pts` : '—'}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
