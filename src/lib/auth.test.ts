// Unit tests for the PKCE-only auth callback in auth.ts
// (SEC-03 implicit-flow removal, SEC-04 login-CSRF, SEC-11 URL hashing).
// Vitest only — no network, no Capacitor, no DOM: the Capacitor plugins
// and the Supabase client are mocked. Run with `npm test` / `npx vitest run`.
import { describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  setSession: vi.fn(async () => ({ error: null })),
  exchangeCodeForSession: vi.fn(async () => ({ error: null })),
  browserClose: vi.fn(async () => undefined),
}))

vi.mock('@capacitor/browser', () => ({
  Browser: { open: vi.fn(), close: mocks.browserClose },
}))
vi.mock('@capacitor/app', () => ({
  App: { addListener: vi.fn(), getLaunchUrl: vi.fn() },
}))
vi.mock('./supabase', () => ({
  getSupabase: async () => ({
    auth: {
      signInWithOAuth: vi.fn(),
      setSession: mocks.setSession,
      exchangeCodeForSession: mocks.exchangeCodeForSession,
    },
  }),
}))

import { handleAuthCallbackUrl } from './auth'

const CB = 'com.downforce.fantasy://login-callback'

describe('handleAuthCallbackUrl — PKCE only (SEC-03/SEC-04)', () => {
  it('ignores fragment tokens and never calls setSession', async () => {
    // Forged login-CSRF callback: an attacker token in the fragment.
    const result = await handleAuthCallbackUrl(
      `${CB}#access_token=attacker-token&refresh_token=attacker-refresh`,
    )
    expect(mocks.setSession).not.toHaveBeenCalled()
    expect(mocks.exchangeCodeForSession).not.toHaveBeenCalled()
    // No ?code= and no error: a bare/stale redirect — stay quiet.
    expect(result).toEqual({ ok: false, silent: true })
  })

  it('exchanges a query code via exchangeCodeForSession, never setSession', async () => {
    const result = await handleAuthCallbackUrl(`${CB}?code=pkce-code-1`)
    expect(mocks.exchangeCodeForSession).toHaveBeenCalledWith('pkce-code-1')
    expect(mocks.setSession).not.toHaveBeenCalled()
    expect(result).toEqual({ ok: true })
  })

  it('never processes the same callback twice (single-use code)', async () => {
    const url = `${CB}?code=pkce-code-2`
    const callsBefore = mocks.exchangeCodeForSession.mock.calls.length
    const first = await handleAuthCallbackUrl(url)
    const second = await handleAuthCallbackUrl(url)
    expect(first).toEqual({ ok: true })
    expect(second).toEqual({ ok: false, silent: true })
    // Exactly one exchange for two identical callbacks.
    expect(mocks.exchangeCodeForSession.mock.calls.length).toBe(callsBefore + 1)
  })

  it('surfaces a query error instead of treating it as a bare redirect', async () => {
    const result = await handleAuthCallbackUrl(
      `${CB}?error=access_denied&error_description=User+denied+access`,
    )
    expect(mocks.setSession).not.toHaveBeenCalled()
    expect(result).toEqual({ ok: false, error: 'User denied access' })
  })
})
