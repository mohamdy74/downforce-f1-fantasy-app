// Arena M-06 — hardware-back order: sheet → weekend detail →
// sub-screen → WebView history → exit.
import { describe, expect, it } from 'vitest'
import { resolveBackAction } from './backNav'

const base = {
  sheetOpen: false,
  weekendRaceOpen: false,
  tab: 'home' as const,
  canGoBack: false,
}

describe('resolveBackAction (M-06)', () => {
  it('closes an open sheet first, whatever else is open', () => {
    expect(
      resolveBackAction({ ...base, sheetOpen: true, weekendRaceOpen: true, tab: 'rules', canGoBack: true }),
    ).toBe('close-sheet')
  })

  it('closes the weekend detail before sub-screens and history', () => {
    expect(resolveBackAction({ ...base, weekendRaceOpen: true, tab: 'rules', canGoBack: true })).toBe(
      'close-weekend',
    )
  })

  it('closes sub-screens before WebView history', () => {
    expect(resolveBackAction({ ...base, tab: 'rules', canGoBack: true })).toBe('back-rules')
    expect(resolveBackAction({ ...base, tab: 'admin', canGoBack: true })).toBe('back-admin')
    expect(resolveBackAction({ ...base, tab: 'results', canGoBack: true })).toBe('back-results')
    expect(resolveBackAction({ ...base, tab: 'profile', canGoBack: true })).toBe('back-profile')
  })

  it('goes to WebView history only when no sheet/detail/sub-screen is open', () => {
    expect(resolveBackAction({ ...base, canGoBack: true })).toBe('history-back')
  })

  it('exits when nothing is open and there is no history', () => {
    expect(resolveBackAction(base)).toBe('exit')
  })
})
