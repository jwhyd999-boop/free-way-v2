import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check } from '@phosphor-icons/react/dist/csr/Check'
import { Plus } from '@phosphor-icons/react/dist/csr/Plus'
import { Trash } from '@phosphor-icons/react/dist/csr/Trash'
import { db, type Priority, type Subtask, type Task, type TaskStatus } from '../../data/db'
import { deleteTask, restoreTask, updateTask } from '../../data/repo'
import { Btn, Chip, Sheet, useToast } from '../../design/primitives'
import { dayKey, endOfDay } from '../../lib/date'
import { newId } from '../../lib/util'
import { useUI } from '../../app/store'
import { PRIORITY_LABEL, STATUS_LABEL } from './selectors'

const STATUSES: TaskStatus[] = ['todo', 'doing', 'waiting', 'done']
const PRIORITIES: Priority[] = ['low', 'medium', 'high', 'critical']

function dateValue(iso: string | null): string {
  return iso ? dayKey(new Date(iso)) : ''
}

export function TaskEditor() {
  const open = useUI((s) => s.editorOpen)
  const id = useUI((s) => s.editorTaskId)
  const close = useUI((s) => s.closeEditor)
  const task = useLiveQuery(async () => (id ? ((await db.tasks.get(id)) ?? null) : null), [id], null)
  const [draft, setDraft] = useState<Task | null>(null)
  const [sub, setSub] = useState('')
  const { toast } = useToast()

  useEffect(() => {
    setDraft(task ?? null)
  }, [task])

  if (!open || !draft) return <Sheet open={false} onClose={close} title="" children={null} />

  const patch = (p: Partial<Task>) => setDraft({ ...draft, ...p })

  const save = async () => {
    await updateTask(draft.id, {
      title: draft.title.trim() || 'من غير عنوان',
      description: draft.description,
      status: draft.status,
      priority: draft.priority,
      dueAt: draft.dueAt,
      startAt: draft.startAt,
      estimateMin: draft.estimateMin,
      subtasks: draft.subtasks,
    })
    toast('اتحفظت')
    close()
  }

  const addSub = () => {
    const value = sub.trim()
    if (!value) return
    const next: Subtask = { id: newId(), title: value, done: false }
    patch({ subtasks: [...draft.subtasks, next] })
    setSub('')
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      title="المهمة"
      footer={
        <div className="fw-stack fw-gap-2">
          <Btn variant="primary" block lg onClick={save}>
            احفظ
          </Btn>
          <Btn
            variant="danger"
            block
            onClick={() => {
              void deleteTask(draft.id).then((removed) => {
                close()
                if (removed)
                  toast('اتحذفت', {
                    actionLabel: 'رجّعها',
                    action: () => {
                      void restoreTask(removed)
                    },
                  })
              })
            }}
          >
            <Trash size={18} weight="bold" />
            امسح المهمة
          </Btn>
        </div>
      }
    >
      <label className="fw-label" htmlFor="t-title">
        العنوان
      </label>
      <input
        id="t-title"
        className="fw-field"
        value={draft.title}
        onChange={(e) => patch({ title: e.target.value })}
      />

      <div className="fw-field-group">
        <span className="fw-label">الحالة</span>
        <div className="fw-chips">
          {STATUSES.map((s) => (
            <Chip key={s} on={draft.status === s} onClick={() => patch({ status: s })}>
              {STATUS_LABEL[s]}
            </Chip>
          ))}
        </div>
      </div>

      <div className="fw-field-group">
        <span className="fw-label">الأولوية</span>
        <div className="fw-chips">
          {PRIORITIES.map((p) => (
            <Chip key={p} on={draft.priority === p} onClick={() => patch({ priority: p })}>
              {PRIORITY_LABEL[p]}
            </Chip>
          ))}
        </div>
      </div>

      <div className="fw-field-group fw-grid-2">
        <div>
          <label className="fw-label" htmlFor="t-due">
            الميعاد
          </label>
          <input
            id="t-due"
            type="date"
            className="fw-field"
            value={dateValue(draft.dueAt)}
            onChange={(e) => {
              const v = e.target.value
              if (!v) return patch({ dueAt: null })
              const [y, m, d] = v.split('-').map(Number)
              patch({ dueAt: endOfDay(new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1)).toISOString() })
            }}
          />
        </div>
        <div>
          <label className="fw-label" htmlFor="t-est">
            الوقت المتوقع (دقيقة)
          </label>
          <input
            id="t-est"
            type="number"
            inputMode="numeric"
            min={0}
            className="fw-field"
            value={draft.estimateMin ?? ''}
            onChange={(e) => patch({ estimateMin: e.target.value ? Number(e.target.value) : null })}
          />
        </div>
      </div>

      <div className="fw-field-group">
        <label className="fw-label" htmlFor="t-desc">
          تفاصيل
        </label>
        <textarea
          id="t-desc"
          className="fw-field"
          value={draft.description}
          onChange={(e) => patch({ description: e.target.value })}
          placeholder="أي تفاصيل تحب تفتكرها"
        />
      </div>

      <div className="fw-field-group">
        <span className="fw-label">خطوات صغيرة</span>
        {draft.subtasks.length > 0 ? (
          <ul className="fw-subs">
            {draft.subtasks.map((s) => (
              <li key={s.id} className="fw-subs__row">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={s.done}
                  className="fw-check fw-check--sm"
                  onClick={() =>
                    patch({
                      subtasks: draft.subtasks.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)),
                    })
                  }
                >
                  <Check size={12} weight="bold" />
                </button>
                <span className={s.done ? 'fw-task__done-text' : ''}>{s.title}</span>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="fw-inline-add">
          <input
            className="fw-field"
            placeholder="أضف خطوة"
            value={sub}
            onChange={(e) => setSub(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addSub()
              }
            }}
          />
          <Btn onClick={addSub} ariaLabel="أضف خطوة">
            <Plus size={18} weight="bold" />
          </Btn>
        </div>
      </div>
    </Sheet>
  )
}
