import { useEffect, useMemo, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'
import { createPortal } from 'react-dom'
import { MagnifyingGlass } from '@phosphor-icons/react/dist/csr/MagnifyingGlass'
import { db } from '../../data/db'
import { useUI } from '../../app/store'
import { fmtDayRelative } from '../../lib/date'
import { fmtMoney } from '../../lib/util'

type Hit = {
  id: string
  group: string
  title: string
  meta: string
  run: () => void
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)
  const navigate = useNavigate()
  const openEditor = useUI((s) => s.openEditor)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const tasks = useLiveQuery(() => db.tasks.toArray(), [], [])
  const pages = useLiveQuery(() => db.pages.toArray(), [], [])
  const projects = useLiveQuery(() => db.projects.toArray(), [], [])
  const accounts = useLiveQuery(() => db.accounts.toArray(), [], [])
  const habits = useLiveQuery(() => db.habits.toArray(), [], [])
  const events = useLiveQuery(() => db.events.toArray(), [], [])
  const txns = useLiveQuery(() => db.txns.toArray(), [], [])

  useEffect(() => {
    if (!open) return
    setQuery('')
    setCursor(0)
    window.setTimeout(() => inputRef.current?.focus(), 60)
  }, [open])

  const hits = useMemo<Hit[]>(() => {
    const q = query.trim()
    const list: Hit[] = []
    const push = (hit: Hit) => list.push(hit)

    if (!q) {
      tasks
        .filter((t) => t.status !== 'done' && t.status !== 'archived')
        .slice(0, 4)
        .forEach((t) =>
          push({ id: `t-${t.id}`, group: 'مهام', title: t.title, meta: 'مفتوحة', run: () => openEditor(t.id) }),
        )
      pages.slice(0, 3).forEach((p) =>
        push({ id: `p-${p.id}`, group: 'ملاحظات', title: p.title, meta: 'الأحدث', run: () => navigate('/knowledge') }),
      )
      push({ id: 'nav-money', group: 'روح على', title: 'فلوس', meta: 'الحسابات والحركات', run: () => navigate('/money') })
      push({ id: 'nav-today', group: 'روح على', title: 'النهاردة', meta: 'الشاشة الرئيسية', run: () => navigate('/today') })
      return list
    }

    tasks
      .filter((t) => t.title.includes(q) || t.description.includes(q))
      .slice(0, 5)
      .forEach((t) =>
        push({
          id: `t-${t.id}`,
          group: 'مهام',
          title: t.title,
          meta: t.dueAt ? fmtDayRelative(new Date(t.dueAt), new Date()) : 'من غير ميعاد',
          run: () => openEditor(t.id),
        }),
      )

    pages
      .filter((p) => p.title.includes(q))
      .slice(0, 4)
      .forEach((p) => push({ id: `p-${p.id}`, group: 'ملاحظات', title: p.title, meta: 'ملاحظة', run: () => navigate('/knowledge') }))

    projects
      .filter((p) => p.name.includes(q))
      .slice(0, 3)
      .forEach((p) => push({ id: `b-${p.id}`, group: 'بوردات', title: p.name, meta: 'بورد', run: () => navigate('/boards') }))

    accounts
      .filter((a) => a.name.includes(q))
      .slice(0, 3)
      .forEach((a) => push({ id: `a-${a.id}`, group: 'حسابات', title: a.name, meta: 'حساب', run: () => navigate('/money') }))

    txns
      .filter((t) => (t.note ?? '').includes(q) || t.category.includes(q))
      .slice(0, 4)
      .forEach((t) =>
        push({
          id: `x-${t.id}`,
          group: 'حركات',
          title: t.note || t.category,
          meta: fmtMoney(t.amount),
          run: () => navigate('/money'),
        }),
      )

    habits
      .filter((h) => h.name.includes(q))
      .slice(0, 3)
      .forEach((h) => push({ id: `h-${h.id}`, group: 'عادات', title: h.name, meta: 'عادة', run: () => navigate('/habits') }))

    events
      .filter((e) => e.title.includes(q))
      .slice(0, 3)
      .forEach((e) => push({ id: `e-${e.id}`, group: 'مواعيد', title: e.title, meta: 'موعد', run: () => navigate('/calendar') }))

    return list
  }, [query, tasks, pages, projects, accounts, txns, habits, events, navigate, openEditor])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setCursor((c) => Math.min(hits.length - 1, c + 1))
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setCursor((c) => Math.max(0, c - 1))
      }
      if (e.key === 'Enter') {
        const hit = hits[cursor]
        if (hit) {
          e.preventDefault()
          hit.run()
          onClose()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, hits, cursor, onClose])

  if (!open) return null

  let lastGroup = ''

  return createPortal(
    <>
      <div className="fw-sheet-backdrop" onClick={onClose} aria-hidden="true" />
      <div className="fw-palette" role="dialog" aria-modal="true" aria-label="بحث">
        <div className="fw-palette__input">
          <MagnifyingGlass size={18} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setCursor(0)
            }}
            placeholder="دوّر على مهمة، ملاحظة، حساب، عادة…"
            aria-label="بحث شامل"
          />
          <span className="fw-palette__esc">esc</span>
        </div>

        <div className="fw-palette__list">
          {hits.length === 0 ? (
            <p className="fw-micro" style={{ padding: 18, textAlign: 'center' }}>
              مفيش حاجة بالاسم ده.
            </p>
          ) : (
            hits.map((hit, idx) => {
              const showGroup = hit.group !== lastGroup
              lastGroup = hit.group
              return (
                <div key={hit.id}>
                  {showGroup ? <div className="fw-palette__group">{hit.group}</div> : null}
                  <button
                    type="button"
                    className={`fw-palette__hit ${idx === cursor ? 'is-on' : ''}`}
                    onMouseEnter={() => setCursor(idx)}
                    onClick={() => {
                      hit.run()
                      onClose()
                    }}
                  >
                    <span className="fw-palette__title">{hit.title}</span>
                    <span className="fw-palette__meta">{hit.meta}</span>
                  </button>
                </div>
              )
            })
          )}
        </div>
      </div>
    </>,
    document.body,
  )
}
