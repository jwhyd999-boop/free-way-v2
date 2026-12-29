import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { CaretLeft } from '@phosphor-icons/react/dist/csr/CaretLeft'
import { Plus } from '@phosphor-icons/react/dist/csr/Plus'
import { db, type BoardColumn, type Project, type Task } from '../../data/db'
import { addTask, updateTask } from '../../data/repo'
import { Btn, Card, Chip, Empty, Sheet, useToast } from '../../design/primitives'
import { newId } from '../../lib/util'
import { fmtDayRelative } from '../../lib/date'
import { columnsFromTemplate, groupBoard, TEMPLATES } from './selectors'
import { useUI } from '../../app/store'
import { isOverdue } from '../tasks/selectors'

export function BoardScreen() {
  const now = useMemo(() => new Date(), [])
  const projects = useLiveQuery(() => db.projects.filter((p) => !p.archived).toArray(), [], [])
  const tasks = useLiveQuery(() => db.tasks.toArray(), [], [])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [name, setName] = useState('')
  const [template, setTemplate] = useState('project')
  const openEditor = useUI((s) => s.openEditor)
  const { toast } = useToast()

  const active = projects.find((p) => p.id === activeId) ?? projects[0] ?? null
  const groups = active ? groupBoard(active, tasks) : []

  const create = async () => {
    const title = name.trim()
    if (!title) return
    const ts = new Date().toISOString()
    const project: Project = {
      id: newId(),
      name: title,
      emoji: '',
      color: null,
      description: '',
      columns: columnsFromTemplate(template, newId),
      archived: false,
      createdAt: ts,
      updatedAt: ts,
    }
    await db.projects.put(project)
    setActiveId(project.id)
    setName('')
    setCreateOpen(false)
    toast('البورد اتعمل')
  }

  const move = async (task: Task, column: BoardColumn) => {
    if (task.status === column.status) return
    await updateTask(task.id, { status: column.status, order: Date.now() })
    if (active) {
      await db.activity.put({
        id: newId(),
        projectId: active.id,
        line: `«${task.title}» اتنقلت لـ«${column.title}»`,
        at: new Date().toISOString(),
      })
    }
  }

  return (
    <div className="fw-screen">
      <header className="fw-head">
        <div className="fw-row-between">
          <div>
            <div className="fw-eyebrow">البورد</div>
            <h1 className="fw-display">{active ? active.name : 'بورداتك'}</h1>
          </div>
          <Btn variant="primary" className="fw-btn--icon" onClick={() => setCreateOpen(true)} ariaLabel="بورد جديد">
            <Plus size={20} weight="bold" />
          </Btn>
        </div>

        {projects.length > 0 ? (
          <div className="fw-chips" style={{ marginTop: 12 }}>
            {projects.map((p) => (
              <Chip key={p.id} on={active?.id === p.id} onClick={() => setActiveId(p.id)}>
                {p.name}
              </Chip>
            ))}
          </div>
        ) : null}
      </header>

      {!active ? (
        <Empty
          title="مفيش بورد لسه"
          body="البورد بيرتب نفس مهامك في أعمدة. ابدأ بقالب جاهز وبدّل فيه بعدين."
          action={
            <Btn variant="primary" onClick={() => setCreateOpen(true)}>
              <Plus size={18} weight="bold" />
              أنشئ بورد
            </Btn>
          }
        />
      ) : (
        <div className="fw-board">
          {groups.map(({ column, cards }) => (
            <section className="fw-col" key={column.id}>
              <div className="fw-col__head">
                <span>{column.title}</span>
                <span className={`fw-col__count fw-num ${column.limit !== null && cards.length > column.limit ? 'is-over' : ''}`}>
                  {cards.length}
                  {column.limit !== null ? `/${column.limit}` : ''}
                </span>
              </div>

              <div className="fw-col__cards">
                {cards.map((task) => (
                  <BoardCard
                    key={task.id}
                    task={task}
                    now={now}
                    onOpen={() => openEditor(task.id)}
                    onMove={(dir) => {
                      const idx = active.columns.findIndex((c) => c.id === column.id)
                      const target = active.columns[idx + dir]
                      if (target) void move(task, target)
                    }}
                  />
                ))}

                <button
                  type="button"
                  className="fw-col__add"
                  onClick={() => {
                    void addTask({ title: 'مهمة جديدة', projectId: active.id, status: column.status }).then((t) =>
                      openEditor(t.id),
                    )
                  }}
                >
                  <Plus size={16} /> أضف
                </button>
              </div>
            </section>
          ))}
        </div>
      )}

      {active ? (
        <section className="fw-section">
          <div className="fw-section-head">
            <h2 className="fw-lead">سجل البورد</h2>
          </div>
          <ActivityLog projectId={active.id} />
        </section>
      ) : null}

      <Sheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="بورد جديد"
        footer={
          <Btn variant="primary" block lg onClick={create} disabled={!name.trim()}>
            اعمل البورد
          </Btn>
        }
      >
        <label className="fw-label" htmlFor="b-name">
          اسم البورد
        </label>
        <input id="b-name" className="fw-field" value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: حملة GTC" />
        <div className="fw-field-group">
          <span className="fw-label">القالب</span>
          <div className="fw-chips">
            {TEMPLATES.map((t) => (
              <Chip key={t.id} on={template === t.id} onClick={() => setTemplate(t.id)}>
                {t.name}
              </Chip>
            ))}
          </div>
          <p className="fw-micro" style={{ marginTop: 10 }}>
            {TEMPLATES.find((t) => t.id === template)?.columns.map((c) => c.title).join(' · ')}
          </p>
        </div>
      </Sheet>
    </div>
  )
}

function BoardCard({
  task,
  now,
  onOpen,
  onMove,
}: {
  task: Task
  now: Date
  onOpen: () => void
  onMove: (dir: 1 | -1) => void
}) {
  const late = isOverdue(task, now)
  return (
    <div className={`fw-card-task ${task.status === 'done' ? 'is-done' : ''}`}>
      <button type="button" className="fw-card-task__main" onClick={onOpen}>
        <div className="fw-card-task__title">{task.title}</div>
        <div className="fw-card-task__meta">
          <span className={`fw-prio fw-prio--${task.priority}`} aria-hidden="true" />
          {task.dueAt ? <span className={late ? 'fw-red' : ''}>{fmtDayRelative(new Date(task.dueAt), now)}</span> : null}
          {task.subtasks.length > 0 ? (
            <span className="fw-num">
              {task.subtasks.filter((s) => s.done).length}/{task.subtasks.length}
            </span>
          ) : null}
        </div>
      </button>
      <button type="button" className="fw-card-task__move" onClick={() => onMove(1)} aria-label="انقل للعمود اللي بعده">
        <CaretLeft size={18} weight="bold" />
      </button>
    </div>
  )
}

function ActivityLog({ projectId }: { projectId: string }) {
  const rows = useLiveQuery(
    () => db.activity.where('projectId').equals(projectId).reverse().sortBy('at').then((r) => r.slice(0, 6)),
    [projectId],
    [],
  )
  if (rows.length === 0) {
    return <Empty title="السجل فاضي" body="أول ما تحرك كارت بين الأعمدة، الحركة تتكتب هنا بتاريخها." />
  }
  return (
    <Card tight>
      {rows.map((r) => (
        <div key={r.id} className="fw-log-row">
          <span className="fw-dot" aria-hidden="true" />
          <span>{r.line}</span>
          <span className="fw-micro fw-num">{fmtDayRelative(new Date(r.at), new Date())}</span>
        </div>
      ))}
    </Card>
  )
}
