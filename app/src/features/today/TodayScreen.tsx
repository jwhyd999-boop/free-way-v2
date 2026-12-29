import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from '@phosphor-icons/react/dist/csr/ArrowLeft'
import { CheckCircle } from '@phosphor-icons/react/dist/csr/CheckCircle'
import { Plus } from '@phosphor-icons/react/dist/csr/Plus'
import { db } from '../../data/db'
import type { Settings } from '../../data/db'
import { toggleTask } from '../../data/repo'
import { Bars, Btn, Card, Empty, Ring, useToast } from '../../design/primitives'
import { AR_DAYS, fmtDate, fmtTime, greeting } from '../../lib/date'
import { fmtMoney } from '../../lib/util'
import { counts, isOverdue, nextTask, reasonFor } from '../tasks/selectors'
import { buildPlan, freeMinutes, planLine, workdayProgress } from './selectors'
import { useUI } from '../../app/store'
import { dailySeries, inRange, totalBalance } from '../money/selectors'

export function TodayScreen({ settings }: { settings: Settings }) {
  const now = useMemo(() => new Date(), [])
  const tasks = useLiveQuery(() => db.tasks.toArray(), [], [])
  const accounts = useLiveQuery(() => db.accounts.toArray(), [], [])
  const txns = useLiveQuery(() => db.txns.toArray(), [], [])
  const setQuick = useUI((s) => s.setQuick)
  const navigate = useNavigate()
  const { toast } = useToast()

  const stats = counts(tasks, now)
  const hero = nextTask(tasks, now)
  const plan = buildPlan(tasks, now, settings)
  const free = freeMinutes(tasks, now, settings)
  const dayProgress = workdayProgress(now, settings)
  const doneToday = tasks.filter(
    (t) => t.completedAt && new Date(t.completedAt).toDateString() === now.toDateString(),
  ).length
  const totalForRing = doneToday + stats.open
  const ringValue = totalForRing === 0 ? 0 : doneToday / totalForRing

  const todayTxns = inRange(txns, new Date(now.getFullYear(), now.getMonth(), now.getDate()), now)
  const spentToday = todayTxns.filter((t) => t.kind === 'out').reduce((s, t) => s + t.amount, 0)
  const series = dailySeries(txns, 7, now).map((d) => d.total)
  const balance = totalBalance(accounts, txns)

  const firstName = settings.name.trim().split(/\s+/)[0] ?? ''

  const widgets = settings.widgets.filter((w) => ['next', 'progress', 'plan', 'money'].includes(w))

  return (
    <div className="fw-screen">
      <header className="fw-head">
        <div className="fw-row-between">
          <div>
            <div className="fw-eyebrow">
              {AR_DAYS[now.getDay()]} · {fmtDate(now)}
            </div>
            <h1 className="fw-display">
              {greeting(now)}
              {firstName ? ` يا ${firstName}` : ''}
            </h1>
          </div>
          <div className="fw-avatar" aria-hidden="true">
            {firstName ? firstName.slice(0, 1) : 'ف'}
          </div>
        </div>

        <div className="fw-daybar" aria-hidden="true">
          <div className="fw-daybar__fill" style={{ width: `${Math.round(dayProgress * 100)}%` }} />
        </div>
        <div className="fw-row-between fw-micro" style={{ marginTop: 6 }}>
          <span>يوم الشغل</span>
          <span className="fw-num">{Math.round(dayProgress * 100)}%</span>
        </div>
      </header>

      {/* hero: the one thing to do now */}
      {widgets.includes('next') ? (
        <section className="fw-hero fw-in" style={{ ['--i' as string]: 0 }} aria-labelledby="hero-title">
          <div className="fw-hero__glow" aria-hidden="true" />
          {hero ? (
            <>
              <div className="fw-hero__eyebrow">دورك دلوقتي</div>
              <h2 className="fw-hero__title" id="hero-title">
                {hero.title}
              </h2>
              <div className="fw-hero__meta">
                <span className="fw-hero__reason">{reasonFor(hero, now)}</span>
                {hero.dueAt ? <span className="fw-dot" aria-hidden="true" /> : null}
                {hero.dueAt ? <span>{fmtTime(new Date(hero.dueAt))}</span> : null}
                {hero.estimateMin ? (
                  <>
                    <span className="fw-dot" aria-hidden="true" />
                    <span className="fw-num">{hero.estimateMin} دقيقة</span>
                  </>
                ) : null}
              </div>
              <div className="fw-hero__actions">
                <Btn
                  variant="primary"
                  onClick={() => {
                    void toggleTask(hero.id).then(() => toast('تمام، اتقفلت'))
                  }}
                >
                  <CheckCircle size={20} weight="bold" />
                  خلصتها
                </Btn>
                <Btn variant="plain" onClick={() => navigate('/tasks')}>
                  كل المهام
                  <ArrowLeft size={18} weight="bold" />
                </Btn>
              </div>
            </>
          ) : (
            <>
              <div className="fw-hero__eyebrow">يوم جديد</div>
              <h2 className="fw-hero__title" id="hero-title">
                ابدأ من أول مهمة
              </h2>
              <p className="fw-hero__meta">مفيش مهام لسه. اكتب أول حاجة في دماغك وأنا أرتب باقي اليوم حوالينها.</p>
              <div className="fw-hero__actions">
                <Btn variant="primary" onClick={() => setQuick(true)}>
                  <Plus size={20} weight="bold" />
                  أضف مهمة
                </Btn>
              </div>
            </>
          )}
        </section>
      ) : null}

      {widgets.includes('progress') ? (
        <section className="fw-section">
          <Card i={1} className="fw-progress-card">
            <div className="fw-row-between">
              <div>
                <div className="fw-eyebrow">ماشي إزاي النهاردة</div>
                <div className="fw-progress-card__num fw-hero-num fw-num">{doneToday}</div>
                <div className="fw-meta">
                  خلصت من {totalForRing} · فاضل <span className="fw-num">{stats.open}</span>
                </div>
              </div>
              <Ring value={ringValue} size={112} stroke={9}>
                <div className="fw-num" style={{ fontSize: 22, fontWeight: 700 }}>
                  {Math.round(ringValue * 100)}%
                </div>
                <div className="fw-tiny" style={{ fontSize: 10, color: 'var(--fw-txt-34)' }}>
                  إنجاز اليوم
                </div>
              </Ring>
            </div>

            <div className="fw-stats" style={{ marginTop: 16 }}>
              <div className="fw-stat">
                <div className="fw-stat__label">متأخر</div>
                <div className={`fw-stat__value fw-num ${stats.overdue > 0 ? 'fw-red' : ''}`}>{stats.overdue}</div>
              </div>
              <div className="fw-stat">
                <div className="fw-stat__label">فاضل من يومك</div>
                <div className="fw-stat__value fw-num">{Math.round(free / 60)}س</div>
              </div>
            </div>
          </Card>
        </section>
      ) : null}

      {widgets.includes('plan') ? (
        <section className="fw-section">
          <div className="fw-section-head">
            <h2 className="fw-lead">خطة النهاردة</h2>
            <span className="fw-micro fw-num">{plan.length} بلوك</span>
          </div>
          {plan.length === 0 ? (
            <Empty title="مفيش حاجة متخططة" body="لما تضيف مهام بميعاد، الخطة هتترتب لوحدها هنا." />
          ) : (
            <Card i={2} tight className="fw-plan">
              {plan.map((block, idx) => (
                <div className="fw-plan__row" key={block.task.id}>
                  <span className={`fw-plan__mark ${idx === 0 ? 'is-now' : ''}`} aria-hidden="true" />
                  <div className="fw-plan__body">
                    <div className="fw-plan__title">{block.task.title}</div>
                    <div className="fw-plan__meta">
                      <span className="fw-num">{planLine(block)}</span>
                      <span className="fw-dot" aria-hidden="true" />
                      <span>{block.reason}</span>
                    </div>
                  </div>
                  {idx === 0 ? <span className="fw-chip fw-chip--sm fw-chip--on">دلوقتي</span> : null}
                </div>
              ))}
            </Card>
          )}
        </section>
      ) : null}

      {widgets.includes('money') ? (
        <section className="fw-section">
          <div className="fw-section-head">
            <h2 className="fw-lead">فلوس النهاردة</h2>
            <button type="button" className="fw-micro fw-gold" onClick={() => navigate('/money')}>
              التفاصيل
            </button>
          </div>
          <Card i={3} tight>
            {accounts.length === 0 ? (
              <Empty
                title="لسه مفيش حساب"
                body="افتح فلوس وأضف أول حساب، وبعدها كل حركة بتتسجل في مكانها."
                action={<Btn onClick={() => navigate('/money')}>افتح فلوس</Btn>}
              />
            ) : (
              <div className="fw-row-between">
                <div>
                  <div className="fw-eyebrow">اتصرف النهاردة</div>
                  <div className="fw-hero-num fw-num" style={{ fontSize: 34 }}>
                    {fmtMoney(spentToday)}
                  </div>
                  <div className="fw-meta">
                    الرصيد الكلي <span className="fw-num">{fmtMoney(balance)}</span>
                  </div>
                </div>
                <div style={{ width: 120 }}>
                  <Bars values={series} />
                  <div className="fw-tiny" style={{ fontSize: 10, color: 'var(--fw-txt-34)', textAlign: 'center', marginTop: 6 }}>
                    آخر ٧ أيام
                  </div>
                </div>
              </div>
            )}
          </Card>
        </section>
      ) : null}

      {stats.overdue > 0 ? (
        <section className="fw-section">
          <button type="button" className="fw-alert" onClick={() => navigate('/tasks')}>
            <span className="fw-alert__dot" aria-hidden="true" />
            فيه <span className="fw-num">{stats.overdue}</span>{' '}
            {stats.overdue === 1 ? 'مهمة متأخرة' : 'مهام متأخرة'} — افتح المهام وظبطها
          </button>
        </section>
      ) : null}

      <div style={{ height: 24 }} />
      <p className="fw-micro" style={{ textAlign: 'center' }}>
        {tasks.filter((t) => isOverdue(t, now)).length > 0 ? 'لسه فيه حاجات محتاجة منك' : 'يومك ماشي تمام'}
      </p>
    </div>
  )
}
