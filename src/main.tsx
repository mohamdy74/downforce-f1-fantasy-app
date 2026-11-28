import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
/* Bundled fonts (no runtime CDN): Archivo display, Barlow body,
   Barlow Semi Condensed numbers — only the weights the app uses. */
import '@fontsource/archivo/700.css'
import '@fontsource/archivo/800.css'
import '@fontsource/archivo/900.css'
import '@fontsource/archivo/800-italic.css'
import '@fontsource/archivo/900-italic.css'
import '@fontsource/barlow/400.css'
import '@fontsource/barlow/500.css'
import '@fontsource/barlow/600.css'
import '@fontsource/barlow/700.css'
import '@fontsource/barlow-semi-condensed/600.css'
import '@fontsource/barlow-semi-condensed/700.css'
import '@fontsource/barlow-semi-condensed/800.css'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
