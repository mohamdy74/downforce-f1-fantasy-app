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
