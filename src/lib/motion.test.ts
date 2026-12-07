// Arena M-07 (motion helper) + M-03 (scroll-to-top).
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { smoothScrollBehavior, scrollToTop } from './motion'

function installWindow(matchReduced: boolean, scrollSpy: (...args: unknown[]) => void) {
  vi.stubGlobal('window', {
    matchMedia: (query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)' ? matchReduced : false,
      media: query,
    }),
    scrollTo: scrollSpy,
  })
}

beforeEach(() => {
  vi.unstubAllGlobals()
})

describe('smoothScrollBehavior (M-07)', () => {
  it("returns 'auto' when reduced motion is requested", () => {
    installWindow(true, () => undefined)
    expect(smoothScrollBehavior()).toBe('auto')
  })

  it("returns 'smooth' otherwise", () => {
    installWindow(false, () => undefined)
    expect(smoothScrollBehavior()).toBe('smooth')
  })

  it("returns 'smooth' with no matchMedia (node env)", () => {
    vi.stubGlobal('window', {})
    expect(smoothScrollBehavior()).toBe('smooth')
  })
})

describe('scrollToTop (M-03)', () => {
  it('scrolls to the top of the page', () => {
    const spy = vi.fn()
    installWindow(false, spy)
    scrollToTop()
    expect(spy).toHaveBeenCalledWith({ top: 0 })
  })
})
