// Arena m-08 — theme: a stored choice always wins; with no stored
// choice the OS preference is followed once.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

function installStubs(osLight: boolean, stored: string | null) {
  const data = new Map<string, string>()
  if (stored !== null) data.set('downforce:theme', stored)
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => (data.has(k) ? data.get(k)! : null),
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  })
  vi.stubGlobal('window', {
    matchMedia: (query: string) => ({
      matches: query === '(prefers-color-scheme: light)' ? osLight : false,
      media: query,
    }),
  })
  vi.stubGlobal('document', { documentElement: { classList: { toggle: () => undefined } }, querySelector: () => null })
}

beforeEach(() => {
  vi.resetModules()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('loadTheme (m-08)', () => {
  it('returns the stored choice when one exists', async () => {
    installStubs(true, 'dark')
    const { loadTheme } = await import('./theme')
    expect(loadTheme()).toBe('dark')
    installStubs(false, 'light')
    const { loadTheme: loadTheme2 } = await import('./theme')
    expect(loadTheme2()).toBe('light')
  })

  it('follows the OS preference when nothing is stored', async () => {
    installStubs(true, null)
    const { loadTheme } = await import('./theme')
    expect(loadTheme()).toBe('light')
  })

  it('defaults to dark when nothing is stored and the OS is dark', async () => {
    installStubs(false, null)
    const { loadTheme } = await import('./theme')
    expect(loadTheme()).toBe('dark')
  })
})
