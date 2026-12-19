// P3A (App.tsx) — PROD-08 round picker, PROD-10 server-name
// precedence, SEC-17 pending sign-out revocation, FE-12 handler
// stability (via the pure helpers; the useCallback wiring itself is
// covered by tsc + the build — a node-env render would prove nothing
// about prop identity).
// Vitest only — no network, no live Supabase, no rendering: the App
// module import is exercised (it must load in node) and the exported
// pure helpers are tested against a stubbed localStorage.
import { beforeEach, describe, expect, it, vi } from 'vitest'

/* Minimal in-memory localStorage stub for the node env (same shape
   as the store.test.ts stub). */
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
  return data
}

let raw: Map<string, string>
beforeEach(() => {
  raw = installStubs()
  vi.useRealTimers()
})

import {
  clearPendingSignout,
  isRevocationSettled,
  loadCustomNameSetBy,
  loadPendingSignout,
  markCustomNameSetBy,
  resolvePredictRace,
  resolvePredictRoundSelection,
  roundOptionLabel,
  savePendingSignout,
  shouldApplyServerName,
} from './App'
import { RACES_2027 } from './data/season2027'

const R1 = RACES_2027[0]!
const R2 = RACES_2027[1]!

describe('PROD-08 resolvePredictRace', () => {
  it('follows the next race when nothing is picked', () => {
    expect(resolvePredictRace(R1, null)).toBe(R1)
  })

  it('returns the explicitly picked round', () => {
    expect(resolvePredictRace(R1, R2.round)).toBe(R2)
  })

  it('falls back to the next race for an unknown round', () => {
    expect(resolvePredictRace(R1, 99)).toBe(R1)
  })

  it('returns a picked past round even after the finale (no next race)', () => {
    expect(resolvePredictRace(null, R1.round)).toBe(R1)
  })

  it('returns null after the finale when nothing is picked', () => {
    expect(resolvePredictRace(null, null)).toBeNull()
  })
})

describe('resolvePredictRoundSelection (M-02)', () => {
  it('clears the explicit choice when the upcoming round is picked', () => {
    expect(resolvePredictRoundSelection(1, 1)).toBeNull()
  })

  it('keeps an explicit round otherwise', () => {
    expect(resolvePredictRoundSelection(7, 1)).toBe(7)
  })
})

describe('PROD-08 roundOptionLabel', () => {
  it('marks the next race', () => {
    expect(roundOptionLabel(R1, R1.round, '2026-12-05')).toContain('— next race')
  })

  it('marks a past round locked', () => {
    expect(roundOptionLabel(R1, null, '2027-03-15')).toContain('— locked')
  })

  it('marks a race-day round locked (lock is 00:00 UTC on race day)', () => {
    expect(roundOptionLabel(R1, null, R1.date)).toContain('— locked')
  })

  it('leaves a future non-next round plain', () => {
    expect(roundOptionLabel(R2, R1.round, '2026-12-05')).toMatch(new RegExp(`^R${R2.round} · ${R2.gp} · (Mon|Tue|Wed|Thu|Fri|Sat|Sun) \\d{1,2} [A-Z][a-z]{2}$`))
  })

  it('prefers "next race" over "locked" for the next race on its day', () => {
    expect(roundOptionLabel(R1, R1.round, R1.date)).toContain('— next race')
  })
})

describe('PROD-10 shouldApplyServerName', () => {
  const base = {
    serverName: 'ServerName',
    localNameAtStart: 'LocalName',
    localNameNow: 'LocalName',
    setBy: null as string | null,
    userId: 'user-1',
  }

  it('server wins when the local name was never explicitly set', () => {
    expect(shouldApplyServerName(base)).toBe(true)
  })

  it('server wins when the local name was set while signed out', () => {
    expect(shouldApplyServerName({ ...base, setBy: 'local' })).toBe(true)
  })

  it('server wins when the local name was set by a different user', () => {
    expect(shouldApplyServerName({ ...base, setBy: 'user-2' })).toBe(true)
  })

  it('local wins when THIS user explicitly set it on this device', () => {
    expect(shouldApplyServerName({ ...base, setBy: 'user-1' })).toBe(false)
  })

  it('never clobbers a name saved locally while the fetch was in flight', () => {
    expect(shouldApplyServerName({ ...base, localNameNow: 'JustSaved' })).toBe(false)
  })

  it('does nothing when the server has no name', () => {
    expect(shouldApplyServerName({ ...base, serverName: null })).toBe(false)
    expect(shouldApplyServerName({ ...base, serverName: '' })).toBe(false)
  })
})

describe('PROD-10 custom-name flag storage', () => {
  it('round-trips the user id that set the name', () => {
    markCustomNameSetBy('user-1')
    expect(loadCustomNameSetBy()).toBe('user-1')
    expect(raw.get('downforce:display-name-set-by')).toBe('user-1')
  })

  it('records a signed-out save as "local", not as a user id', () => {
    markCustomNameSetBy(null)
    expect(loadCustomNameSetBy()).toBe('local')
  })

  it('returns null when nothing was ever set', () => {
    expect(loadCustomNameSetBy()).toBeNull()
  })
})

describe('SEC-17 pending sign-out revocation', () => {
  it('round-trips the pending record', () => {
    savePendingSignout({ userId: 'user-1', accessToken: 'tok-1' })
    expect(loadPendingSignout()).toEqual({ userId: 'user-1', accessToken: 'tok-1' })
  })

  it('returns null when nothing is pending', () => {
    expect(loadPendingSignout()).toBeNull()
  })

  it('clears the record', () => {
    savePendingSignout({ userId: 'user-1', accessToken: 'tok-1' })
    clearPendingSignout()
    expect(loadPendingSignout()).toBeNull()
    expect(raw.has('downforce:pending-signout-revoke')).toBe(false)
  })

  it('rejects corrupt JSON instead of crashing (QA-01 lesson)', () => {
    raw.set('downforce:pending-signout-revoke', '{corrupt')
    expect(loadPendingSignout()).toBeNull()
  })

  it('rejects valid JSON with the wrong shape', () => {
    raw.set('downforce:pending-signout-revoke', JSON.stringify({ userId: 'user-1' }))
    expect(loadPendingSignout()).toBeNull()
    raw.set('downforce:pending-signout-revoke', JSON.stringify({ userId: 7, accessToken: 'tok-1' }))
    expect(loadPendingSignout()).toBeNull()
    raw.set('downforce:pending-signout-revoke', JSON.stringify(['user-1', 'tok-1']))
    expect(loadPendingSignout()).toBeNull()
  })
})

describe('SEC-17 isRevocationSettled', () => {
  it('settles when there is no error', () => {
    expect(isRevocationSettled(null)).toBe(true)
  })

  it('settles when the token is already dead server-side', () => {
    expect(isRevocationSettled({ status: 401 })).toBe(true)
    expect(isRevocationSettled({ status: 403 })).toBe(true)
    expect(isRevocationSettled({ status: 404 })).toBe(true)
  })

  it('keeps the record on a retryable/server error', () => {
    expect(isRevocationSettled({ status: 500 })).toBe(false)
    expect(isRevocationSettled({ status: 429 })).toBe(false)
    expect(isRevocationSettled({})).toBe(false)
  })
})
