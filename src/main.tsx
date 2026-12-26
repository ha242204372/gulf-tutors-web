import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { AppProvider } from './context/AppContext.tsx'
import { ThemeSwitch, readTheme, applyTheme } from './components/ThemeSwitch.tsx'

// Apply the saved theme before the first paint, so there is no flash of the other theme.
applyTheme(readTheme())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProvider>
      <App />
      <ThemeSwitch />
    </AppProvider>
  </StrictMode>,
)
