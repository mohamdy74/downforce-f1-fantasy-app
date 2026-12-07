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
   screen renders) via Vite `?url` imports — the hashed URLs match
   the @font-face src in fonts.css exactly, so the preloaded file is
   the one the browser uses. A static <link> in index.html can't do
   this: Vite hashes the font assets at build time. */
import exo2_900NormalUrl from '@fontsource/exo-2/files/exo-2-latin-900-normal.woff2?url'
import exo2_900ItalicUrl from '@fontsource/exo-2/files/exo-2-latin-900-italic.woff2?url'

for (const href of [exo2_900NormalUrl, exo2_900ItalicUrl]) {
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
   first frame — the bare page (prism gradient, empty #root, the 504KB
   main chunk still parsing) — so the gradient flashed before content.
   Now the splash stays (launchAutoHide false, capacitor.config.ts)
   until the app's first real paint, and the prism backdrop is gated
   on `app-ready` (index.css) so it can never paint before content.
   The double rAF fires after React's first commit has painted; the
   3s timeout is the safety net so a stalled mount can never leave
   the splash stuck forever. On the web SplashScreen.hide() is a
   no-op; the class toggle still applies. */
function firstPaint() {
  document.documentElement.classList.add('app-ready')
  if (Capacitor.isNativePlatform()) {
    void SplashScreen.hide()
  }
}
requestAnimationFrame(() => {
  requestAnimationFrame(firstPaint)
})
window.setTimeout(() => {
  if (!document.documentElement.classList.contains('app-ready')) {
    firstPaint()
  }
}, 3000)
