import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { leaveRun } from './utils/history'
import { applyTheme } from './utils/theme'

applyTheme()
// 出題の途中で読み込み直したら、始めた画面に戻る (出題の続きは残っていない)
if (window.history.state?.running) leaveRun()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
