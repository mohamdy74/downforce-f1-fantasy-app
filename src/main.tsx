import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Capacitor } from '@capacitor/core'
import { SplashScreen } from '@capacitor/splash-screen'
/* Bundled fonts (no runtime CDN): Exo 2 display + Rajdhani body/UI —
   only the weights the app uses, latin subset only, woff2 only (see
   src/fonts.css: the @fontsource css files also emit legacy .woff
   fallbacks that no modern Android WebView ever fetches). */
import './fonts.css'
import './index.css'
import App from './App'
import { applyTheme, loadTheme } from './lib/theme'

/* FE-10: preload the two Exo 2 900 faces (the display faces every
   screen renders) AND Rajdhani 500 (the body face — p-01: Allura is
   26 kB to set one word while the body face was not preloaded) via
   Vite `?url` imports — the hashed URLs match the @font-face src in
   fonts.css exactly, so the preloaded file is the one the browser
   uses. A static <link> in index.html can't do this: Vite hashes the
   font assets at build time. P2-7: all seven faces are now preloaded
   (the three below join the first three): Rajdhani 600 (semibold UI),
   Exo 2 700 italic (lockup surnames) and Allura 400 (lockup first
   names) — no used face waits on a late fetch. */
import exo2_900NormalUrl from '@fontsource/exo-2/files/exo-2-latin-900-normal.woff2?url'
import exo2_900ItalicUrl from '@fontsource/exo-2/files/exo-2-latin-900-italic.woff2?url'
import rajdhani_500Url from '@fontsource/rajdhani/files/rajdhani-latin-500-normal.woff2?url'
import rajdhani_600Url from '@fontsource/rajdhani/files/rajdhani-latin-600-normal.woff2?url'
import rajdhani_700Url from '@fontsource/rajdhani/files/rajdhani-latin-700-normal.woff2?url'
import exo2_700ItalicUrl from '@fontsource/exo-2/files/exo-2-latin-700-italic.woff2?url'
import allura_400Url from '@fontsource/allura/files/allura-latin-400-normal.woff2?url'

for (const href of [exo2_900NormalUrl, exo2_900ItalicUrl, rajdhani_500Url, rajdhani_600Url, rajdhani_700Url, exo2_700ItalicUrl, allura_400Url]) {
  const link = document.createElement('link')
  link.rel = 'preload'
  link.as = 'font'
  link.type = 'font/woff2'
  link.crossOrigin = 'anonymous'
  link.href = href
  document.head.appendChild(link)
}

/* Theme before first paint: the stored choice (dark default) is
   applied to <html> here, synchronously, so a light-mode user never
   sees a dark flash — index.html's inline script does the same even
   earlier, before the stylesheet loads. */
applyTheme(loadTheme())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

/* Launch flash fix: the native splash used to hide at the WebView's
   first frame — the bare page (prism gradient, empty #root, the 86 kB
   index chunk still parsing) — so the gradient flashed before content.
   Now the splash stays (launchAutoHide false, capacitor.config.ts)
   until the app's first real paint, and the prism backdrop is gated
   on `app-ready` (index.css) so it can never paint before content.
   The double rAF fires after React's first commit has painted; the
   3s timeout is the safety net so a stalled mount can never leave
   the splash stuck forever. On the web SplashScreen.hide() is a
   no-op; the class toggle still applies. */
function hideAnimatedSplash() {
  const el = document.getElementById('df-splash')
  if (!el) return
  el.classList.add('df-splash-exit')
  window.setTimeout(() => {
    el.remove()
  }, 320)
}

function firstPaint() {
  document.documentElement.classList.add('app-ready')
  if (Capacitor.isNativePlatform()) {
    void SplashScreen.hide()
  }
  const prefersReduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.setTimeout(hideAnimatedSplash, prefersReduced ? 0 : 720)
}
requestAnimationFrame(() => {
  requestAnimationFrame(firstPaint)
})
window.setTimeout(() => {
  if (!document.documentElement.classList.contains('app-ready')) {
    firstPaint()
  }
}, 3000)
