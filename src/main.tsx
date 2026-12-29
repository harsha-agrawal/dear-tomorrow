import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/cormorant-garamond/400.css'
import '@fontsource/cormorant-garamond/400-italic.css'
import '@fontsource/cormorant-garamond/500.css'
import '@fontsource/cormorant-garamond/500-italic.css'
import '@fontsource/cormorant-garamond/600-italic.css'
import '@fontsource/caveat/400.css'
import '@fontsource/caveat/600.css'
import '@fontsource/dm-sans/400.css'
import '@fontsource/dm-sans/500.css'
import '@fontsource/special-elite/400.css'
import './styles/app.css'
import './styles/pages.css'
import App from './App'
import { startAnalytics } from './lib/analytics'

// A page file can be missing just after a new version goes out. Reload to get the new version, but never in a loop.
window.addEventListener('vite:preloadError', (e) => {
  try {
    if (Date.now() - Number(sessionStorage.getItem('dt-reload') ?? 0) < 15_000) return
    sessionStorage.setItem('dt-reload', String(Date.now()))
  } catch {
    return
  }
  e.preventDefault()
  location.reload()
})

startAnalytics()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
