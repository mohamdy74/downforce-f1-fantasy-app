import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
/* Bundled fonts (no runtime CDN): Archivo display, Barlow body,
   Barlow Semi Condensed numbers — only the weights the app uses,
   latin subset only (the UI is English-only; latin-ext/vietnamese
   subsets and legacy woff fallbacks are never fetched). */
import '@fontsource/archivo/latin-700.css'
import '@fontsource/archivo/latin-800.css'
import '@fontsource/archivo/latin-900.css'
import '@fontsource/archivo/latin-800-italic.css'
import '@fontsource/archivo/latin-900-italic.css'
import '@fontsource/barlow/latin-400.css'
import '@fontsource/barlow/latin-500.css'
import '@fontsource/barlow/latin-600.css'
import '@fontsource/barlow/latin-700.css'
import '@fontsource/barlow-semi-condensed/latin-600.css'
import '@fontsource/barlow-semi-condensed/latin-700.css'
import '@fontsource/barlow-semi-condensed/latin-800.css'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
