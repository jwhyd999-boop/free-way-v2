import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check } from '@phosphor-icons/react/dist/csr/Check'
import { Plus } from '@phosphor-icons/react/dist/csr/Plus'
import { db, type Habit } from '../../data/db'
import { Btn, Card, Chip, Empty, Sheet, useToast } from '../../design/primitives'
import { newId } from '../../lib/util'
import { AR_DAYS_SHORT, dayKey } from '../../lib/date'
import { isDone, isScheduled, streak, weekAdherence, weekDays } from './selectors'

export function HabitsScreen() {
  const now = useMemo(() => new Date(), [])
  const habits = useLiveQuery(() => db.habits.filter((h) => !h.archived).toArray(), [], [])
  const logs = useLiveQuery(() => db.habitLogs.toArray(), [], [])
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [days, setDays] = useState<number[]>([])
  const { toast } = useToast()

  const week = weekDays(now)

  const toggle = async (habit: Habit, date: Date) => {
    const key = dayKey(date)
    const existing = logs.find((l) => l.habitId === habit.id && l.date === key)
    if (existing) {
      await db.habitLogs.put({ ...existing, done: !existing.done })
    } else {
      await db.habitLogs.put({ id: newId(), habitId: habit.id, date: key, done: true })
    }
  }

  const create = async () => {
    const title = name.trim()
    if (!title) return
    const ts = new Date().toISOString()
    await db.habits.put({
      id: newId(),
      name: title,
      days,
      color: null,
      archived: false,
      createdAt: ts,
      updatedAt: ts,
    })
    setName('')
    setDays([])
    setOpen(false)
    toast('العادة اتضافت')
  }

  const doneToday = habits.filter((h) => isScheduled(h, now) && isDone(logs, h.id, now)).length
  const dueToday = habits.filter((h) => isScheduled(h, now)).length

  return (
    <div className="fw-screen">
      <header className="fw-head">
        <div className="fw-row-between">
          <div>
            <div className="fw-eyebrow">العادات</div>
            <h1 className="fw-display">
              <span className="fw-num">{doneToday}</span> من <span className="fw-num">{dueToday}</span> النهاردة
            </h1>
          </div>
          <Btn variant="primary" className="fw-btn--icon" onClick={() => setOpen(true)} ariaLabel="عادة جديدة">
            <Plus size={20} weight="bold" />
          </Btn>
        </div>
      </header>

      {habits.length === 0 ? (
        <Empty
          title="مفيش عادات لسه"
          body="العادة حاجة بسيطة بتتكرر: قراية، رياضة، مية. ضيف واحدة وعلّم عليها كل يوم."
          action={
            <Btn variant="primary" onClick={() => setOpen(true)}>
              <Plus size={18} weight="bold" />
              أضف عادة
            </Btn>
          }
        />
      ) : (
        <div className="fw-stack fw-gap-3">
          {habits.map((habit, idx) => {
            const s = streak(habit, logs, now)
            const adh = weekAdherence(habit, logs, now)
            return (
              <Card key={habit.id} i={idx} tight className="fw-habit">
                <div className="fw-row-between">
                  <div>
                    <div className="fw-lead">{habit.name}</div>
                    <div className="fw-micro" style={{ marginTop: 2 }}>
                      سلسلة <span className="fw-num">{s}</span> يوم · التزام{' '}
                      <span className="fw-num">{Math.round(adh.ratio * 100)}%</span>
                      {habit.days.length > 0 ? ` · ${habit.days.map((d) => AR_DAYS_SHORT[d]).join(' ')}` : ' · كل يوم'}
                    </div>
                  </div>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={isDone(logs, habit.id, now)}
                    aria-label={`علّم ${habit.name}`}
                    className="fw-check fw-check--lg"
                    onClick={() => void toggle(habit, now)}
                  >
                    <Check size={18} weight="bold" />
                  </button>
                </div>

                <div className="fw-week">
                  {week.map((d) => {
                    const scheduled = isScheduled(habit, d)
                    const done = isDone(logs, habit.id, d)
                    const isToday = dayKey(d) === dayKey(now)
                    const future = d.getTime() > now.getTime()
                    return (
                      <button
                        key={dayKey(d)}
                        type="button"
                        disabled={!scheduled || future}
                        onClick={() => void toggle(habit, d)}
                        className={`fw-week__day ${done ? 'is-done' : ''} ${isToday ? 'is-today' : ''} ${
                          scheduled ? '' : 'is-off'
                        }`}
                        aria-label={`${AR_DAYS_SHORT[d.getDay()]} ${d.getDate()}`}
                      >
                        <span className="fw-week__dow">{AR_DAYS_SHORT[d.getDay()]}</span>
                        <span className="fw-week__num fw-num">{d.getDate()}</span>
                      </button>
                    )
                  })}
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="عادة جديدة"
        footer={
          <Btn variant="primary" block lg onClick={create} disabled={!name.trim()}>
            احفظ
          </Btn>
        }
      >
        <label className="fw-label" htmlFor="h-name">
          اسم العادة
        </label>
        <input id="h-name" className="fw-field" value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: ٢٠ دقيقة قراية" />
        <div className="fw-field-group">
          <span className="fw-label">أيامها (سيبها فاضية = كل يوم)</span>
          <div className="fw-chips">
            {AR_DAYS_SHORT.map((label, i) => (
              <Chip
                key={label}
                on={days.includes(i)}
                onClick={() => setDays((d) => (d.includes(i) ? d.filter((x) => x !== i) : [...d, i]))}
              >
                {label}
              </Chip>
            ))}
          </div>
        </div>
      </Sheet>
    </div>
  )
}
