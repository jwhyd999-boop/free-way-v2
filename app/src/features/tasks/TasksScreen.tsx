import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check } from '@phosphor-icons/react/dist/csr/Check'
import { MagnifyingGlass } from '@phosphor-icons/react/dist/csr/MagnifyingGlass'
import { Plus } from '@phosphor-icons/react/dist/csr/Plus'
import { db } from '../../data/db'
import { deleteTask, postponeTask, restoreTask, toggleTask } from '../../data/repo'
import { Btn, Chip, Empty, SwipeRow, useToast } from '../../design/primitives'
import { fmtDayRelative, fmtTime } from '../../lib/date'
import { counts, isDueToday, isOpen, isOverdue, PRIORITY_LABEL, subtaskProgress } from './selectors'
import { useUI } from '../../app/store'
import { TaskEditor } from './TaskEditor'

type Filter = 'today' | 'overdue' | 'all' | 'done'

export function TasksScreen() {
  const now = useMemo(() => new Date(), [])
  const tasks = useLiveQuery(() => db.tasks.toArray(), [], [])
  const [filter, setFilter] = useState<Filter>('today')
  const [query, setQuery] = useState('')
  const openEditor = useUI((s) => s.openEditor)
  const setQuick = useUI((s) => s.setQuick)
  const { toast } = useToast()

  const stats = counts(tasks, now)

  const visible = tasks
    .filter((t) => {
      if (filter === 'done') return t.status === 'done'
      if (!isOpen(t)) return false
      if (filter === 'today') return isDueToday(t, now) || isOverdue(t, now) || t.pinned
      if (filter === 'overdue') return isOverdue(t, now)
      return true
    })
    .filter((t) => (query.trim() ? t.title.includes(query.trim()) || t.description.includes(query.trim()) : true))
    .sort((a, b) => {
      const aDue = a.dueAt ? new Date(a.dueAt).getTime() : Number.MAX_SAFE_INTEGER
      const bDue = b.dueAt ? new Date(b.dueAt).getTime() : Number.MAX_SAFE_INTEGER
      if (aDue !== bDue) return aDue - bDue
      return a.order - b.order
    })

  return (
    <div className="fw-screen">
      <header className="fw-head">
        <div className="fw-row-between">
          <div>
            <div className="fw-eyebrow">المهام</div>
            <h1 className="fw-display">
              <span className="fw-num">{stats.open}</span> مفتوحة
            </h1>
          </div>
          <Btn variant="primary" className="fw-btn--icon" onClick={() => setQuick(true)} ariaLabel="أضف مهمة">
            <Plus size={20} weight="bold" />
          </Btn>
        </div>

        <div className="fw-search">
          <MagnifyingGlass size={18} />
          <input
            className="fw-search__input"
            placeholder="دوّر على مهمة"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="بحث في المهام"
          />
        </div>

        <div className="fw-chips" style={{ marginTop: 12 }}>
          <Chip on={filter === 'today'} onClick={() => setFilter('today')}>
            النهاردة
          </Chip>
          <Chip on={filter === 'overdue'} onClick={() => setFilter('overdue')}>
            متأخر
            {stats.overdue > 0 ? <span className="fw-num"> {stats.overdue}</span> : null}
          </Chip>
          <Chip on={filter === 'all'} onClick={() => setFilter('all')}>
            كلها
          </Chip>
          <Chip on={filter === 'done'} onClick={() => setFilter('done')}>
            خلصت
          </Chip>
        </div>
      </header>

      {visible.length === 0 ? (
        <Empty
          title={filter === 'done' ? 'لسه مخلصتش حاجة' : 'مفيش مهام هنا'}
          body={
            filter === 'done'
              ? 'أول ما تقفل مهمة هتلاقيها هنا، بتاريخ خلاصها.'
              : 'اضغط + واكتب أول مهمة. كل حاجة بتتحفظ على الجهاز فورًا.'
          }
          action={
            filter !== 'done' ? (
              <Btn variant="primary" onClick={() => setQuick(true)}>
                <Plus size={18} weight="bold" />
                أضف مهمة
              </Btn>
            ) : undefined
          }
        />
      ) : (
        <ul className="fw-list" style={{ marginTop: 4 }}>
          {visible.map((task, idx) => {
            const overdue = isOverdue(task, now)
            const progress = subtaskProgress(task)
            const done = task.status === 'done'
            return (
              <li key={task.id} className="fw-in" style={{ ['--i' as string]: idx }}>
                <SwipeRow
                  onDelete={() => {
                    void deleteTask(task.id).then((removed) => {
                      if (!removed) return
                      toast('اتحذفت', {
                        actionLabel: 'رجّعها',
                        action: () => {
                          void restoreTask(removed)
                        },
                      })
                    })
                  }}
                >
                  <div className={`fw-task ${done ? 'is-done' : ''}`}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={done}
                      aria-label={`اقفل ${task.title}`}
                      className="fw-check"
                      onClick={() => {
                        void toggleTask(task.id)
                      }}
                    >
                      <Check size={15} weight="bold" />
                    </button>

                    <button type="button" className="fw-task__main" onClick={() => openEditor(task.id)}>
                      <div className="fw-task__title">{task.title}</div>
                      <div className="fw-task__meta">
                        {task.dueAt ? (
                          <span className={overdue ? 'fw-red' : ''}>
                            {fmtDayRelative(new Date(task.dueAt), now)} · {fmtTime(new Date(task.dueAt))}
                          </span>
                        ) : (
                          <span>من غير ميعاد</span>
                        )}
                        {progress.total > 0 ? (
                          <span className="fw-num">
                            · {progress.done}/{progress.total}
                          </span>
                        ) : null}
                        {task.estimateMin ? <span className="fw-num">· {task.estimateMin} د</span> : null}
                      </div>
                    </button>

                    <span className={`fw-prio fw-prio--${task.priority}`} title={PRIORITY_LABEL[task.priority]} />

                    {!done ? (
                      <button
                        type="button"
                        className="fw-task__later"
                        aria-label="أجّل لبكرة"
                        onClick={() => {
                          void postponeTask(task.id).then(() => toast('اتأجلت لبكرة'))
                        }}
                      >
                        +1
                      </button>
                    ) : null}
                  </div>
                </SwipeRow>
              </li>
            )
          })}
        </ul>
      )}

      <TaskEditor />
    </div>
  )
}
