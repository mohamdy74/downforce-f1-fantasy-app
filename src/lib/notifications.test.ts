// Arena M-05 — reminders: intent is stored always; the notification
// is scheduled only when a confirmed race time exists (none do yet —
// official 2027 session times are unpublished), and cancelled on toggle-off.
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
} from './notifications'

const R1 = RACES_2027[0]!

describe('confirmedRaceStart (M-05)', () => {
  it('is null while session times are unpublished', () => {
    expect(confirmedRaceStart(R1)).toBeNull()
  })

  it('returns the confirmed start once raceStartUtc is set', () => {
    expect(confirmedRaceStart({ ...R1, raceStartUtc: '2027-03-14T15:00:00Z' })).toEqual(
      new Date('2027-03-14T15:00:00Z'),
    )
  })

  it('is null for a malformed raceStartUtc', () => {
    expect(confirmedRaceStart({ ...R1, raceStartUtc: 'not-a-date' })).toBeNull()
  })
})

describe('toggleReminder (M-05)', () => {
  it('stores the intent but schedules nothing without a confirmed time', async () => {
    expect(await toggleReminder(R1)).toBe('pending')
    expect(store.reminders()).toEqual(['1'])
    expect(schedule).not.toHaveBeenCalled()
    expect(reminderStatus(R1)).toBe('pending')
  })

  it('schedules 60 minutes before the confirmed start when permission is granted', async () => {
    const race = { ...R1, raceStartUtc: '2027-03-14T15:00:00Z' }
    expect(await toggleReminder(race)).toBe('scheduled')
    expect(schedule).toHaveBeenCalledWith({
      notifications: [
        {
          id: 1,
          title: 'Downforce — Bahrain Grand Prix starts in 1 hour',
          body: 'Your picks lock when the race starts.',
          schedule: { at: new Date('2027-03-14T14:00:00Z') },
        },
      ],
    })
    expect(isReminderScheduled(1)).toBe(true)
    expect(reminderStatus(race)).toBe('scheduled')
  })

  it('stays pending when permission is denied (and never re-prompts)', async () => {
    checkPermissions.mockResolvedValue({ display: 'denied' })
    const race = { ...R1, raceStartUtc: '2027-03-14T15:00:00Z' }
    expect(await toggleReminder(race)).toBe('pending')
    expect(requestPermissions).not.toHaveBeenCalled()
    expect(schedule).not.toHaveBeenCalled()
    expect(store.reminders()).toEqual(['1'])
  })

  it('never schedules a reminder whose fire time already passed', async () => {
    const race = { ...R1, raceStartUtc: '2026-12-07T11:00:00Z' }
    expect(await toggleReminder(race)).toBe('pending')
    expect(schedule).not.toHaveBeenCalled()
  })

  it('turning off removes the intent and cancels the scheduled notification', async () => {
    const race = { ...R1, raceStartUtc: '2027-03-14T15:00:00Z' }
    await toggleReminder(race)
    expect(await toggleReminder(race)).toBe('off')
    expect(store.reminders()).toEqual([])
    expect(cancel).toHaveBeenCalledWith({ notifications: [{ id: 1 }] })
    expect(isReminderScheduled(1)).toBe(false)
    expect(reminderStatus(race)).toBe('off')
  })
})
