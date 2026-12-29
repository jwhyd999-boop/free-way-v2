import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { CalendarBlank } from '@phosphor-icons/react/dist/csr/CalendarBlank'
import { Gear } from '@phosphor-icons/react/dist/csr/Gear'
import { Lightning } from '@phosphor-icons/react/dist/csr/Lightning'
import { ListChecks } from '@phosphor-icons/react/dist/csr/ListChecks'
import { Plus } from '@phosphor-icons/react/dist/csr/Plus'
import { MagnifyingGlass } from '@phosphor-icons/react/dist/csr/MagnifyingGlass'
import type { Settings } from '../data/db'
import { addTask, dueOn, dueToday, saveSettings } from '../data/repo'
import { Btn, Chip, Sheet, useToast } from '../design/primitives'
import { IconBoards, IconKnowledge, IconMoney, IconTasks, IconToday } from '../design/icons'
import { useUI } from './store'
import { CommandPalette } from '../features/search/CommandPalette'
import { dayKey } from '../lib/date'

const SHELF = [
  { to: '/today', label: 'النهاردة', icon: IconToday },
  { to: '/tasks', label: 'المهام', icon: IconTasks },
  { to: '/money', label: 'فلوس', icon: IconMoney },
  { to: '/boards', label: 'البورد', icon: IconBoards },
]

export function Shell({
  settings,
  onSettings,
}: {
  settings: Settings
  onSettings: (s: Settings) => void
}) {
  const quickOpen = useUI((s) => s.quickOpen)
  const setQuick = useUI((s) => s.setQuick)
  const location = useLocation()
  const navigate = useNavigate()
  const { toast } = useToast()
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [when, setWhen] = useState<'today' | 'tomorrow' | 'none'>('today')

  useEffect(() => {
    // a sheet closes when the route changes
    setQuick(false)
    setPaletteOpen(false)
  }, [location.pathname, setQuick])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((v) => !v)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const close = () => {
    setQuick(false)
    setTitle('')
    setWhen('today')
  }

  const save = async () => {
    const value = title.trim()
    if (!value) return
    const due = when === 'today' ? dueToday() : when === 'tomorrow' ? dueOn(dayKey(new Date(Date.now() + 86400000))) : null
    await addTask({ title: value, dueAt: due })
    setTitle('')
    toast('اتضافت في المهام')
    close()
  }

  const destinations = [
    { to: '/knowledge', label: 'المعرفة', icon: <IconKnowledge size={22} /> },
    { to: '#search', label: 'ابحث', icon: <MagnifyingGlass size={22} weight="bold" /> },
    { to: '/calendar', label: 'التقويم', icon: <CalendarBlank size={22} weight="duotone" /> },
    { to: '/habits', label: 'العادات', icon: <ListChecks size={22} weight="duotone" /> },
    { to: '/focus', label: 'التركيز', icon: <Lightning size={22} weight="duotone" /> },
    { to: '/settings', label: 'الإعدادات', icon: <Gear size={22} weight="duotone" /> },
  ]

  return (
    <>
      <div className="fw-app">
        <Outlet />
      </div>

      <nav className="fw-shelf" aria-label="التنقل">
        <div className="fw-shelf__inner">
          {SHELF.slice(0, 2).map((item) => {
            const Icon = item.icon
            const active = location.pathname === item.to
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={`fw-shelf__item ${active ? 'is-on' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                <span className="fw-shelf__icon">
                  <Icon size={24} active={active} />
                </span>
                <span className="fw-shelf__label">{item.label}</span>
              </NavLink>
            )
          })}
          <span className="fw-shelf__gap" aria-hidden="true" />
          {SHELF.slice(2).map((item) => {
            const Icon = item.icon
            const active = location.pathname === item.to
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={`fw-shelf__item ${active ? 'is-on' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                <span className="fw-shelf__icon">
                  <Icon size={24} active={active} />
                </span>
                <span className="fw-shelf__label">{item.label}</span>
              </NavLink>
            )
          })}
        </div>
        <button
          type="button"
          className="fw-pill"
          aria-label="إضافة سريعة"
          onClick={() => setQuick(true)}
        >
          <Plus size={26} weight="bold" />
        </button>
      </nav>

      <Sheet
        open={quickOpen}
        onClose={close}
        title="إضافة سريعة"
        footer={
          <Btn variant="primary" block lg onClick={save} disabled={!title.trim()}>
            أضف
          </Btn>
        }
      >
        <label className="fw-label" htmlFor="quick-title">
          المهمة
        </label>
        <input
          id="quick-title"
          className="fw-field"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void save()
          }}
          placeholder="اكتب المهمة في سطر"
          autoComplete="off"
        />

        <div className="fw-chips" style={{ marginTop: 12 }}>
          <Chip on={when === 'today'} onClick={() => setWhen('today')}>
            النهاردة
          </Chip>
          <Chip on={when === 'tomorrow'} onClick={() => setWhen('tomorrow')}>
            بكرة
          </Chip>
          <Chip on={when === 'none'} onClick={() => setWhen('none')}>
            من غير ميعاد
          </Chip>
        </div>

        <hr className="fw-hr" />

        <div className="fw-eyebrow" style={{ marginBottom: 10 }}>
          روح على
        </div>
        <div className="fw-dest">
          {destinations.map((d) => (
            <button
              key={d.to}
              type="button"
              className="fw-dest__item"
              onClick={() => {
                close()
                if (d.to === '#search') setPaletteOpen(true)
                else navigate(d.to)
              }}
            >
              <span className="fw-dest__icon">{d.icon}</span>
              <span>{d.label}</span>
            </button>
          ))}
        </div>

        <hr className="fw-hr" />
        <button
          type="button"
          className="fw-row-between fw-theme-row"
          onClick={() => {
            const next = settings.theme === 'dark' ? 'light' : 'dark'
            void saveSettings({ theme: next }).then(() => onSettings({ ...settings, theme: next }))
          }}
        >
          <span>الشكل</span>
          <span className="fw-muted">{settings.theme === 'dark' ? 'غامق' : 'فاتح'}</span>
        </button>
      </Sheet>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </>
  )
}
