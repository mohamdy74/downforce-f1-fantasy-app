// Arena M-05 — reminders: intent is stored always; the notification
// fires 1h before the official race start, cancelled on toggle-off.
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => true },
}))

const schedule = vi.fn()
const cancel = vi.fn()
const checkPermissions = vi.fn()
const requestPermissions = vi.fn()
vi.mock('@capacitor/local-notifications', () => ({
  LocalNotifications: {
    checkPermissions: (...args: unknown[]) => checkPermissions(...args),
    requestPermissions: (...args: unknown[]) => requestPermissions(...args),
    schedule: (...args: unknown[]) => schedule(...args),
    cancel: (...args: unknown[]) => cancel(...args),
  },
}))

function installStubs() {
  const data = new Map<string, string>()
  const storage = {
    getItem: (k: string) => (data.has(k) ? data.get(k)! : null),
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
    clear: () => void data.clear(),
    key: (i: number) => [...data.keys()][i] ?? null,
    get length() {
      return data.size
    },
  }
  vi.stubGlobal('localStorage', storage)
  vi.stubGlobal('window', new (class { dispatchEvent() { return true } })())
  return data
}

beforeEach(() => {
  installStubs()
  vi.clearAllMocks()
  checkPermissions.mockResolvedValue({ display: 'granted' })
  requestPermissions.mockResolvedValue({ display: 'granted' })
  schedule.mockResolvedValue(undefined)
  cancel.mockResolvedValue(undefined)
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-07T12:00:00Z'))
})

import { RACES_2027 } from '../data/season2027'
import { store } from './store'
import {
  confirmedRaceStart,
  isReminderScheduled,
  reminderStatus,
  toggleReminder,
  cancelSessionReminder,
} from './notifications'

const R1 = RACES_2027[0]!

const withRaceStart = (iso: string) => ({
  ...R1,
  sessions: R1.sessions.map((x) => (x.key === 'race' ? { ...x, startUtc: iso } : x)),
})

describe('confirmedRaceStart (M-05)', () => {
  it('returns the official Bahrain race start from the data', () => {
    expect(confirmedRaceStart(R1)).toEqual(new Date('2027-03-14T15:00:00Z'))
  })

  it('is null for a malformed session start', () => {
    expect(confirmedRaceStart(withRaceStart('not-a-date'))).toBeNull()
  })
})

describe('toggleReminder (M-05)', () => {
  it('schedules straight from the official data time', async () => {
    expect(await toggleReminder(R1)).toBe('scheduled')
    expect(store.reminders()).toEqual(['1'])
    expect(schedule).toHaveBeenCalled()
    expect(reminderStatus(R1)).toBe('scheduled')
  })

  it('schedules session alerts before the confirmed starts (v13)', async () => {
    const race = withRaceStart('2027-03-14T15:00:00Z')
    expect(await toggleReminder(race)).toBe('scheduled')
    const items = schedule.mock.calls[0][0].notifications
    // GP T-60 + T-30, Pole/Sprint Pole/Sprint T-45 (Bahrain is a sprint round)
    expect(items.map((x: { id: number }) => x.id)).toEqual([11, 12, 13, 14, 15])
    expect(items[0].schedule.at).toEqual(new Date('2027-03-14T14:00:00Z'))
    expect(items[1].schedule.at).toEqual(new Date('2027-03-14T14:30:00Z'))
    expect(items.every((x: { schedule: { allowWhileIdle: boolean } }) => x.schedule.allowWhileIdle)).toBe(true)
    expect(isReminderScheduled(1)).toBe(true)
    expect(reminderStatus(race)).toBe('scheduled')
  })

  it('cancelSessionReminder cancels only that session slots', async () => {
    await cancelSessionReminder(1, 'gp')
    expect(cancel).toHaveBeenCalledWith({ notifications: [{ id: 11 }, { id: 12 }] })
    await cancelSessionReminder(1, 'pole')
    expect(cancel).toHaveBeenCalledWith({ notifications: [{ id: 13 }] })
  })

  it('stays pending when permission is denied (and never re-prompts)', async () => {
    checkPermissions.mockResolvedValue({ display: 'denied' })
    const race = withRaceStart('2027-03-14T15:00:00Z')
    expect(await toggleReminder(race)).toBe('pending')
    expect(requestPermissions).not.toHaveBeenCalled()
    expect(schedule).not.toHaveBeenCalled()
    expect(store.reminders()).toEqual(['1'])
  })

  it('never schedules a reminder whose fire time already passed', async () => {
    const race = { ...R1, sessions: R1.sessions.map((x) => ({ ...x, startUtc: '2026-12-07T11:00:00Z' })) }
    expect(await toggleReminder(race)).toBe('pending')
    expect(schedule).not.toHaveBeenCalled()
  })

  it('turning off removes the intent and cancels the scheduled notification', async () => {
    const race = withRaceStart('2027-03-14T15:00:00Z')
    await toggleReminder(race)
    expect(await toggleReminder(race)).toBe('off')
    expect(store.reminders()).toEqual([])
    expect(cancel).toHaveBeenCalledWith({ notifications: [{ id: 1 }, { id: 11 }, { id: 12 }, { id: 13 }, { id: 14 }, { id: 15 }] })
    expect(isReminderScheduled(1)).toBe(false)
    expect(reminderStatus(race)).toBe('off')
  })
})
