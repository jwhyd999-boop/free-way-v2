import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowDownLeft } from '@phosphor-icons/react/dist/csr/ArrowDownLeft'
import { ArrowUpRight } from '@phosphor-icons/react/dist/csr/ArrowUpRight'
import { Backspace } from '@phosphor-icons/react/dist/csr/Backspace'
import { Plus } from '@phosphor-icons/react/dist/csr/Plus'
import { Wallet } from '@phosphor-icons/react/dist/csr/Wallet'
import { db, type Account, type Txn } from '../../data/db'
import { addAccount, addTxn, deleteAccount, deleteTxn, restoreTxn, setBudget } from '../../data/repo'
import { Btn, Card, Chip, Empty, Sheet, SwipeRow, useToast } from '../../design/primitives'
import { fmtDayRelative, fmtTime } from '../../lib/date'
import { fmtMoney, toMinor } from '../../lib/util'
import {
  balanceOf,
  budgetLines,
  byCategory,
  CATEGORIES,
  groupByDay,
  inRange,
  periodRange,
  totalBalance,
  totals,
  type Period,
} from './selectors'

const PERIOD_LABEL: Record<Period, string> = { day: 'يوم', week: 'أسبوع', month: 'شهر', year: 'سنة' }
const KIND_LABEL: Record<Account['kind'], string> = { cash: 'كاش', bank: 'بنك', wallet: 'محفظة' }

export function MoneyScreen() {
  const now = useMemo(() => new Date(), [])
  const accounts = useLiveQuery(() => db.accounts.toArray(), [], [])
  const txns = useLiveQuery(() => db.txns.toArray(), [], [])
  const budgets = useLiveQuery(() => db.budgets.toArray(), [], [])
  const [period, setPeriod] = useState<Period>('month')
  const [txnOpen, setTxnOpen] = useState(false)
  const [accOpen, setAccOpen] = useState(false)
  const [budgetOpen, setBudgetOpen] = useState(false)

  const range = periodRange(period, now)
  const scoped = inRange(txns, range.from, range.to)
  const sum = totals(scoped)
  const slices = byCategory(scoped, 'out')
  const balance = totalBalance(accounts, txns)
  const days = groupByDay(scoped)
  const lines = budgetLines(budgets, txns, now)

  return (
    <div className="fw-screen">
      <header className="fw-head">
        <div className="fw-row-between">
          <div>
            <div className="fw-eyebrow">فلوس</div>
            <h1 className="fw-display fw-num">{fmtMoney(balance)}</h1>
            <div className="fw-meta">
              عبر <span className="fw-num">{accounts.length}</span> {accounts.length === 1 ? 'حساب' : 'حسابات'}
            </div>
          </div>
          <Btn variant="primary" className="fw-btn--icon" onClick={() => setTxnOpen(true)} ariaLabel="أضف حركة">
            <Plus size={20} weight="bold" />
          </Btn>
        </div>
      </header>

      {accounts.length === 0 ? (
        <Empty
          title="ابدأ بأول حساب"
          body="كاش في جيبك، أو حساب في البنك، أو محفظة على الموبايل. ضيف الرصيد اللي فيه دلوقتي."
          action={
            <Btn variant="primary" onClick={() => setAccOpen(true)}>
              <Wallet size={18} weight="duotone" />
              أضف حساب
            </Btn>
          }
        />
      ) : (
        <>
          <div className="fw-scroll-x" style={{ marginTop: 4 }}>
            <div className="fw-acc-row">
              {accounts.map((a) => (
                <button key={a.id} type="button" className="fw-acc" onClick={() => setAccOpen(true)}>
                  <span className="fw-acc__kind">{KIND_LABEL[a.kind]}</span>
                  <span className="fw-acc__name">{a.name}</span>
                  <span className="fw-acc__bal fw-num">{fmtMoney(balanceOf(a, txns))}</span>
                </button>
              ))}
              <button type="button" className="fw-acc fw-acc--add" onClick={() => setAccOpen(true)}>
                <Plus size={20} />
                <span className="fw-acc__name">حساب جديد</span>
              </button>
            </div>
          </div>

          <div className="fw-seg" style={{ marginTop: 18 }} role="group" aria-label="الفترة">
            {(Object.keys(PERIOD_LABEL) as Period[]).map((p) => (
              <button
                key={p}
                type="button"
                className="fw-seg__item"
                aria-pressed={period === p}
                onClick={() => setPeriod(p)}
              >
                {PERIOD_LABEL[p]}
              </button>
            ))}
          </div>

          <Card className="fw-in" i={0} style={{ marginTop: 14 }}>
            <div className="fw-row-between">
              <div>
                <div className="fw-eyebrow">اتصرف</div>
                <div className="fw-hero-num fw-num" style={{ fontSize: 38 }}>
                  {fmtMoney(sum.expense)}
                </div>
                <div className="fw-meta">
                  دخل <span className="fw-num fw-gold">{fmtMoney(sum.income)}</span>
                </div>
              </div>
              <Donut slices={slices} total={sum.expense} />
            </div>

            {slices.length > 0 ? (
              <ul className="fw-legend">
                {slices.slice(0, 4).map((s, idx) => (
                  <li key={s.category}>
                    <span className="fw-legend__dot" data-i={idx % 4} aria-hidden="true" />
                    <span className="fw-legend__name">{s.category}</span>
                    <span className="fw-legend__val fw-num">{fmtMoney(s.total)}</span>
                    <span className="fw-legend__share fw-num">{Math.round(s.share * 100)}%</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="fw-micro" style={{ marginTop: 14 }}>
                مفيش مصاريف في الفترة دي.
              </p>
            )}
          </Card>

          {lines.length > 0 ? (
            <section className="fw-section">
              <div className="fw-section-head">
                <h2 className="fw-lead">ميزانية الشهر</h2>
                <button type="button" className="fw-micro fw-gold" onClick={() => setBudgetOpen(true)}>
                  ظبط
                </button>
              </div>
              <Card tight>
                {lines.map((l) => (
                  <div key={l.category} className="fw-budget">
                    <div className="fw-row-between">
                      <span>{l.category}</span>
                      <span className={`fw-num ${l.remaining < 0 ? 'fw-red' : 'fw-muted'}`}>
                        {fmtMoney(l.remaining)} فاضل
                      </span>
                    </div>
                    <div className="fw-budget__bar">
                      <div
                        className={`fw-budget__fill ${l.ratio > 1 ? 'is-over' : ''}`}
                        style={{ width: `${Math.min(100, Math.round(l.ratio * 100))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </Card>
            </section>
          ) : (
            <button type="button" className="fw-linkrow" onClick={() => setBudgetOpen(true)}>
              <Plus size={16} /> حدد ميزانية شهرية لكل نوع مصروف
            </button>
          )}

          <section className="fw-section">
            <div className="fw-section-head">
              <h2 className="fw-lead">الحركات</h2>
              <span className="fw-micro fw-num">{scoped.length}</span>
            </div>
            {days.length === 0 ? (
              <Empty title="مفيش حركات" body="أول حركة تضيفها هتظهر هنا، مقسومة باليوم." />
            ) : (
              days.map((day) => (
                <div key={day.key} className="fw-day-group">
                  <div className="fw-day-group__head">
                    <span>{fmtDayRelative(new Date(`${day.key}T12:00:00`), now)}</span>
                    <span className="fw-num">{fmtMoney(day.total)}</span>
                  </div>
                  <ul className="fw-list">
                    {day.rows.map((t) => (
                      <li key={t.id}>
                        <SwipeRow
                          onDelete={() => {
                            void deleteTxn(t.id).then((removed) => {
                              if (removed) window.dispatchEvent(new CustomEvent('fw:txn-deleted', { detail: removed }))
                            })
                          }}
                        >
                          <TxnRow txn={t} accounts={accounts} />
                        </SwipeRow>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}
          </section>
        </>
      )}

      <AddTxnSheet open={txnOpen} onClose={() => setTxnOpen(false)} accounts={accounts} />
      <AddAccountSheet open={accOpen} onClose={() => setAccOpen(false)} accounts={accounts} txns={txns} />
      <BudgetSheet open={budgetOpen} onClose={() => setBudgetOpen(false)} />
      <UndoDelete />
    </div>
  )
}

/* ------------------------------------------------------------------ */

function TxnRow({ txn, accounts }: { txn: Txn; accounts: Account[] }) {
  const from = accounts.find((a) => a.id === txn.accountId)
  const to = accounts.find((a) => a.id === txn.toAccountId)
  const isIn = txn.kind === 'in'
  return (
    <div className="fw-txn">
      <span className={`fw-txn__icon ${isIn ? 'is-in' : txn.kind === 'move' ? 'is-move' : ''}`}>
        {isIn ? <ArrowDownLeft size={18} weight="bold" /> : <ArrowUpRight size={18} weight="bold" />}
      </span>
      <div className="fw-txn__main">
        <div className="fw-txn__title">{txn.note?.trim() || txn.category}</div>
        <div className="fw-txn__meta">
          {txn.kind === 'move' ? `${from?.name ?? ''} ← ${to?.name ?? ''}` : (from?.name ?? '')} · {fmtTime(new Date(txn.at))}
        </div>
      </div>
      <span className={`fw-txn__amount fw-num ${isIn ? 'is-in' : ''}`}>
        {isIn ? '+' : txn.kind === 'out' ? '−' : ''}
        {fmtMoney(txn.amount)}
      </span>
    </div>
  )
}

function Donut({ slices, total }: { slices: { category: string; total: number; share: number }[]; total: number }) {
  const size = 108
  const stroke = 12
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  let acc = 0
  const colors = ['var(--fw-gold)', 'var(--fw-gold-2)', 'var(--fw-gold-3)', 'var(--fw-blue)']
  return (
    <div className="fw-donut" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--fw-fill-2)" strokeWidth={stroke} />
        {slices.slice(0, 4).map((s, idx) => {
          const len = c * s.share
          const dash = `${len} ${c - len}`
          const offset = -acc * c
          acc += s.share
          return (
            <circle
              key={s.category}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={colors[idx % colors.length]}
              strokeWidth={stroke}
              strokeDasharray={dash}
              strokeDashoffset={offset}
              strokeLinecap="butt"
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          )
        })}
      </svg>
      <div className="fw-donut__label">
        <div className="fw-num" style={{ fontSize: 15, fontWeight: 700 }}>
          {total > 0 ? `${Math.round((slices[0]?.share ?? 0) * 100)}%` : '—'}
        </div>
        <div style={{ fontSize: 9, color: 'var(--fw-txt-34)' }}>{slices[0]?.category ?? 'مفيش'}</div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'] as const

function AddTxnSheet({ open, onClose, accounts }: { open: boolean; onClose: () => void; accounts: Account[] }) {
  const { toast } = useToast()
  const [kind, setKind] = useState<Txn['kind']>('out')
  const [amount, setAmount] = useState('')
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '')
  const [toId, setToId] = useState(accounts[1]?.id ?? '')
  const [category, setCategory] = useState<string>('أكل وشرب')
  const [note, setNote] = useState('')

  const reset = () => {
    setAmount('')
    setNote('')
    setKind('out')
  }

  const press = (key: string) => {
    if (key === 'del') return setAmount((v) => v.slice(0, -1))
    if (key === '.') return setAmount((v) => (v.includes('.') ? v : v === '' ? '0.' : `${v}.`))
    setAmount((v) => {
      const next = v === '0' ? key : v + key
      return next.length > 9 ? v : next
    })
  }

  const value = Number(amount || '0')
  const disabled = !accountId || value <= 0 || (kind === 'move' && !toId)

  const save = async () => {
    if (disabled) return
    await addTxn({
      accountId,
      toAccountId: kind === 'move' ? toId : null,
      kind,
      amount: toMinor(value),
      category: kind === 'move' ? 'تحويل' : category,
      note: note.trim() || null,
    })
    toast('اتسجلت')
    reset()
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="حركة جديدة"
      footer={
        <Btn variant="primary" block lg onClick={save} disabled={disabled}>
          سجّل
        </Btn>
      }
    >
      <div className="fw-seg" role="group" aria-label="نوع الحركة">
        <button type="button" className="fw-seg__item" aria-pressed={kind === 'out'} onClick={() => setKind('out')}>
          خارج
        </button>
        <button type="button" className="fw-seg__item" aria-pressed={kind === 'in'} onClick={() => setKind('in')}>
          داخل
        </button>
        <button type="button" className="fw-seg__item" aria-pressed={kind === 'move'} onClick={() => setKind('move')}>
          تحويل
        </button>
      </div>

      <div className="fw-amount" aria-live="polite">
        <span className="fw-amount__cur">ج.م</span>
        <span className="fw-amount__num fw-num">{amount || '0'}</span>
      </div>

      <div className="fw-keypad">
        {KEYS.map((k) => (
          <button key={k} type="button" className="fw-key" onClick={() => press(k)} aria-label={k === 'del' ? 'مسح' : k}>
            {k === 'del' ? <Backspace size={20} /> : k}
          </button>
        ))}
      </div>

      <div className="fw-field-group">
        <span className="fw-label">{kind === 'move' ? 'من حساب' : 'الحساب'}</span>
        <div className="fw-chips">
          {accounts.map((a) => (
            <Chip key={a.id} on={accountId === a.id} onClick={() => setAccountId(a.id)}>
              {a.name}
            </Chip>
          ))}
        </div>
      </div>

      {kind === 'move' ? (
        <div className="fw-field-group">
          <span className="fw-label">لحساب</span>
          <div className="fw-chips">
            {accounts
              .filter((a) => a.id !== accountId)
              .map((a) => (
                <Chip key={a.id} on={toId === a.id} onClick={() => setToId(a.id)}>
                  {a.name}
                </Chip>
              ))}
          </div>
        </div>
      ) : (
        <div className="fw-field-group">
          <span className="fw-label">النوع</span>
          <div className="fw-chips fw-chips--wrap">
            {CATEGORIES.filter((c) => (kind === 'in' ? c === 'دخل' || c === 'أخرى' : c !== 'دخل')).map((c) => (
              <Chip key={c} on={category === c} onClick={() => setCategory(c)}>
                {c}
              </Chip>
            ))}
          </div>
        </div>
      )}

      <div className="fw-field-group">
        <label className="fw-label" htmlFor="txn-note">
          ملاحظة
        </label>
        <input
          id="txn-note"
          className="fw-field"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="اختياري"
        />
      </div>
    </Sheet>
  )
}

function AddAccountSheet({ open, onClose, accounts, txns }: { open: boolean; onClose: () => void; accounts: Account[]; txns: Txn[] }) {
  const { toast } = useToast()
  const [name, setName] = useState('')
  const [kind, setKind] = useState<Account['kind']>('cash')
  const [start, setStart] = useState('')

  const save = async () => {
    if (!name.trim()) return
    await addAccount({ name, kind, start: toMinor(Number(start || '0')) })
    toast('الحساب اتضاف')
    setName('')
    setStart('')
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="حساب جديد"
      footer={
        <Btn variant="primary" block lg onClick={save} disabled={!name.trim()}>
          أضف الحساب
        </Btn>
      }
    >
      <div className="fw-field-group">
        <label className="fw-label" htmlFor="acc-name">
          اسم الحساب
        </label>
        <input
          id="acc-name"
          className="fw-field"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="مثال: كاش، CIB، فودافون كاش"
        />
      </div>

      <div className="fw-field-group">
        <span className="fw-label">النوع</span>
        <div className="fw-chips">
          {(Object.keys(KIND_LABEL) as Account['kind'][]).map((k) => (
            <Chip key={k} on={kind === k} onClick={() => setKind(k)}>
              {KIND_LABEL[k]}
            </Chip>
          ))}
        </div>
      </div>

      <div className="fw-field-group">
        <label className="fw-label" htmlFor="acc-start">
          الرصيد الحالي
        </label>
        <input
          id="acc-start"
          className="fw-field fw-num"
          inputMode="decimal"
          value={start}
          onChange={(e) => setStart(e.target.value)}
          placeholder="0"
        />
      </div>

      {accounts.length > 0 ? (
        <div className="fw-field-group">
          <span className="fw-label">حساباتك</span>
          <ul className="fw-list">
            {accounts.map((a) => (
              <li key={a.id} className="fw-listrow">
                <div className="fw-listrow__main">
                  <div className="fw-listrow__title">{a.name}</div>
                  <div className="fw-micro">
                    {KIND_LABEL[a.kind]} · <span className="fw-num">{fmtMoney(balanceOf(a, txns))}</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="fw-btn fw-btn--ghost"
                  onClick={() => {
                    void deleteAccount(a.id).then(() => toast('الحساب وحركاته اتمسحوا'))
                  }}
                  aria-label={`امسح ${a.name}`}
                >
                  حذف
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Sheet>
  )
}

function BudgetSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const budgets = useLiveQuery(() => db.budgets.toArray(), [], [])
  const [category, setCategory] = useState<string>('أكل وشرب')
  const [amount, setAmount] = useState('')
  const { toast } = useToast()

  const save = async () => {
    const value = Number(amount || '0')
    if (value <= 0) return
    await setBudget(category, toMinor(value))
    toast('الميزانية اتظبطت')
    setAmount('')
  }

  return (
    <Sheet open={open} onClose={onClose} title="ميزانية شهرية">
      <div className="fw-field-group">
        <span className="fw-label">النوع</span>
        <div className="fw-chips fw-chips--wrap">
          {CATEGORIES.filter((c) => c !== 'دخل').map((c) => (
            <Chip key={c} on={category === c} onClick={() => setCategory(c)}>
              {c}
            </Chip>
          ))}
        </div>
      </div>
      <div className="fw-field-group">
        <label className="fw-label" htmlFor="b-amount">
          الحد الشهري
        </label>
        <input
          id="b-amount"
          className="fw-field fw-num"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0"
        />
      </div>
      <Btn variant="primary" block onClick={save} disabled={Number(amount || '0') <= 0}>
        احفظ
      </Btn>
      {budgets.length > 0 ? (
        <ul className="fw-list" style={{ marginTop: 16 }}>
          {budgets.map((b) => (
            <li key={b.id} className="fw-listrow">
              <div className="fw-listrow__main">
                <div className="fw-listrow__title">{b.category}</div>
                <div className="fw-micro fw-num">{fmtMoney(b.amount)}</div>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </Sheet>
  )
}

/** Undo for a deleted transaction, wired through a window event so the row stays dumb. */
function UndoDelete() {
  const { toast } = useToast()
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<Txn>).detail
      toast('الحركة اتمسحت', {
        actionLabel: 'رجّعها',
        action: () => {
          void restoreTxn(detail)
        },
      })
    }
    window.addEventListener('fw:txn-deleted', handler)
    return () => window.removeEventListener('fw:txn-deleted', handler)
  }, [toast])
  return null
}
