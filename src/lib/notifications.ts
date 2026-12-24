// Race reminders (Arena M-05): real local notifications via
// @capacitor/local-notifications, fired 1h before the official
// race start (season data, FIA/F1 times published 2026-12-09).
// Intent is stored (store.toggleReminder); scheduling needs the
// notification permission. Intents saved before the times existed
// are reconciled on app start (reconcileReminders).
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { sessionStartMs, type Race2027 } from '../data/season2027'
import { store } from './store'

export type ReminderStatus = 'off' | 'pending' | 'scheduled'

const SCHEDULED_KEY = 'downforce:reminders-scheduled'
/** Fire the reminder this long before the confirmed race start. */
const REMIND_MINUTES_BEFORE = 60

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

async function scheduleFor(race: Race2027): Promise<boolean> {
  const start = confirmedRaceStart(race)
  if (!start) return false
  const at = new Date(start.getTime() - REMIND_MINUTES_BEFORE * 60_000)
  if (at.getTime() <= Date.now()) return false
  if (!Capacitor.isNativePlatform()) return false
  try {
    await LocalNotifications.schedule({
      notifications: [
        {
          id: race.round,
          title: `Downforce — ${race.gp} starts in 1 hour`,
          body: 'Your picks lock when the race starts.',
          schedule: { at },
        },
      ],
    })
    return true
  } catch {
    return false
  }
}

/** Toggle a round's reminder. Turning on stores the intent, requests
    the notification permission on first tap, and schedules 1h before
    the race start. Turning off cancels any scheduled notification. */
export async function toggleReminder(race: Race2027): Promise<ReminderStatus> {
  const currentlyOn = store.reminders().includes(String(race.round))
  if (currentlyOn) {
    store.toggleReminder(race.round)
    if (Capacitor.isNativePlatform()) {
      try {
        await LocalNotifications.cancel({ notifications: [{ id: race.round }] })
      } catch {
        // Nothing scheduled (or the cancel failed) — the intent is off either way.
      }
    }
    saveScheduled(loadScheduled().filter((x) => x !== String(race.round)))
    return 'off'
  }
  store.toggleReminder(race.round)
  const permitted = await ensurePermission()
  if (permitted) {
    const ok = await scheduleFor(race)
    if (ok) {
      saveScheduled([...loadScheduled(), String(race.round)])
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
