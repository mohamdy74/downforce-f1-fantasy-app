// Arena B-02 — the build guard: production builds fail without
// Supabase env (unless VITE_ALLOW_DEMO=1). The plugin reads
// process.env (CI) or the .env files (local); tests point it at an
// empty dir and stub process.env.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { requireSupabaseEnv } from '../vite.config'

const EMPTY_DIR = mkdtempSync(join(tmpdir(), 'downforce-env-'))

function runGuard() {
  const plugin = requireSupabaseEnv('production', EMPTY_DIR)
  const hook = plugin.buildStart
  if (typeof hook !== 'function') throw new Error('buildStart is not a function')
  return (hook as (this: unknown) => void).call({})
}

beforeEach(() => {
  vi.stubGlobal('process', process)
  delete process.env.VITE_SUPABASE_URL
  delete process.env.VITE_SUPABASE_ANON_KEY
  delete process.env.VITE_ALLOW_DEMO
})

afterEach(() => {
  delete process.env.VITE_SUPABASE_URL
  delete process.env.VITE_SUPABASE_ANON_KEY
  delete process.env.VITE_ALLOW_DEMO
  vi.unstubAllGlobals()
})

describe('requireSupabaseEnv (B-02)', () => {
  it('throws when neither env var is present', () => {
    expect(() => runGuard()).toThrow(/VITE_SUPABASE_URL/)
  })

  it('throws when only one var is present', () => {
    process.env.VITE_SUPABASE_URL = 'https://example.supabase.co'
    expect(() => runGuard()).toThrow(/VITE_SUPABASE_ANON_KEY/)
  })

  it('passes when both vars are present', () => {
    process.env.VITE_SUPABASE_URL = 'https://example.supabase.co'
    process.env.VITE_SUPABASE_ANON_KEY = 'anon-key'
    expect(() => runGuard()).not.toThrow()
  })

  it('passes with VITE_ALLOW_DEMO=1 and no vars (demo-only build)', () => {
    process.env.VITE_ALLOW_DEMO = '1'
    expect(() => runGuard()).not.toThrow()
  })
})
