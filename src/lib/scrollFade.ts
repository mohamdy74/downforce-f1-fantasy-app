// Horizontal-scroller edge fade (m-11 follow-up).
//
// The right fade always applies — there may be more content that way.
// The left fade only appears once the scroller has actually moved
// right: at scrollLeft = 0 the unconditional left fade clipped the
// first chip for nothing (preview defect: the active LEAGUE / UPCOMING
// chip looked faded/cut at the screen edge).
import { useEffect, useRef, useState } from 'react'

/** Class list for a `.scroll-fade-x` scroller. Pure, so it is tested
 *  directly (same pattern as motion.test.ts). */
export function scrollFadeClass(scrolled: boolean): string {
  return scrolled ? 'scroll-fade-x scroll-fade-x--scrolled' : 'scroll-fade-x'
}

/** Tracks whether a horizontal scroller has moved right. Attach the
 *  returned ref to the scroller and feed `scrolled` into
 *  scrollFadeClass(). */
export function useScrollFade() {
  const ref = useRef<HTMLDivElement | null>(null)
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => setScrolled(el.scrollLeft > 0)
    update()
    el.addEventListener('scroll', update, { passive: true })
    return () => el.removeEventListener('scroll', update)
  }, [])
  return { ref, scrolled }
}
