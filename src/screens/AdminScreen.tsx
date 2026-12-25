import { useCallback, useEffect, useState } from 'react'
import { DRIVERS_2027, RACES_2027 } from '../data/season2027'
import {
  adminBackupJson,
  adminListAuditLog,
  adminListMembers,
  adminOverridePlayerPicks,
  adminOverrideScore,
  adminPickStatusRadar,
  adminRecalculateRound,
  adminRemoveMember,
  adminRenameMember,
  adminSaveRoundResults,
  adminSetMemberRole,
  adminUpdateRace,
  type AdminAuditEntry,
  type AdminMember,
  type PickRadarRow,
  type RaceAdminStatus,
} from '../lib/admin'
import { ScreenTitle } from '../components/ScreenTitle'
import { AlertBox } from '../components/AlertBox'
import { fmtRaceGp, t, useLang } from '../lib/i18n'

type SectionId = 'radar' | 'score' | 'picks' | 'locks' | 'results' | 'members' | 'audit'

function toLocalInputValue(iso: string | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function AccordionCard({
  title,
  desc,
  badge,
  open,
  onToggle,
  children,
}: {
  title: string
  desc: string
  badge?: string
  open: boolean
  onToggle: () => void
  children: React.ReactNode
}) {
  return (
    <section className="carbon-panel overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="press flex w-full items-center justify-between gap-3 px-4 py-3.5 text-start"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-extrabold uppercase italic tracking-wide text-ink">{title}</h2>
            {badge && (
              <span className="rounded-full border border-line bg-surface-raised px-2 py-0.5 text-2xs font-bold text-muted">
                {badge}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs2 text-muted">{desc}</p>
        </div>
        <span
          aria-hidden="true"
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-raised text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </span>
      </button>
      {open && <div className="space-y-3 border-t border-line/70 px-4 pb-4 pt-3">{children}</div>}
    </section>
  )
}

export function AdminScreen({
  currentUserId,
  onBack,
}: {
  currentUserId: string | null
  onBack: () => void
}) {
  const { lang, isAr } = useLang()
  const [round, setRound] = useState<number>(RACES_2027[0]?.round ?? 1)
  const race = RACES_2027.find((r) => r.round === round) ?? RACES_2027[0]!
  const [openId, setOpenId] = useState<SectionId | null>('radar')

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // Shared roster + radar + audit
  const [members, setMembers] = useState<AdminMember[]>([])
  const [radar, setRadar] = useState<PickRadarRow[]>([])
  const [audit, setAudit] = useState<AdminAuditEntry[]>([])
  const [renameDrafts, setRenameDrafts] = useState<Record<string, string>>({})

  // Score override state
  const [scoreUser, setScoreUser] = useState('')
  const [scorePts, setScorePts] = useState('0')
  const [scoreReason, setScoreReason] = useState('')
  const [waivePenalty, setWaivePenalty] = useState(false)

  // Pick override state
  const [pickUser, setPickUser] = useState('')
  const [pickPole, setPickPole] = useState('')
  const [pickFl, setPickFl] = useState('')
  const [pickDnf, setPickDnf] = useState('')
  const [pickTop10, setPickTop10] = useState<string[]>(() => Array(10).fill(''))

  // Lock deadlines state — defaults are the official session starts
  // (pole locks at Qualifying, Top 10 + bonuses at the Race), matching
  // the server locks; saving untouched must never move a lock later.
  const sessionStart = (key: string) => race.sessions.find((s) => s.key === key)?.startUtc
  const [poleLockLocal, setPoleLockLocal] = useState(() => toLocalInputValue(sessionStart('qualifying')))
  const [raceLockLocal, setRaceLockLocal] = useState(() => toLocalInputValue(sessionStart('race')))
  const [sprintPoleLockLocal, setSprintPoleLockLocal] = useState(() => toLocalInputValue(sessionStart('sprintQualifying')))
  const [sprintLockLocal, setSprintLockLocal] = useState(() => toLocalInputValue(sessionStart('sprint')))
  const [isSprint, setIsSprint] = useState(race.sprint)
  const [raceStatus, setRaceStatus] = useState<RaceAdminStatus>('confirmed')

  // Manual results state
  const [pole, setPole] = useState('')
  const [fastestLap, setFastestLap] = useState('')
  const [sprintPole, setSprintPole] = useState('')
  const [top10, setTop10] = useState<string[]>(() => Array(10).fill(''))
  const [sprintTop8, setSprintTop8] = useState<string[]>(() => Array(8).fill(''))
  const [dnfIds, setDnfIds] = useState<string[]>([])
  const [finalize, setFinalize] = useState(true)

  useEffect(() => {
    setPoleLockLocal(toLocalInputValue(race.sessions.find((s) => s.key === 'qualifying')?.startUtc))
    setRaceLockLocal(toLocalInputValue(race.sessions.find((s) => s.key === 'race')?.startUtc))
    setSprintPoleLockLocal(toLocalInputValue(race.sessions.find((s) => s.key === 'sprintQualifying')?.startUtc))
    setSprintLockLocal(toLocalInputValue(race.sessions.find((s) => s.key === 'sprint')?.startUtc))
    setIsSprint(race.sprint)
    setRaceStatus(race.status === 'tbd' ? 'tbd' : 'confirmed')
  }, [race])

  const loadAll = useCallback(async (targetRound: number) => {
    setError(null)
    try {
      const [m, r, a] = await Promise.all([
        adminListMembers(),
        adminPickStatusRadar(targetRound),
        adminListAuditLog(15),
      ])
      setMembers(m)
      setRadar(r)
      setAudit(a)
      setRenameDrafts((prev) => {
        const next = { ...prev }
        for (const mem of m) next[mem.user_id] = mem.display_name ?? ''
        return next
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load Steward data.')
    }
  }, [])

  useEffect(() => {
    void loadAll(round)
  }, [round, loadAll])

  const lockedCount = radar.filter((row) => row.has_pole && row.top10_count === 10).length

  function updateSlot(list: string[], idx: number, val: string): string[] {
    const next = list.slice()
    next[idx] = val
    return next
  }

  function toggleDnf(driverId: string) {
    setDnfIds((prev) => (prev.includes(driverId) ? prev.filter((id) => id !== driverId) : [...prev, driverId]))
  }

  async function handleBackupJson() {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const snapshot = await adminBackupJson()
      const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `downforce-backup-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      setNotice('Backup JSON exported.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Backup export failed.')
    } finally {
      setBusy(false)
    }
  }

  async function handleForceSync() {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await adminRecalculateRound(round, finalize)
      await loadAll(round)
      setNotice(`Round ${round} scores synced${finalize ? ' and finalized' : ''}.`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to sync round scores.')
    } finally {
      setBusy(false)
    }
  }

  async function handleOverrideScore() {
    if (!scoreUser) { setError('Select a player first.'); return }
    setBusy(true); setError(null); setNotice(null)
    try {
      await adminOverrideScore(scoreUser, round, Number(scorePts) || 0, scoreReason, waivePenalty)
      setNotice(`Score override saved for Round ${round}.`)
      await loadAll(round)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to override score.')
    } finally {
      setBusy(false)
    }
  }

  async function handleOverridePicks() {
    if (!pickUser) { setError('Select a player first.'); return }
    setBusy(true); setError(null); setNotice(null)
    try {
      await adminOverridePlayerPicks({
        userId: pickUser,
        round,
        pole: pickPole || null,
        fastestLap: pickFl || null,
        dnf: pickDnf || null,
        top10: pickTop10.filter(Boolean),
      })
      setNotice(`Player picks updated for Round ${round}.`)
      await loadAll(round)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to override player picks.')
    } finally {
      setBusy(false)
    }
  }

  function resetLocksToOfficial() {
    setPoleLockLocal(toLocalInputValue(race.sessions.find((s) => s.key === 'qualifying')?.startUtc))
    setRaceLockLocal(toLocalInputValue(race.sessions.find((s) => s.key === 'race')?.startUtc))
    setSprintPoleLockLocal(toLocalInputValue(race.sessions.find((s) => s.key === 'sprintQualifying')?.startUtc))
    setSprintLockLocal(toLocalInputValue(race.sessions.find((s) => s.key === 'sprint')?.startUtc))
    setIsSprint(race.sprint)
    setRaceStatus(race.status === 'tbd' ? 'tbd' : 'confirmed')
  }

  async function handleUpdateRace() {
    setBusy(true); setError(null); setNotice(null)
    try {
      const poleIso = poleLockLocal ? new Date(poleLockLocal).toISOString() : null
      const raceIso = raceLockLocal ? new Date(raceLockLocal).toISOString() : null
      const sprintPoleIso = isSprint && sprintPoleLockLocal ? new Date(sprintPoleLockLocal).toISOString() : null
      const sprintIso = isSprint && sprintLockLocal ? new Date(sprintLockLocal).toISOString() : null
      await adminUpdateRace({
        round,
        lockAt: raceIso ?? poleIso,
        poleLockAt: poleIso,
        raceLockAt: raceIso,
        sprintPoleLockAt: sprintPoleIso,
        sprintLockAt: sprintIso,
        sprint: isSprint,
        status: raceStatus,
      })
      setNotice(`Round ${round} lock deadlines updated.`)
      await loadAll(round)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update lock deadlines.')
    } finally {
      setBusy(false)
    }
  }

  async function handleSaveResults() {
    setBusy(true); setError(null); setNotice(null)
    try {
      await adminSaveRoundResults({
        round,
        pole: pole || null,
        fastestLap: fastestLap || null,
        top10: top10.filter(Boolean),
        dnfIds,
        sprintPole: isSprint ? sprintPole || null : null,
        sprintTop8: isSprint ? sprintTop8.filter(Boolean) : [],
        finalize,
      })
      setNotice(`Round ${round} results saved${finalize ? ' and finalized' : ' (provisional)'}.`)
      await loadAll(round)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save round results.')
    } finally {
      setBusy(false)
    }
  }

  async function handleRename(m: AdminMember) {
    const nextName = (renameDrafts[m.user_id] ?? '').trim()
    if (!nextName) return
    setBusy(true); setError(null); setNotice(null)
    try {
      await adminRenameMember(m.user_id, nextName)
      setNotice(`Renamed to ${nextName}.`)
      await loadAll(round)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to rename player.')
    } finally {
      setBusy(false)
    }
  }

  async function handleToggleRole(m: AdminMember) {
    setBusy(true); setError(null); setNotice(null)
    try {
      const nextRole = m.role === 'admin' ? 'member' : 'admin'
      await adminSetMemberRole(m.user_id, nextRole)
      setNotice(`${m.display_name ?? 'Member'} is now ${nextRole}.`)
      await loadAll(round)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update role.')
    } finally {
      setBusy(false)
    }
  }

  async function handleRemoveMember(m: AdminMember) {
    setBusy(true); setError(null); setNotice(null)
    try {
      await adminRemoveMember(m.user_id)
      setNotice(`${m.display_name ?? 'Member'} removed.`)
      await loadAll(round)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to remove member.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3 pb-28">
      <div className="flex items-center justify-between gap-2">
        <ScreenTitle>{t('admin.title', lang)}</ScreenTitle>
        <button type="button" onClick={onBack} className="press tap-target btn-quiet px-3">
          {t('common.back', lang)}
        </button>
      </div>

      {/* Top quick actions matching legacy Stewards console */}
      <div className="flex gap-2">
        <button type="button" disabled={busy} onClick={() => { void handleBackupJson() }} className="press tap-target btn-quiet flex-1 px-3 text-xs font-bold">
          {t('admin.backup', lang)}
        </button>
        <button type="button" disabled={busy} onClick={() => { void handleForceSync() }} className="press tap-target btn-primary flex-1 px-3 text-xs font-bold">
          {t('admin.forceSync', lang)}
        </button>
      </div>

      {/* Target Grand Prix selector */}
      <div className="carbon-panel p-3.5">
        <label className="block text-2xs font-bold uppercase tracking-wider text-muted" htmlFor="steward-round">
          {t('admin.targetRound', lang)}
        </label>
        <select
          id="steward-round"
          value={round}
          onChange={(e) => setRound(Number(e.target.value))}
          className="mt-1.5 min-h-11 w-full rounded-md border border-line bg-surface-elevated px-3 text-sm font-bold text-ink"
        >
          {RACES_2027.map((r) => (
            <option key={r.round} value={r.round}>
              R{r.round} · {fmtRaceGp(r, lang)} {r.sprint ? (isAr ? '(سبرينت)' : '(Sprint)') : ''}
            </option>
          ))}
        </select>
      </div>

      {error && <AlertBox role="alert">{error}</AlertBox>}
      {notice && (
        <p role="status" className="rounded-md border border-success/40 bg-saved-surface px-3 py-2 text-sm font-semibold text-success">
          {notice}
        </p>
      )}

      {/* 1. Live Pick Status Radar */}
      <AccordionCard
        title={t('admin.radarTitle', lang)}
        desc={`${t('admin.radarDesc', lang)} ${fmtRaceGp(race, lang)}`}
        badge={`${lockedCount}/${radar.length} ${t('admin.lockedBadge', lang)}`}
        open={openId === 'radar'}
        onToggle={() => setOpenId(openId === 'radar' ? null : 'radar')}
      >
        {radar.length === 0 ? (
          <p className="text-sm text-muted">{t('admin.noMembers', lang)}</p>
        ) : (
          <ul className="divide-y divide-line">
            {radar.map((row) => (
              <li key={row.user_id} className="flex items-center justify-between gap-2 py-2 text-xs">
                <span className="truncate font-bold text-ink">{row.display_name ?? 'Unnamed driver'}</span>
                <span className="shrink-0 df-ltr tabular-nums text-muted">
                  Pole {row.has_pole ? '✓' : '—'} · Top10 {row.top10_count}/10 · FL {row.has_fl ? '✓' : '—'} · DNF {row.has_dnf ? '✓' : '—'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </AccordionCard>

      {/* 2. Score & Penalty Override */}
      <AccordionCard
        title={t('admin.scoreTitle', lang)}
        desc={t('admin.scoreDesc', lang)}
        open={openId === 'score'}
        onToggle={() => setOpenId(openId === 'score' ? null : 'score')}
      >
        <select value={scoreUser} onChange={(e) => setScoreUser(e.target.value)} className="min-h-11 w-full rounded-md border border-line bg-surface-elevated px-3 text-sm text-ink">
          <option value="">{t('admin.selectPlayer', lang)}</option>
          {members.map((m) => <option key={m.user_id} value={m.user_id}>{m.display_name ?? m.user_id.slice(0, 8)}</option>)}
        </select>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input type="number" value={scorePts} onChange={(e) => setScorePts(e.target.value)} placeholder={t('admin.scorePointsPlaceholder', lang)} className="min-h-11 rounded-md border border-line bg-surface-elevated px-3 text-sm text-ink" />
          <input type="text" value={scoreReason} onChange={(e) => setScoreReason(e.target.value)} placeholder={t('admin.scoreReasonPlaceholder', lang)} className="min-h-11 rounded-md border border-line bg-surface-elevated px-3 text-sm text-ink" />
        </div>
        <label className="flex items-center gap-2 text-sm font-semibold text-ink">
          <input type="checkbox" checked={waivePenalty} onChange={(e) => setWaivePenalty(e.target.checked)} className="h-4 w-4 accent-f1red" />
          {t('admin.waivePenalty', lang)}
        </label>
        <button type="button" disabled={busy} onClick={() => { void handleOverrideScore() }} className="press tap-target btn-primary w-full px-4">
          {t('admin.saveScore', lang)}
        </button>
      </AccordionCard>

      {/* 3. Stewards Pick Override */}
      <AccordionCard
        title={t('admin.picksTitle', lang)}
        desc={t('admin.picksDesc', lang)}
        open={openId === 'picks'}
        onToggle={() => setOpenId(openId === 'picks' ? null : 'picks')}
      >
        <select value={pickUser} onChange={(e) => setPickUser(e.target.value)} className="min-h-11 w-full rounded-md border border-line bg-surface-elevated px-3 text-sm text-ink">
          <option value="">— Select player —</option>
          {members.map((m) => <option key={m.user_id} value={m.user_id}>{m.display_name ?? m.user_id.slice(0, 8)}</option>)}
        </select>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <select value={pickPole} onChange={(e) => setPickPole(e.target.value)} className="min-h-10 rounded-md border border-line bg-surface-elevated px-2 text-xs text-ink">
            <option value="">Pole — None</option>
            {DRIVERS_2027.map((d) => <option key={d.id} value={d.id}>#{d.number} {d.name}</option>)}
          </select>
          <select value={pickFl} onChange={(e) => setPickFl(e.target.value)} className="min-h-10 rounded-md border border-line bg-surface-elevated px-2 text-xs text-ink">
            <option value="">FL — None</option>
            {DRIVERS_2027.map((d) => <option key={d.id} value={d.id}>#{d.number} {d.name}</option>)}
          </select>
          <select value={pickDnf} onChange={(e) => setPickDnf(e.target.value)} className="min-h-10 rounded-md border border-line bg-surface-elevated px-2 text-xs text-ink">
            <option value="">DNF — None</option>
            {DRIVERS_2027.map((d) => <option key={d.id} value={d.id}>#{d.number} {d.name}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {pickTop10.map((val, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <span className="w-7 shrink-0 text-xs font-bold text-muted tabular-nums">P{idx + 1}</span>
              <select value={val} onChange={(e) => setPickTop10((prev) => updateSlot(prev, idx, e.target.value))} className="min-h-10 flex-1 rounded-md border border-line bg-surface-elevated px-2 text-xs text-ink">
                <option value="">— None —</option>
                {DRIVERS_2027.map((d) => <option key={d.id} value={d.id}>#{d.number} {d.name}</option>)}
              </select>
            </div>
          ))}
        </div>
        <button type="button" disabled={busy} onClick={() => { void handleOverridePicks() }} className="press tap-target btn-primary w-full px-4">
          {t('admin.savePicks', lang)}
        </button>
      </AccordionCard>

      {/* 4. Adjust Lock Deadlines */}
      <AccordionCard
        title={t('admin.locksTitle', lang)}
        desc={t('admin.locksDesc', lang)}
        open={openId === 'locks'}
        onToggle={() => setOpenId(openId === 'locks' ? null : 'locks')}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-2xs font-bold uppercase tracking-wider text-muted" htmlFor="st-pole-lock">{t('admin.poleLockLabel', lang)}</label>
            <input id="st-pole-lock" type="datetime-local" value={poleLockLocal} onChange={(e) => setPoleLockLocal(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-line bg-surface-elevated px-3 text-sm text-ink" />
          </div>
          <div>
            <label className="block text-2xs font-bold uppercase tracking-wider text-muted" htmlFor="st-race-lock">{t('admin.raceLockLabel', lang)}</label>
            <input id="st-race-lock" type="datetime-local" value={raceLockLocal} onChange={(e) => setRaceLockLocal(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-line bg-surface-elevated px-3 text-sm text-ink" />
          </div>
        </div>
        {isSprint && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-2xs font-bold uppercase tracking-wider text-muted" htmlFor="st-sprint-pole-lock">{t('admin.sprintPoleLockLabel', lang)}</label>
              <input id="st-sprint-pole-lock" type="datetime-local" value={sprintPoleLockLocal} onChange={(e) => setSprintPoleLockLocal(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-line bg-surface-elevated px-3 text-sm text-ink" />
            </div>
            <div>
              <label className="block text-2xs font-bold uppercase tracking-wider text-muted" htmlFor="st-sprint-lock">{t('admin.sprintLockLabel', lang)}</label>
              <input id="st-sprint-lock" type="datetime-local" value={sprintLockLocal} onChange={(e) => setSprintLockLocal(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-line bg-surface-elevated px-3 text-sm text-ink" />
            </div>
          </div>
        )}
        <select value={raceStatus} onChange={(e) => setRaceStatus(e.target.value as RaceAdminStatus)} className="min-h-11 w-full rounded-md border border-line bg-surface-elevated px-3 text-sm text-ink">
          <option value="confirmed">{t('admin.statusConfirmed', lang)}</option>
          <option value="tbd">{t('admin.statusTbd', lang)}</option>
          <option value="postponed">{t('admin.statusPostponed', lang)}</option>
          <option value="cancelled">{t('admin.statusCancelled', lang)}</option>
        </select>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-center gap-2 text-sm font-semibold text-ink">
            <input type="checkbox" checked={isSprint} onChange={(e) => setIsSprint(e.target.checked)} className="h-4 w-4 accent-f1red" />
            {t('admin.sprintWeekend', lang)}
          </label>
          <button type="button" disabled={busy} onClick={resetLocksToOfficial} className="press min-h-9 rounded-md border border-line bg-surface-elevated px-3 text-xs font-semibold text-muted hover:text-ink">
            {t('admin.resetLocks', lang)}
          </button>
        </div>
        <button type="button" disabled={busy} onClick={() => { void handleUpdateRace() }} className="press tap-target btn-primary w-full px-4">
          {t('admin.updateLocks', lang)}
        </button>
      </AccordionCard>

      {/* 5. Manual Race Results Entry */}
      <AccordionCard
        title={t('admin.resultsTitle', lang)}
        desc={t('admin.resultsDesc', lang)}
        open={openId === 'results'}
        onToggle={() => setOpenId(openId === 'results' ? null : 'results')}
      >
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <select value={pole} onChange={(e) => setPole(e.target.value)} className="min-h-10 rounded-md border border-line bg-surface-elevated px-2 text-xs text-ink">
            <option value="">Pole — Select</option>
            {DRIVERS_2027.map((d) => <option key={d.id} value={d.id}>#{d.number} {d.name}</option>)}
          </select>
          <select value={fastestLap} onChange={(e) => setFastestLap(e.target.value)} className="min-h-10 rounded-md border border-line bg-surface-elevated px-2 text-xs text-ink">
            <option value="">Fastest Lap — Select</option>
            {DRIVERS_2027.map((d) => <option key={d.id} value={d.id}>#{d.number} {d.name}</option>)}
          </select>
          {isSprint && (
            <select value={sprintPole} onChange={(e) => setSprintPole(e.target.value)} className="min-h-10 rounded-md border border-line bg-surface-elevated px-2 text-xs text-ink">
              <option value="">Sprint Pole — Select</option>
              {DRIVERS_2027.map((d) => <option key={d.id} value={d.id}>#{d.number} {d.name}</option>)}
            </select>
          )}
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {top10.map((val, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <span className="w-7 shrink-0 text-xs font-bold text-muted tabular-nums">P{idx + 1}</span>
              <select value={val} onChange={(e) => setTop10((prev) => updateSlot(prev, idx, e.target.value))} className="min-h-10 flex-1 rounded-md border border-line bg-surface-elevated px-2 text-xs text-ink">
                <option value="">— None —</option>
                {DRIVERS_2027.map((d) => <option key={d.id} value={d.id}>#{d.number} {d.name}</option>)}
              </select>
            </div>
          ))}
        </div>
        {isSprint && (
          <div className="space-y-2 border-t border-line/60 pt-2">
            <p className="text-2xs font-bold uppercase tracking-wider text-muted">Sprint Top 8</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {sprintTop8.map((val, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="w-7 shrink-0 text-xs font-bold text-muted tabular-nums">S{idx + 1}</span>
                  <select value={val} onChange={(e) => setSprintTop8((prev) => updateSlot(prev, idx, e.target.value))} className="min-h-10 flex-1 rounded-md border border-line bg-surface-elevated px-2 text-xs text-ink">
                    <option value="">— None —</option>
                    {DRIVERS_2027.map((d) => <option key={d.id} value={d.id}>#{d.number} {d.name}</option>)}
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="space-y-2 border-t border-line/60 pt-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-2xs font-bold uppercase tracking-wider text-muted">{t('admin.dnfTitle', lang)}</p>
            <span className={`rounded-full px-2 py-0.5 text-2xs font-bold tabular-nums ${dnfIds.length > 0 ? 'bg-f1red text-white' : 'bg-surface-elevated text-muted'}`}>
              {dnfIds.length} {t('admin.dnfSelected', lang)}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-muted">{t('admin.dnfDesc', lang)}</p>
          <div className="flex flex-wrap gap-1.5">
            {DRIVERS_2027.map((d) => {
              const active = dnfIds.includes(d.id)
              return (
                <button
                  key={d.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleDnf(d.id)}
                  className={`press min-h-11 rounded-full border px-3 text-xs font-semibold ${
                    active
                      ? 'border-f1red bg-f1red text-white shadow-sm'
                      : 'border-line bg-surface-elevated text-muted'
                  }`}
                >
                  {active ? '✓ ' : ''}{d.name.split(' ').slice(-1)[0]}
                </button>
              )
            })}
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm font-semibold text-ink">
          <input type="checkbox" checked={finalize} onChange={(e) => setFinalize(e.target.checked)} className="h-4 w-4 accent-f1red" />
          Finalize results (visible to all players)
        </label>
        <button type="button" disabled={busy} onClick={() => { void handleSaveResults() }} className="press tap-target btn-primary w-full px-4">
          {t('admin.saveResults', lang)}
        </button>
      </AccordionCard>

      {/* 6. Player Manager */}
      <AccordionCard
        title={t('admin.membersTitle', lang)}
        desc={t('admin.membersDesc', lang)}
        badge={`${members.length} ${t('admin.playersBadge', lang)}`}
        open={openId === 'members'}
        onToggle={() => setOpenId(openId === 'members' ? null : 'members')}
      >
        {members.length === 0 ? (
          <p className="text-sm text-muted">No players found yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {members.map((m) => {
              const isSelf = m.user_id === currentUserId
              return (
                <li key={m.user_id} className="space-y-2 py-2.5">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={renameDrafts[m.user_id] ?? ''}
                      onChange={(e) => setRenameDrafts((prev) => ({ ...prev, [m.user_id]: e.target.value }))}
                      className="min-h-9 flex-1 rounded-md border border-line bg-surface-elevated px-2.5 text-xs font-semibold text-ink"
                      aria-label={`Display name for ${m.display_name ?? m.user_id}`}
                    />
                    <button type="button" disabled={busy} onClick={() => { void handleRename(m) }} className="press min-h-9 rounded-md border border-line bg-surface-raised px-2.5 text-xs font-semibold text-ink">
                      Save
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-2xs">
                    <span className="uppercase tracking-wider text-muted">
                      {m.role} {isSelf ? '(you)' : ''}
                    </span>
                    <div className="flex gap-2">
                      <button type="button" disabled={busy} onClick={() => { void handleToggleRole(m) }} className="press min-h-8 rounded-md border border-line bg-surface-elevated px-2.5 font-semibold text-ink">
                        {m.role === 'admin' ? t('admin.demote', lang) : t('admin.makeAdmin', lang)}
                      </button>
                      {!isSelf && (
                        <button type="button" disabled={busy} onClick={() => { void handleRemoveMember(m) }} className="press min-h-8 rounded-md border border-danger/40 px-2.5 font-semibold text-danger">
                          {t('admin.remove', lang)}
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </AccordionCard>

      {/* 7. Audit Log */}
      <AccordionCard
        title={t('admin.auditTitle', lang)}
        desc={t('admin.auditDesc', lang)}
        badge={`${audit.length}`}
        open={openId === 'audit'}
        onToggle={() => setOpenId(openId === 'audit' ? null : 'audit')}
      >
        {audit.length === 0 ? (
          <p className="text-sm text-muted">{t('admin.noAudit', lang)}</p>
        ) : (
          <ul className="space-y-1.5 text-xs text-muted">
            {audit.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-2 border-b border-line/60 pb-1.5 last:border-0">
                <span className="truncate font-semibold text-ink">{a.action}</span>
                <span className="shrink-0">{a.target ?? ''}</span>
              </li>
            ))}
          </ul>
        )}
      </AccordionCard>
    </div>
  )
}
