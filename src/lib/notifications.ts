// Race & session reminders: real native Android local notifications via
// @capacitor/local-notifications using the Schedule-and-Cancel pattern,
// fired before the official session starts (season data, FIA/F1 times
// published 2026-12-09).
//
// How it works (no server / no wake-lock JS needed):
//   * Grand Prix (Top 10, -15 penalty): BOTH T-60m and T-30m urgent
//     last-call alerts with allowWhileIdle: true.
//   * Qualifying (Pole), Sprint Qualifying (Sprint Pole), Sprint
//     (Top 8): ONE T-45m alert each (avoids notification spam).
//   * The instant the user saves a session's pick in PredictScreen,
//     cancelSessionReminder() cancels that session's pending alerts so
//     they are never nagged after submitting; already-saved sessions
//     are skipped at schedule time too.
// Intent is stored (store.toggleReminder); scheduling needs the
// notification permission. Intents saved before the times existed
// are reconciled on app start (reconcileReminders).
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { sessionStartMs, type Race2027, type SessionKey } from '../data/season2027'
import { store } from './store'

export type ReminderStatus = 'off' | 'pending' | 'scheduled'
export type ReminderSession = 'gp' | 'pole' | 'sprintPole' | 'sprint'

const SCHEDULED_KEY = 'downforce:reminders-scheduled'

/** Deterministic, non-overlapping notification IDs per round.
    (The pre-v13 single race alert used id = round; cancelAllForRound
    still clears it.) */
function notifId(round: number, slot: 1 | 2 | 3 | 4 | 5): number {
  return round * 10 + slot
}

const SESSION_SLOTS: Record<ReminderSession, (1 | 2 | 3 | 4 | 5)[]> = {
  gp: [1, 2], // T-60m + T-30m last call
  pole: [3], // T-45m Qualifying
  sprintPole: [4], // T-45m Sprint Qualifying
  sprint: [5], // T-45m Sprint
}

/** Confirmed race start (UTC) from the official session data. */
export function confirmedRaceStart(race: Race2027): Date | null {
  const ms = race.sessions ? sessionStartMs(race, 'race') : null
  return ms === null ? null : new Date(ms)
}

function loadScheduled(): string[] {
  try {
    const raw = localStorage.getItem(SCHEDULED_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.every((x) => typeof x === 'string') ? parsed : []
  } catch {
    return []
  }
}

function saveScheduled(list: string[]): void {
  try {
    localStorage.setItem(SCHEDULED_KEY, JSON.stringify(list))
  } catch {
    // storage full / private mode — the scheduled record just won't persist
  }
}

export function isReminderScheduled(round: number): boolean {
  return loadScheduled().includes(String(round))
}

/** Reminder state for a round: intent on + scheduled, intent on
    but not scheduled (permission), or off. */
export function reminderStatus(race: Race2027): ReminderStatus {
  const on = store.reminders().includes(String(race.round))
  if (!on) return 'off'
  if (isReminderScheduled(race.round)) return 'scheduled'
  return 'pending'
}

/** POST_NOTIFICATIONS (Android 13+) — requested on first tap only,
    when the system state is still 'prompt'. A 'denied' answer is
    respected (the system won't show the prompt again). */
async function ensurePermission(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false
  try {
    const { display } = await LocalNotifications.checkPermissions()
    if (display === 'granted') return true
    if (display === 'denied') return false
    const req = await LocalNotifications.requestPermissions()
    return req.display === 'granted'
  } catch {
    return false
  }
}

function isPickSaved(round: number, session: ReminderSession): boolean {
  const gp = store.gpPick(round)
  const sp = store.sprintPick(round)
  switch (session) {
    case 'gp':
      return Boolean(gp && gp.top10.length === 10)
    case 'pole':
      return Boolean(gp?.pole)
    case 'sprintPole':
      return Boolean(sp?.pole)
    case 'sprint':
      return Boolean(sp && sp.top8.length === 8)
  }
}

/** Build all future unsaved-session notifications for a race weekend,
    from the official session starts in the season data. */
function buildNotificationsForRace(race: Race2027) {
  const now = Date.now()
  const items: {
    id: number
    title: string
    body: string
    schedule: { at: Date; allowWhileIdle: boolean }
    extra: { round: number; session: ReminderSession }
  }[] = []

  const add = (
    slot: 1 | 2 | 3 | 4 | 5,
    session: ReminderSession,
    key: SessionKey,
    minutesBefore: number,
    title: string,
    body: string,
  ) => {
    const startMs = race.sessions ? sessionStartMs(race, key) : null
    if (startMs === null) return
    const at = new Date(startMs - minutesBefore * 60_000)
    if (at.getTime() <= now) return
    items.push({
      id: notifId(race.round, slot),
      title,
      body,
      schedule: { at, allowWhileIdle: true },
      extra: { round: race.round, session },
    })
  }

  if (!isPickSaved(race.round, 'gp')) {
    add(
      1,
      'gp',
      'race',
      60,
      `DOWNFORCE — ${race.shortName} GP in 1 hour`,
      'Top 10 locks when the race starts. Save your picks now.',
    )
    add(
      2,
      'gp',
      'race',
      30,
      `Last call — ${race.shortName} GP in 30 min`,
      'No Top 10 saved yet. Missing lock costs −15 points.',
    )
  }
  if (!isPickSaved(race.round, 'pole')) {
    add(
      3,
      'pole',
      'qualifying',
      45,
      `DOWNFORCE — ${race.shortName} Qualifying in 45 min`,
      'Pole pick locks when qualifying starts.',
    )
  }
  if (race.sprint) {
    if (!isPickSaved(race.round, 'sprintPole')) {
      add(
        4,
        'sprintPole',
        'sprintQualifying',
        45,
        `DOWNFORCE — ${race.shortName} Sprint Quali in 45 min`,
        'Sprint pole pick locks when SQ starts.',
      )
    }
    if (!isPickSaved(race.round, 'sprint')) {
      add(
        5,
        'sprint',
        'sprint',
        45,
        `DOWNFORCE — ${race.shortName} Sprint in 45 min`,
        'Sprint Top 8 locks when the sprint starts.',
      )
    }
  }
  return items
}

async function scheduleFor(race: Race2027): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false
  const notifications = buildNotificationsForRace(race)
  if (notifications.length === 0) return false
  try {
    await LocalNotifications.schedule({ notifications })
    return true
  } catch {
    return false
  }
}

async function cancelAllForRound(round: number): Promise<void> {
  if (!Capacitor.isNativePlatform()) return
  const ids = [round, notifId(round, 1), notifId(round, 2), notifId(round, 3), notifId(round, 4), notifId(round, 5)]
  try {
    await LocalNotifications.cancel({ notifications: ids.map((id) => ({ id })) })
  } catch {
    // Nothing scheduled — safe to ignore.
  }
}

/** Schedule-and-Cancel hook: called right after saving a session pick. */
export async function cancelSessionReminder(round: number, session: ReminderSession): Promise<void> {
  if (!Capacitor.isNativePlatform()) return
  const slots = SESSION_SLOTS[session]
  try {
    await LocalNotifications.cancel({
      notifications: slots.map((slot) => ({ id: notifId(round, slot) })),
    })
  } catch {
    // Ignore when not scheduled or plugin unavailable.
  }
}

/** Toggle a round's reminder. Turning on stores the intent, requests
    the notification permission on first tap, and schedules the
    session alerts. Turning off cancels any scheduled notifications. */
export async function toggleReminder(race: Race2027): Promise<ReminderStatus> {
  const currentlyOn = store.reminders().includes(String(race.round))
  if (currentlyOn) {
    store.toggleReminder(race.round)
    await cancelAllForRound(race.round)
    saveScheduled(loadScheduled().filter((x) => x !== String(race.round)))
    return 'off'
  }
  store.toggleReminder(race.round)
  const permitted = await ensurePermission()
  if (permitted) {
    const ok = await scheduleFor(race)
    if (ok) {
      const next = new Set(loadScheduled())
      next.add(String(race.round))
      saveScheduled([...next])
      return 'scheduled'
    }
  }
  return 'pending'
}

/** Schedule any stored reminder intent that is not scheduled yet
    (e.g. saved while session times were still TBD). Permission is
    only CHECKED here, never requested — no prompt on app start. */
export async function reconcileReminders(races: Race2027[]): Promise<void> {
  if (!Capacitor.isNativePlatform()) return
  const intents = store.reminders()
  if (intents.length === 0) return
  try {
    const { display } = await LocalNotifications.checkPermissions()
    if (display !== 'granted') return
  } catch {
    return
  }
  const scheduled = loadScheduled()
  let changed = false
  for (const race of races) {
    const id = String(race.round)
    if (!intents.includes(id) || scheduled.includes(id)) continue
    if (await scheduleFor(race)) {
      scheduled.push(id)
      changed = true
    }
  }
  if (changed) saveScheduled(scheduled)
}

// Global reminders switch + Smart Rolling Window (upcoming N rounds).
// Avoids toggling 24 individual bells / flooding AlarmManager.
const GLOBAL_REMINDERS_KEY = 'downforce:reminders-global'

export type GlobalRemindersChoice = 'on' | 'off' | 'unset'

export function getGlobalRemindersChoice(): GlobalRemindersChoice {
  try {
    const v = localStorage.getItem(GLOBAL_REMINDERS_KEY)
    if (v === 'on' || v === 'off') return v
  } catch { /* ignore storage errors */ }
  return 'unset'
}

export function setGlobalRemindersChoice(choice: 'on' | 'off'): void {
  try { localStorage.setItem(GLOBAL_REMINDERS_KEY, choice) } catch { /* ignore */ }
}

/** Schedule reminders for the next `windowSize` upcoming rounds (official session times). */
export async function syncUpcomingReminders(races: Race2027[], windowSize = 3): Promise<number> {
  if (getGlobalRemindersChoice() !== 'on') return 0
  if (!Capacitor.isNativePlatform()) return 0
  const now = Date.now()
  const upcoming = races
    .map((r) => ({ r, ms: r.sessions ? sessionStartMs(r, 'race') : null }))
    .filter((x): x is { r: Race2027; ms: number } => x.ms !== null && x.ms > now)
    .sort((a, b) => a.ms - b.ms)
    .slice(0, windowSize)
  let scheduledCount = 0
  const ids: string[] = []
  for (const { r } of upcoming) {
    if (await scheduleFor(r)) { scheduledCount += 1; ids.push(String(r.round)) }
  }
  saveScheduled(ids)
  return scheduledCount
}

/** Turn global reminders ON (permission + sync window) or OFF (cancel all). */
export async function setGlobalRemindersEnabled(enabled: boolean, races: Race2027[]): Promise<boolean> {
  setGlobalRemindersChoice(enabled ? 'on' : 'off')
  if (!enabled) {
    for (const r of races) await cancelAllForRound(r.round)
    saveScheduled([])
    return false
  }
  const permitted = await ensurePermission()
  if (permitted) await syncUpcomingReminders(races, 3)
  return permitted
}

const SLOT_TO_SESSION: Record<number, ReminderSession> = {
  1: 'gp',
  2: 'gp',
  3: 'pole',
  4: 'sprintPole',
  5: 'sprint',
}

function isReminderSession(v: unknown): v is ReminderSession {
  return v === 'gp' || v === 'pole' || v === 'sprintPole' || v === 'sprint'
}

/** Resolve { round, session } from a tapped notification. Uses `extra`
    first and falls back to decoding the deterministic id (round*10+slot)
    so already-scheduled pre-update notifications deep-link too. */
export function parseNotificationTarget(
  id: number | undefined,
  extra: unknown,
): { round: number; session: ReminderSession } | null {
  if (extra && typeof extra === 'object') {
    const rec = extra as Record<string, unknown>
    const round = typeof rec.round === 'number' ? rec.round : Number(rec.round)
    if (Number.isInteger(round) && round > 0 && isReminderSession(rec.session)) {
      return { round, session: rec.session }
    }
  }
  if (typeof id === 'number' && Number.isInteger(id) && id > 0) {
    if (id < 10) return { round: id, session: 'gp' }
    const round = Math.floor(id / 10)
    const slot = id % 10
    const session = SLOT_TO_SESSION[slot]
    if (round > 0 && session) return { round, session }
  }
  return null
}

/** Listen for notification taps (both warm-start and cold-start) and
    route directly to the matching round + session pick screen. */
export function registerNotificationTapListener(
  onTap: (round: number, session: ReminderSession) => void,
): () => void {
  if (!Capacitor.isNativePlatform()) return () => undefined
  let disposed = false
  let handle: { remove: () => Promise<void> } | null = null
  void LocalNotifications.addListener('localNotificationActionPerformed', (event) => {
    const notif = event?.notification
    const target = parseNotificationTarget(notif?.id, notif?.extra)
    if (target) onTap(target.round, target.session)
  })
    .then((h) => {
      if (disposed) {
        void h.remove()
      } else {
        handle = h
      }
    })
    .catch(() => {})
  return () => {
    disposed = true
    if (handle) {
      void handle.remove()
      handle = null
    }
  }
}
