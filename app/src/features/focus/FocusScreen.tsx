import { useEffect, useMemo, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Pause } from '@phosphor-icons/react/dist/csr/Pause'
import { Play } from '@phosphor-icons/react/dist/csr/Play'
import { ArrowCounterClockwise } from '@phosphor-icons/react/dist/csr/ArrowCounterClockwise'
import { db } from '../../data/db'
import { Btn, Card, Chip, Empty, Ring, useToast } from '../../design/primitives'
import { newId } from '../../lib/util'
import { fmtTime } from '../../lib/date'
import { isOpen } from '../tasks/selectors'

const PRESETS = [
  { focus: 25, break: 5 },
  { focus: 50, break: 10 },
  { focus: 90, break: 15 },
]

export function FocusScreen() {
  const now = useMemo(() => new Date(), [])
  const tasks = useLiveQuery(() => db.tasks.toArray(), [], [])
  const sessions = useLiveQuery(() => db.sessions.toArray(), [], [])
  const [presetIdx, setPresetIdx] = useState(0)
  const [mode, setMode] = useState<'focus' | 'break'>('focus')
  const [running, setRunning] = useState(false)
  const [remaining, setRemaining] = useState((PRESETS[0]?.focus ?? 25) * 60)
  const [taskId, setTaskId] = useState<string>('')
  const endAt = useRef<number | null>(null)
  const { toast } = useToast()

  const preset = PRESETS[presetIdx] ?? PRESETS[0]
  const totalSeconds = (mode === 'focus' ? (preset?.focus ?? 25) : (preset?.break ?? 5)) * 60

  useEffect(() => {
    if (!running) return
    endAt.current = Date.now() + remaining * 1000
    const tick = window.setInterval(() => {
      const left = Math.max(0, Math.round(((endAt.current ?? 0) - Date.now()) / 1000))
      setRemaining(left)
      if (left === 0) {
        window.clearInterval(tick)
        setRunning(false)
        void finish()
      }
    }, 500)
    return () => window.clearInterval(tick)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running])

  const finish = async () => {
    if (mode === 'break') {
      setMode('focus')
      setRemaining((preset?.focus ?? 25) * 60)
      toast('خلصت البريك — يلا نرجع')
      return
    }
    await db.sessions.put({
      id: newId(),
      taskId: taskId || null,
      minutes: Math.round(totalSeconds / 60),
      startedAt: new Date(Date.now() - totalSeconds * 1000).toISOString(),
      endedAt: new Date().toISOString(),
      mode: 'focus',
    })
    setMode('break')
    setRemaining((preset?.break ?? 5) * 60)
    toast('جلسة تركيز اتسجلت')
  }

  const reset = () => {
    setRunning(false)
    setRemaining(totalSeconds)
  }

  const progress = totalSeconds === 0 ? 0 : 1 - remaining / totalSeconds
  const mm = Math.floor(remaining / 60)
  const ss = remaining % 60
  const openTasks = tasks.filter(isOpen).slice(0, 8)
  const todaySessions = sessions.filter((s) => new Date(s.startedAt).toDateString() === now.toDateString())
  const todayMinutes = todaySessions.reduce((sum, s) => sum + s.minutes, 0)

  return (
    <div className="fw-screen">
      <header className="fw-head">
        <div className="fw-eyebrow">التركيز</div>
        <h1 className="fw-display">
          <span className="fw-num">{todayMinutes}</span> دقيقة النهاردة
        </h1>
      </header>

      <div className="fw-chips" style={{ marginBottom: 16 }}>
        {PRESETS.map((p, i) => (
          <Chip
            key={p.focus}
            on={presetIdx === i}
            onClick={() => {
              setPresetIdx(i)
              setRunning(false)
              setMode('focus')
              setRemaining(p.focus * 60)
            }}
          >
            {p.focus}/{p.break}
          </Chip>
        ))}
      </div>

      <Card className="fw-focus">
        <div className="fw-focus__mode">{mode === 'focus' ? 'وقت التركيز' : 'بريك'}</div>
        <Ring value={progress} size={196} stroke={12}>
          <div className="fw-focus__time fw-num">
            {mm}:{ss < 10 ? `0${ss}` : ss}
          </div>
          <div className="fw-micro">{mode === 'focus' ? 'دقيقة تركيز' : 'دقيقة راحة'}</div>
        </Ring>

        <div className="fw-focus__actions">
          <Btn variant="primary" lg onClick={() => setRunning((r) => !r)}>
            {running ? <Pause size={20} weight="fill" /> : <Play size={20} weight="fill" />}
            {running ? 'وقف' : 'ابدأ'}
          </Btn>
          <Btn onClick={reset} ariaLabel="إعادة">
            <ArrowCounterClockwise size={20} weight="bold" />
          </Btn>
        </div>
      </Card>

      <section className="fw-section">
        <div className="fw-section-head">
          <h2 className="fw-lead">الجلسة دي على إيه؟</h2>
        </div>
        {openTasks.length === 0 ? (
          <Empty title="مفيش مهام مفتوحة" body="أضف مهمة الأول لو عايز تربط جلسة التركيز بحاجة معينة." />
        ) : (
          <div className="fw-chips fw-chips--wrap">
            <Chip on={taskId === ''} onClick={() => setTaskId('')}>
              من غير مهمة
            </Chip>
            {openTasks.map((t) => (
              <Chip key={t.id} on={taskId === t.id} onClick={() => setTaskId(t.id)}>
                {t.title}
              </Chip>
            ))}
          </div>
        )}
      </section>

      <section className="fw-section">
        <div className="fw-section-head">
          <h2 className="fw-lead">جلسات النهاردة</h2>
          <span className="fw-micro fw-num">{todaySessions.length}</span>
        </div>
        {todaySessions.length === 0 ? (
          <Empty title="لسه مفيش جلسات" body="أول جلسة تخلصها هتتسجل هنا بوقتها والمهمة اللي كانت معاها." />
        ) : (
          <Card tight>
            {todaySessions.map((s) => (
              <div key={s.id} className="fw-log-row">
                <span className="fw-dot" aria-hidden="true" />
                <span className="fw-num">{s.minutes} دقيقة</span>
                <span className="fw-micro fw-num">{fmtTime(new Date(s.startedAt))}</span>
              </div>
            ))}
          </Card>
        )}
      </section>
    </div>
  )
}
