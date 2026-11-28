import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
/* Bundled fonts (no runtime CDN): Archivo display, Barlow body,
   Barlow Semi Condensed numbers — only the weights the app uses,
   latin subset only, woff2 only (see src/fonts.css: the @fontsource
   css files also emit legacy .woff fallbacks that no modern Android
   WebView ever fetches). */
import './fonts.css'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
