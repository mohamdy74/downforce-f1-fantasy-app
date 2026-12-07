// scrollFadeClass is pure, so it is tested here without a render
// harness (same pattern as motion.test.ts). The hook itself is a thin
// scroll listener over this function.
import { describe, expect, it } from 'vitest'
import { scrollFadeClass } from './scrollFade'

describe('scrollFadeClass', () => {
  it('fades the right edge only at scrollLeft = 0', () => {
    expect(scrollFadeClass(false)).toBe('scroll-fade-x')
  })

  it('adds the left fade once the scroller has moved right', () => {
    expect(scrollFadeClass(true)).toBe('scroll-fade-x scroll-fade-x--scrolled')
  })
})
