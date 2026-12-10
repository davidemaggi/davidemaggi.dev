import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { applyIncomingHandoff } from './desktop-shell/utils/handoff'

// Before the first render: preferences load from storage, so MonkeyProof's ?theme=&wallpaper= must land there first.
applyIncomingHandoff()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
