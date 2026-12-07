// Motion helpers (Arena M-07): JS-driven scrolling must respect
// prefers-reduced-motion — the CSS kill switch in index.css only
// reaches CSS animations/transitions, not scrollIntoView/scrollTo.

/** 'auto' when the user asked for reduced motion, else 'smooth'. */
export function smoothScrollBehavior(): ScrollBehavior {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
  }
  return 'smooth'
}

/** Instant scroll to the top of the page (tab switches — Arena M-03). */
export function scrollToTop(): void {
  if (typeof window === 'undefined') return
  window.scrollTo({ top: 0 })
}
