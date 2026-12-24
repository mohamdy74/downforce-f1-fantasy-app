// DOWNFORCE results auto-sync — Supabase Edge Function (Deno).
//
// Ports the 2026 website pipeline, cleaned up:
//   Jolpica/Ergast = official source (results + sprint).
//   OpenF1 = fast provisional fallback when the official result has
//     not landed yet (race day .. +4 days); a complete provisional
//     field finalizes immediately so points show right after the
//     race (user priority), then the official sync overwrites and
//     recomputes. Pole/FL/sprint are enriched from OpenF1 sessions.
//   F1 Live Timing / ESPN live fallbacks are deliberately phase 2:
//     fragile feeds, and Jolpica + OpenF1 cover final scoring.
// Triggers: app-open invoke (throttled server-side by claim_sync,
// 2 min), pg_cron + pg_net every 10 min, steward force with the
// x-sync-secret header. Service-role key lives in Edge Function
// secrets only — never in the app.
//
// Deploy (owner step): supabase functions deploy sync-results
// Secrets: SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are injected by
// Supabase; set SYNC_SECRET for steward force syncs.

import { createClient } from 'jsr:@supabase/supabase-js@2'

const SEASON = 2027
const CORRECTION_WINDOW_DAYS = 21 // re-fetch recent finalized rounds
const FALLBACK_WINDOW_DAYS = 4 // OpenF1 provisional window after race day
const FETCH_TIMEOUT_MS = 12_000
const EXPECTED_GRID_SIZE = 22 // 11 teams × 2 drivers in 2027 (incl. Cadillac)

interface RaceRow {
  round: number
  race_date: string
  sprint: boolean
  results_finalized: boolean
  /** Official race start (UTC) — the race lock. Null only if a
      round ever lacks a confirmed time again. */
  race_lock_at: string | null
}

interface ResultRow {
  race_round: number
  driver_id: string
  position: number | null
  finished: boolean
  pole: boolean
  fastest_lap: boolean
  sprint_position: number | null
  sprint_pole: boolean
  source: string
  provisional: boolean
  fetched_at: string
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function constantTimeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder()
  const ab = enc.encode(a)
  const bb = enc.encode(b)
  if (ab.length !== bb.length) return false
  let diff = 0
  for (let i = 0; i < ab.length; i++) diff |= ab[i] ^ bb[i]
  return diff === 0
}

async function fetchJson(url: string): Promise<unknown> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
    if (!res.ok) throw new Error(`GET ${url} -> ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function jolpicaRows(
  round: number,
  results: any[],
  sprintResults: any[],
  byJolpicaId: Map<string, string>,
  errors: string[],
): ResultRow[] {
  const sprintByDriver = new Map<string, any>()
  for (const r of sprintResults) sprintByDriver.set(r.Driver?.driverId, r)
  const rows: ResultRow[] = []
  for (const r of results) {
    const driverId = byJolpicaId.get(r.Driver?.driverId)
    if (!driverId) {
      errors.push(`round ${round}: unknown Jolpica driver ${r.Driver?.driverId}`)
      continue
    }
    const sprint = sprintByDriver.get(r.Driver?.driverId)
    const classified = /^\d+$/.test(String(r.positionText ?? ''))
    rows.push({
      race_round: round,
      driver_id: driverId,
      position: classified ? Number(r.position) : null,
      finished: /^Finished|^\+\d+ Laps?$/.test(String(r.status ?? '')),
      // Known 2026 flaw kept visible: grid P1 is not always the
      // qualifying winner after grid penalties. No better free
      // source yet; steward can override a score row.
      pole: Number(r.grid) === 1,
      fastest_lap: Number(r.FastestLap?.rank) === 1,
      sprint_position: sprint && /^\d+$/.test(String(sprint.positionText ?? ''))
        ? Number(sprint.position)
        : null,
      sprint_pole: sprint ? Number(sprint.grid) === 1 : false,
      source: 'jolpica',
      provisional: false,
      fetched_at: new Date().toISOString(),
    })
  }
  return rows
}

async function openF1Rows(
  round: number,
  raceStartMs: number,
  byNumber: Map<number, string>,
  errors: string[],
): Promise<ResultRow[]> {
  const sessions = (await fetchJson(
    `https://api.openf1.org/v1/sessions?year=${SEASON}&session_name=Race`,
  )) as any[]
  // Match the race session by its official start instant, not the
  // calendar date: Las Vegas starts Sat 20:00 local = Sun 04:00Z,
  // so a date-prefix match on race_date never finds it.
  const session = sessions.find((s) => {
    const t = new Date(String(s.date_start ?? '')).getTime()
    return Number.isFinite(t) && Math.abs(t - raceStartMs) <= 2 * 3600_000
  })
  if (!session) return []
  const results = (await fetchJson(
    `https://api.openf1.org/v1/session_result?session_key=${session.session_key}`,
  )) as any[]
  // Enrichment (best-effort): pole from qualifying, fastest lap from
  // race laps, sprint result + sprint pole from the sprint sessions —
  // so provisional points are as complete as possible immediately.
  const allSessions = (await fetchJson(
    `https://api.openf1.org/v1/sessions?year=${SEASON}`,
  ).catch(() => [])) as any[]
  const nearRace = (s: any) => {
    const t = new Date(String(s.date_start ?? '')).getTime()
    return Number.isFinite(t) && t <= raceStartMs + 86_400_000 && t >= raceStartMs - 3 * 86_400_000
  }
  const sessionResult = async (name: string) => {
    const s = allSessions.filter((x) => x.session_name === name && nearRace(x))
      .sort((x, y) => String(y.date_start).localeCompare(String(x.date_start)))[0]
    if (!s) return []
    return (await fetchJson(
      `https://api.openf1.org/v1/session_result?session_key=${s.session_key}`,
    ).catch(() => [])) as any[]
  }
  const [quali, sprintQuali, sprint] = await Promise.all([
    sessionResult('Qualifying'),
    sessionResult('Sprint Qualifying'),
    sessionResult('Sprint'),
  ])
  const poleNumber = Number(quali.find((r) => Number(r.position) === 1)?.driver_number)
  const sprintPoleNumber = Number(sprintQuali.find((r) => Number(r.position) === 1)?.driver_number)
  const sprintPos = new Map<number, number>()
  for (const r of sprint) {
    if (!r.dnf && !r.dns && !r.dsq && r.position != null) {
      sprintPos.set(Number(r.driver_number), Number(r.position))
    }
  }
  let fastestNumber = NaN
  const laps = (await fetchJson(
    `https://api.openf1.org/v1/laps?session_key=${session.session_key}`,
  ).catch(() => [])) as any[]
  let bestLap = Infinity
  for (const lap of laps) {
    const t = Number(lap.lap_duration)
    if (Number.isFinite(t) && t > 0 && t < bestLap) {
      bestLap = t
      fastestNumber = Number(lap.driver_number)
    }
  }

  const rows: ResultRow[] = []
  for (const r of results) {
    const driverId = byNumber.get(Number(r.driver_number))
    if (!driverId) {
      errors.push(`round ${round}: unknown OpenF1 driver number ${r.driver_number}`)
      continue
    }
    const finished = !r.dnf && !r.dns && !r.dsq
    rows.push({
      race_round: round,
      driver_id: driverId,
      position: finished && r.position != null ? Number(r.position) : null,
      finished,
      pole: Number(r.driver_number) === poleNumber,
      fastest_lap: Number(r.driver_number) === fastestNumber,
      sprint_position: sprintPos.get(Number(r.driver_number)) ?? null,
      sprint_pole: Number(r.driver_number) === sprintPoleNumber,
      source: 'openf1',
      provisional: true,
      fetched_at: new Date().toISOString(),
    })
  }
  return rows
}
/* eslint-enable @typescript-eslint/no-explicit-any */

Deno.serve(async (req: Request) => {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  )
  const body = await req.json().catch(() => ({}))
  const force = body?.force === true
  if (force) {
    const expectedSecret = Deno.env.get('SYNC_SECRET') ?? ''
    const providedSecret = req.headers.get('x-sync-secret') ?? ''
    if (!expectedSecret || !constantTimeEqual(providedSecret, expectedSecret)) {
      return json({ error: 'force sync requires the sync secret' }, 401)
    }
  }

  const { data: claimed, error: claimError } = await supabase.rpc('claim_sync', { p_force: force })
  if (claimError) return json({ error: claimError.message }, 500)
  if (!claimed) return json({ skipped: true, reason: 'throttled (2 min)' })

  const errors: string[] = []
  const synced: { round: number; source: string; finalized: boolean }[] = []
  try {
    const today = new Date()
    const todayIso = today.toISOString().slice(0, 10)
    const { data: races, error: racesError } = await supabase
      .from('races_2027')
      .select('round, race_date, sprint, results_finalized, race_lock_at')
      .lte('race_date', todayIso)
      .order('round')
    if (racesError) throw new Error(racesError.message)

    const { data: drivers, error: driversError } = await supabase
      .from('drivers_2027')
      .select('id, number, jolpica_id')
    if (driversError) throw new Error(driversError.message)
    const byJolpicaId = new Map<string, string>()
    const byNumber = new Map<number, string>()
    for (const d of drivers ?? []) {
      if (d.jolpica_id) byJolpicaId.set(d.jolpica_id, d.id)
      byNumber.set(d.number, d.id)
    }
    const expectedFieldSize = byNumber.size > 0 ? byNumber.size : EXPECTED_GRID_SIZE

    const targets = ((races ?? []) as RaceRow[]).filter((race) => {
      // Never sync before lights out: race_date is circuit-local, so
      // Las Vegas (Sat local / Sun 04:00Z) would otherwise be a
      // target on Saturday UTC, hours before the race.
      const startMs = race.race_lock_at ? new Date(race.race_lock_at).getTime() : NaN
      if (Number.isFinite(startMs) && today.getTime() < startMs) return false
      if (!race.results_finalized) return true
      const ageDays = (today.getTime() - new Date(`${race.race_date}T00:00:00Z`).getTime()) / 86_400_000
      return ageDays <= CORRECTION_WINDOW_DAYS
    })

    for (const race of targets) {
      // Official first: Jolpica results (+ sprint in parallel).
      const base = `https://api.jolpi.ca/ergast/f1/${SEASON}/${race.round}`
      const [resultsJson, sprintJson] = await Promise.all([
        fetchJson(`${base}/results.json?limit=100`).catch((e) => {
          errors.push(`round ${race.round}: ${e.message}`)
          return null
        }),
        race.sprint
          ? fetchJson(`${base}/sprint.json?limit=100`).catch((e) => {
              errors.push(`round ${race.round} sprint: ${e.message}`)
              return null
            })
          : Promise.resolve(null),
      ])
      /* eslint-disable @typescript-eslint/no-explicit-any */
      const official = (resultsJson as any)?.MRData?.RaceTable?.Races?.[0]?.Results ?? []
      const sprintResults = (sprintJson as any)?.MRData?.RaceTable?.Races?.[0]?.SprintResults ?? []
      /* eslint-enable @typescript-eslint/no-explicit-any */

      if (official.length >= expectedFieldSize) {
        const rows = jolpicaRows(race.round, official, sprintResults, byJolpicaId, errors)
        const { error } = await supabase
          .from('results')
          .upsert(rows, { onConflict: 'race_round,driver_id' })
        if (error) throw new Error(`round ${race.round} upsert: ${error.message}`)
        const { error: scoreError } = await supabase.rpc('compute_round_scores', {
          p_round: race.round,
          p_allow_provisional: false,
        })
        if (scoreError) throw new Error(`round ${race.round} scoring: ${scoreError.message}`)
        const { error: finError } = await supabase
          .from('races_2027')
          .update({ results_finalized: true, results_finalized_at: new Date().toISOString() })
          .eq('round', race.round)
        if (finError) throw new Error(`round ${race.round} finalize: ${finError.message}`)
        synced.push({ round: race.round, source: 'jolpica', finalized: true })
        continue
      }

      // Fast fallback: OpenF1 provisional inside the race-week window.
      const raceStartMs = race.race_lock_at
        ? new Date(race.race_lock_at).getTime()
        : new Date(`${race.race_date}T00:00:00Z`).getTime()
      const ageDays = (today.getTime() - raceStartMs) / 86_400_000
      if (!race.results_finalized && ageDays >= 0 && ageDays <= FALLBACK_WINDOW_DAYS) {
        const rows = await openF1Rows(race.round, raceStartMs, byNumber, errors)
          .catch((e) => {
            errors.push(`round ${race.round} openf1: ${e.message}`)
            return [] as ResultRow[]
          })
        if (rows.length >= 10) {
          const { error } = await supabase
            .from('results')
            .upsert(rows, { onConflict: 'race_round,driver_id' })
          if (error) throw new Error(`round ${race.round} provisional upsert: ${error.message}`)
          const { error: scoreError } = await supabase.rpc('compute_round_scores', {
            p_round: race.round,
            p_allow_provisional: true,
          })
          if (scoreError) throw new Error(`round ${race.round} provisional scoring: ${scoreError.message}`)
          // Immediacy first (user priority 2026-12-21): a complete
          // provisional field finalizes the round NOW so points show
          // right after the race; the official Jolpica sync later
          // overwrites the same rows and recomputes (correction
          // window), so provisional numbers self-correct.
          let finalized = false
          if (rows.length >= expectedFieldSize) {
            const { error: finError } = await supabase
              .from('races_2027')
              .update({ results_finalized: true, results_finalized_at: new Date().toISOString() })
              .eq('round', race.round)
            if (finError) throw new Error(`round ${race.round} provisional finalize: ${finError.message}`)
            finalized = true
          }
          synced.push({ round: race.round, source: 'openf1', finalized })
        }
      }
    }

    await supabase.rpc('finish_sync', {
      p_status: errors.length > 0 ? 'partial' : 'ok',
      p_error: errors.length > 0 ? errors.join('; ') : null,
    })
    return json({ synced, errors })
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e)
    await supabase.rpc('finish_sync', { p_status: 'error', p_error: message })
    return json({ error: message, synced, errors }, 500)
  }
})
