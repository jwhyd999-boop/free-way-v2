import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { CaretLeft } from '@phosphor-icons/react/dist/csr/CaretLeft'
import { CaretRight } from '@phosphor-icons/react/dist/csr/CaretRight'
import { db } from '../../data/db'
import { Btn, Card, Empty, Sheet, useToast } from '../../design/primitives'
import { newId } from '../../lib/util'
import { AR_MONTHS, dayKey } from '../../lib/date'
import { countByDay, dayLabel, itemsForDay, monthMatrix, timeLabel, weekdayLabels } from './selectors'

export function CalendarScreen() {
  const now = useMemo(() => new Date(), [])
  const [cursor, setCursor] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1))
  const [selected, setSelected] = useState<Date>(now)
  const events = useLiveQuery(() => db.events.toArray(), [], [])
  const tasks = useLiveQuery(() => db.tasks.toArray(), [], [])
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [time, setTime] = useState('18:00')
  const [minutes, setMinutes] = useState(60)
  const { toast } = useToast()

  const weeks = monthMatrix(cursor)
  const counts = countByDay(events, tasks)
  const items = itemsForDay(selected, events, tasks)

  const createEvent = async () => {
    const value = title.trim()
    if (!value) return
    const [h, m] = time.split(':').map(Number)
    const start = new Date(selected.getFullYear(), selected.getMonth(), selected.getDate(), h ?? 18, m ?? 0)
    const end = new Date(start.getTime() + minutes * 60000)
    await db.events.put({
      id: newId(),
      title: value,
      startAt: start.toISOString(),
      endAt: end.toISOString(),
      allDay: false,
      calendarId: 'default',
      location: null,
      notes: null,
      recurrence: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })
    setTitle('')
    setOpen(false)
    toast('الموعد اتضاف')
  }

  return (
    <div className="fw-screen">
      <header className="fw-head">
        <div className="fw-row-between">
          <div>
            <div className="fw-eyebrow">التقويم</div>
            <h1 className="fw-display">
              {AR_MONTHS[cursor.getMonth()]} <span className="fw-num">{cursor.getFullYear()}</span>
            </h1>
          </div>
          <div className="fw-row-between" style={{ gap: 4 }}>
            <button
              type="button"
              className="fw-iconbtn"
              aria-label="الشهر اللي فات"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
            >
              <CaretRight size={18} weight="bold" />
            </button>
            <button
              type="button"
              className="fw-iconbtn"
              aria-label="الشهر اللي جاي"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
            >
              <CaretLeft size={18} weight="bold" />
            </button>
          </div>
        </div>
      </header>

      <div className="fw-cal">
        <div className="fw-cal__dow">
          {weekdayLabels().map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        {weeks.map((week, wi) => (
          <div className="fw-cal__week" key={wi}>
            {week.map((day) => {
              const inMonth = day.getMonth() === cursor.getMonth()
              const isToday = dayKey(day) === dayKey(now)
              const isSel = dayKey(day) === dayKey(selected)
              const n = counts.get(dayKey(day)) ?? 0
              return (
                <button
                  key={dayKey(day)}
                  type="button"
                  className={`fw-cal__day ${inMonth ? '' : 'is-out'} ${isToday ? 'is-today' : ''} ${isSel ? 'is-sel' : ''}`}
                  onClick={() => setSelected(day)}
                  aria-label={`${day.getDate()} ${AR_MONTHS[day.getMonth()]}`}
                  aria-pressed={isSel}
                >
                  <span className="fw-num">{day.getDate()}</span>
                  {n > 0 ? (
                    <span className="fw-cal__dots" aria-hidden="true">
                      {Array.from({ length: Math.min(3, n) }, (_, i) => (
                        <i key={i} />
                      ))}
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>
        ))}
      </div>

      <section className="fw-section">
        <div className="fw-section-head">
          <h2 className="fw-lead">{dayLabel(selected, now)}</h2>
          <button type="button" className="fw-micro fw-gold" onClick={() => setOpen(true)}>
            + موعد
          </button>
        </div>

        {items.length === 0 ? (
          <Empty title="مفيش حاجة في اليوم ده" body="لا مواعيد ولا مهام مستحقة. أضف موعد أو حط مهمة بميعاد." />
        ) : (
          <Card tight>
            {items.map((item) => (
              <div key={`${item.kind}-${item.id}`} className="fw-day-item">
                <span className={`fw-day-item__time fw-num`}>{timeLabel(item)}</span>
                <span className={`fw-day-item__title ${item.done ? 'is-done' : ''}`}>{item.title}</span>
                <span className={`fw-day-item__kind ${item.kind === 'event' ? 'is-event' : ''}`}>
                  {item.kind === 'event' ? 'موعد' : 'مهمة'}
                </span>
              </div>
            ))}
          </Card>
        )}
      </section>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="موعد جديد"
        footer={
          <Btn variant="primary" block lg onClick={createEvent} disabled={!title.trim()}>
            احفظ
          </Btn>
        }
      >
        <label className="fw-label" htmlFor="e-title">
          العنوان
        </label>
        <input id="e-title" className="fw-field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: اجتماع GTC" />
        <div className="fw-grid-2 fw-field-group">
          <div>
            <label className="fw-label" htmlFor="e-time">
              الساعة
            </label>
            <input id="e-time" type="time" className="fw-field fw-num" value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
          <div>
            <label className="fw-label" htmlFor="e-dur">
              المدة (دقيقة)
            </label>
            <input
              id="e-dur"
              type="number"
              inputMode="numeric"
              className="fw-field fw-num"
              value={minutes}
              onChange={(e) => setMinutes(Number(e.target.value) || 0)}
            />
          </div>
        </div>
        <p className="fw-micro" style={{ marginTop: 8 }}>
          التاريخ: {dayLabel(selected, now)}
        </p>
      </Sheet>
    </div>
  )
}
