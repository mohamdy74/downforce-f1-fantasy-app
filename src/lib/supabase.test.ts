// Unit tests for the lazy Supabase wrapper (FE-04).
// Vitest only — no network, no live Supabase: the @supabase/supabase-js
// module is mocked, so createClient is a spy and no real client exists.
// The fakes are real classes whose methods read `this`, so the tests
// also prove the legacy proxy replays calls with the right receiver
// (Supabase methods read instance state — an unbound replay would
// throw inside select()/maybeSingle()/getSession()).
// Run with `npm test` / `npx vitest run`.
import { describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => {
  class FakeAuth {
    session = { user: { id: 'u1' } }
    async getSession() {
      return { data: { session: this.session } }
    }
    async signInWithOAuth() {
      return { data: { url: 'https://accounts.google.com/o/oauth2/v2/auth' }, error: null }
    }
    async exchangeCodeForSession(code: string) {
      if (code !== 'pkce-code-1') return { error: { message: 'bad code' } }
      return { error: null }
    }
  }
  class FakeQuery {
    table: string
    selected: string | null = null
    filter: [string, string] | null = null
    constructor(table: string) {
      this.table = table
    }
    select(columns: string) {
      this.selected = columns
      return this
    }
    eq(column: string, value: string) {
      this.filter = [column, value]
      return this
    }
    async maybeSingle() {
      return { data: { display_name: `name-in-${this.table}` }, error: null }
    }
  }
  class FakeClient {
    auth = new FakeAuth()
    from(table: string) {
      return new FakeQuery(table)
    }
  }
  return {
    FakeClient,
    createClient: vi.fn(() => new FakeClient()),
  }
})

vi.mock('@supabase/supabase-js', () => ({
  createClient: mocks.createClient,
}))

/* The wrapper reads VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY at module
   load, so the env vars are stubbed BEFORE the dynamic import below —
   the suite passes on a machine with no .env (CI sets them for the
   build, not for `npm test`). */
vi.stubEnv('VITE_SUPABASE_URL', 'https://test.supabase.co')
vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'test-anon-key')

const { getSupabase, hasStoredSession, onSupabaseReady, supabase, supabaseConfigured } = await import('./supabase')

// The client created by the getter test — later tests assert the proxy
// reuses this exact instance (no second createClient). Mock call
// history is cleared between tests, so the singleton is proven by
// identity, not by a cross-test call count.
let firstClient: unknown

describe('lazy supabase wrapper (FE-04)', () => {
  it('does not create the client on import', () => {
    // The whole point of the wrapper: importing the module must not
    // fetch (or build) the Supabase client.
    expect(mocks.createClient).not.toHaveBeenCalled()
  })

  it('creates the client once, with PKCE, on first getSupabase()', async () => {
    expect(supabaseConfigured).toBe(true)
    const client = await getSupabase()
    firstClient = client
    expect(client).toBeInstanceOf(mocks.FakeClient)
    expect(mocks.createClient).toHaveBeenCalledTimes(1)
    expect(mocks.createClient).toHaveBeenCalledWith(
      import.meta.env.VITE_SUPABASE_URL,
      import.meta.env.VITE_SUPABASE_ANON_KEY,
      { auth: { flowType: 'pkce' } },
    )
    // Singleton: a second call returns the same client, no new client.
    await expect(getSupabase()).resolves.toBe(client)
    expect(mocks.createClient).toHaveBeenCalledTimes(1)
  })

  it('serves awaited auth calls through the legacy proxy (auth.ts path)', async () => {
    expect(supabase).not.toBeNull()
    const result = await supabase!.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: 'com.downforce.fantasy://login-callback', skipBrowserRedirect: true },
    })
    expect(result.data.url).toContain('accounts.google.com')
    const exchanged = await supabase!.auth.exchangeCodeForSession('pkce-code-1')
    expect(exchanged.error).toBeNull()
    // Same singleton the getter returned — the proxy shares the client.
    await expect(getSupabase()).resolves.toBe(firstClient)
  })

  it('serves awaited query-builder chains through the proxy (displayName.ts path)', async () => {
    const { data, error } = await supabase!
      .from('profiles')
      .select('display_name')
      .eq('id', 'u1')
      .maybeSingle()
    expect(error).toBeNull()
    expect(data?.display_name).toBe('name-in-profiles')
    await expect(getSupabase()).resolves.toBe(firstClient)
  })

  it('onSupabaseReady fires immediately once the client exists', async () => {
    const seen: unknown[] = []
    const off = onSupabaseReady((c) => seen.push(c))
    expect(seen).toEqual([firstClient])
    off()
  })
})

describe('hasStoredSession (startup-load gate)', () => {
  it('is false with no storage, false for unrelated keys, true for a persisted session key', () => {
    const store = new Map<string, string>()
    const fakeStorage = {
      get length() {
        return store.size
      },
      key: (i: number) => [...store.keys()][i] ?? null,
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v)
      },
      removeItem: (k: string) => {
        store.delete(k)
      },
      clear: () => store.clear(),
    }
    vi.stubGlobal('localStorage', fakeStorage)
    try {
      expect(hasStoredSession()).toBe(false)
      fakeStorage.setItem('downforce:display-name', 'Momo')
      expect(hasStoredSession()).toBe(false)
      fakeStorage.setItem('sb-abcdefghij-auth-token', '{}')
      expect(hasStoredSession()).toBe(true)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('is false when localStorage is unavailable', () => {
    vi.stubGlobal('localStorage', undefined)
    try {
      expect(hasStoredSession()).toBe(false)
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe('onSupabaseReady (fresh module)', () => {
  it('fires when the client is first created, and unsubscribe prevents it', async () => {
    vi.resetModules()
    const fresh = await import('./supabase')
    const seen: unknown[] = []
    const off = fresh.onSupabaseReady((c) => seen.push(c))
    expect(seen).toHaveLength(0)
    off()
    await fresh.getSupabase()
    expect(seen).toHaveLength(0)
    const seen2: unknown[] = []
    fresh.onSupabaseReady((c) => seen2.push(c))
    const client = await fresh.getSupabase()
    expect(seen2).toEqual([client])
  })
})
