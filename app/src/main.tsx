import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import '@fontsource/ibm-plex-sans-arabic/400.css'
import '@fontsource/ibm-plex-sans-arabic/600.css'
import '@fontsource/ibm-plex-sans-arabic/700.css'

import './design/tokens.css'
import './design/base.css'
import './design/primitives.css'
import './app/shell.css'
import './features/today/today.css'
import './features/tasks/tasks.css'
import './features/money/money.css'
import './features/onboarding/onboarding.css'
import './features/settings/settings.css'
import './features/boards/boards.css'
import './features/habits/habits.css'
import './features/focus/focus.css'
import './features/calendar/calendar.css'
import './features/knowledge/knowledge.css'
import './features/search/palette.css'

import { App } from './app/App'

// offline shell: only in the built app, never in dev
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('./sw.js').catch(() => undefined)
  })
}

const root = document.getElementById('root')
if (!root) throw new Error('root missing')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
