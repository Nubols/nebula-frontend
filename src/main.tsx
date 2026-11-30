import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { initializeBorders, initializeTheme } from './theme/theme'

async function start() {
  if (!import.meta.env.DEV) return
  initializeTheme()
  initializeBorders()
  const { default: Page } = window.location.pathname === '/dev/components'
    ? await import('./preview/ComponentGallery')
    : await import('./preview/WorkspacePreview')
  createRoot(document.getElementById('root')!).render(<StrictMode><Page /></StrictMode>)
}

void start()
