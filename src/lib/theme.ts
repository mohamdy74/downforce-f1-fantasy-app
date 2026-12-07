// Theme: dark (default) / light. The choice lives in localStorage
// (key downforce:theme) and is applied as the `light` class on
// <html> — the light tokens live in index.css under `html.light`.
// A stored choice always wins. m-08: with NO stored choice yet, the
// OS preference is followed once (a light-mode phone no longer opens
// a near-black app) — the user can still override with the explicit
// toggle, and the toggle then persists. applyTheme also keeps the
// <meta name="theme-color"> in sync so the Android status-bar area
// matches the page in both themes.

export type Theme = 'dark' | 'light'

const KEY = 'downforce:theme'

export function loadTheme(): Theme {
  try {
    const stored = localStorage.getItem(KEY)
    if (stored === 'light') return 'light'
    if (stored === 'dark') return 'dark'
    // No stored choice yet — follow the OS preference once (m-08).
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
    }
    return 'dark'
  } catch {
    return 'dark'
  }
}

export function saveTheme(theme: Theme): void {
  try {
    localStorage.setItem(KEY, theme)
  } catch {
    // storage full / private mode — the choice just won't persist
  }
}

/** Apply the theme to the document immediately (no React render
    needed — call before first paint to avoid any flash). */
export function applyTheme(theme: Theme): void {
  document.documentElement.classList.toggle('light', theme === 'light')
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', theme === 'light' ? '#faf9f6' : '#10121a')
}
