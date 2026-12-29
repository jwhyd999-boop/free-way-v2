import { useEffect, useState } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import type { Profile, Settings } from '../data/db'
import { loadProfile, loadSettings } from '../data/repo'
import { ToastProvider } from '../design/primitives'
import { Onboarding } from '../features/onboarding/Onboarding'
import { Shell } from './Shell'
import { TodayScreen } from '../features/today/TodayScreen'
import { TasksScreen } from '../features/tasks/TasksScreen'
import { MoneyScreen } from '../features/money/MoneyScreen'
import { SettingsScreen } from '../features/settings/SettingsScreen'
import { BoardScreen } from '../features/boards/BoardScreen'
import { HabitsScreen } from '../features/habits/HabitsScreen'
import { FocusScreen } from '../features/focus/FocusScreen'
import { CalendarScreen } from '../features/calendar/CalendarScreen'
import { KnowledgeScreen } from '../features/knowledge/KnowledgeScreen'

export function App() {
  const [ready, setReady] = useState(false)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [settings, setSettings] = useState<Settings | null>(null)

  useEffect(() => {
    let alive = true
    void (async () => {
      const [p, s] = await Promise.all([loadProfile(), loadSettings()])
      if (!alive) return
      setProfile(p)
      setSettings(s)
      setReady(true)
    })()
    return () => {
      alive = false
    }
  }, [])

  // theme is a document-level decision, applied before paint of any screen
  useEffect(() => {
    const theme = settings?.theme ?? 'dark'
    if (document.documentElement.dataset.theme === theme) return
    document.documentElement.classList.add('fw-theming')
    document.documentElement.dataset.theme = theme
    const t = window.setTimeout(() => document.documentElement.classList.remove('fw-theming'), 300)
    return () => window.clearTimeout(t)
  }, [settings?.theme])

  if (!ready || !settings) {
    return (
      <div className="fw-app">
        <div className="fw-screen">
          <div className="fw-head">
            <div className="fw-skeleton fw-skeleton--sm" />
            <div className="fw-skeleton fw-skeleton--lg" />
          </div>
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <ToastProvider>
        <Onboarding
          onDone={(p) => {
            setProfile(p)
            void loadSettings().then(setSettings)
          }}
        />
      </ToastProvider>
    )
  }

  return (
    <ToastProvider>
      <HashRouter>
        <Routes>
          <Route element={<Shell settings={settings} onSettings={setSettings} />}>
            <Route path="/today" element={<TodayScreen settings={settings} />} />
            <Route path="/tasks" element={<TasksScreen />} />
            <Route path="/money" element={<MoneyScreen />} />
            <Route path="/boards" element={<BoardScreen />} />
            <Route path="/knowledge" element={<KnowledgeScreen />} />
            <Route path="/calendar" element={<CalendarScreen />} />
            <Route path="/habits" element={<HabitsScreen />} />
            <Route path="/focus" element={<FocusScreen />} />
            <Route path="/settings" element={<SettingsScreen settings={settings} onSettings={setSettings} />} />
            <Route path="*" element={<Navigate to="/today" replace />} />
          </Route>
        </Routes>
      </HashRouter>
    </ToastProvider>
  )
}
