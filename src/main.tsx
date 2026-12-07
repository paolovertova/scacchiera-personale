import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/inter-tight/wght.css'
import './styles/index.css'
import App from './App'
import { ricaricaPerAggiornamento } from './app/caricamento'

// Un file dell'app non si carica (di solito dopo un aggiornamento): ricarico una volta
window.addEventListener('vite:preloadError', (e) => {
  if (ricaricaPerAggiornamento()) e.preventDefault()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
