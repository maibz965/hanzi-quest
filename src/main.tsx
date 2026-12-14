import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { startAutoSync } from './lib/sync'
import { getState, subscribe } from './lib/store'
import './styles.css'

startAutoSync()

// keep <html lang> in step with the chosen language
const applyLang = () => { document.documentElement.lang = getState().settings.lang === 'zh' ? 'zh-CN' : 'en' }
applyLang()
subscribe(applyLang)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
