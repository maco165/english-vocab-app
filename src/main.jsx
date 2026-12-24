import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { EXAMS } from './utils/exams'
import { leaveRun } from './utils/history'
import { saveGoal } from './utils/settings'
import { applyTheme } from './utils/theme'

applyTheme()
// 出題の途中で読み込み直したら、始めた画面に戻る (出題の続きは残っていない)
if (window.history.state?.running) leaveRun()
// 読み物の「この語だけを覚える」から来たら (?goal=core)、目標を変えてホームを開く。読み込み直しても変え直さないように、URL からは消す
const goal = new URLSearchParams(window.location.search).get('goal')
if (Object.hasOwn(EXAMS, goal)) {
  saveGoal(goal)
  window.history.replaceState({ goal }, '', './')
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
