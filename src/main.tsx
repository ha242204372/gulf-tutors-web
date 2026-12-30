import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { loadPalette } from './lib/palette'
import { startRouter } from './lib/route'
import { AppProvider } from './context/AppContext.tsx'

loadPalette()
startRouter()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </StrictMode>,
)
