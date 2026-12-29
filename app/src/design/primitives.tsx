import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { X } from '@phosphor-icons/react/dist/csr/X'

/* ------------------------------------------------------------------ */
/* Card / Glass                                                        */
/* ------------------------------------------------------------------ */

export function Card({
  children,
  className = '',
  flip = false,
  quiet = false,
  tight = false,
  style,
  i,
}: {
  children: ReactNode
  className?: string
  flip?: boolean
  quiet?: boolean
  tight?: boolean
  style?: CSSProperties
  i?: number
}) {
  return (
    <div
      className={[
        'fw-card',
        flip ? 'fw-card--flip' : '',
        quiet ? 'fw-card--quiet' : '',
        tight ? 'fw-card--tight' : '',
        i !== undefined ? 'fw-in' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={i !== undefined ? { ...style, ['--i' as string]: i } : style}
    >
      {children}
    </div>
  )
}

export function Glass({ children, className = '', style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={`fw-glass ${className}`} style={style}>
      {children}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Button                                                              */
/* ------------------------------------------------------------------ */

type BtnProps = {
  children: ReactNode
  onClick?: () => void
  variant?: 'primary' | 'plain' | 'ghost' | 'danger'
  block?: boolean
  lg?: boolean
  disabled?: boolean
  type?: 'button' | 'submit'
  className?: string
  ariaLabel?: string
}

export function Btn({
  children,
  onClick,
  variant = 'plain',
  block,
  lg,
  disabled,
  type = 'button',
  className = '',
  ariaLabel,
}: BtnProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={[
        'fw-btn',
        `fw-btn--${variant}`,
        block ? 'fw-btn--block' : '',
        lg ? 'fw-btn--lg' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Chip                                                                */
/* ------------------------------------------------------------------ */

export function Chip({
  children,
  on,
  onClick,
  sm,
  as = 'button',
}: {
  children: ReactNode
  on?: boolean
  onClick?: () => void
  sm?: boolean
  as?: 'button' | 'span'
}) {
  const cls = ['fw-chip', sm ? 'fw-chip--sm' : '', on ? 'fw-chip--on' : ''].filter(Boolean).join(' ')
  if (as === 'span') return <span className={cls}>{children}</span>
  return (
    <button type="button" className={cls} aria-pressed={!!on} onClick={onClick}>
      {children}
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Stat                                                                */
/* ------------------------------------------------------------------ */

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="fw-stat">
      <div className="fw-stat__label">{label}</div>
      <div className="fw-stat__value fw-num">{value}</div>
      {hint ? <div className="fw-micro" style={{ marginTop: 2 }}>{hint}</div> : null}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Ring                                                                */
/* ------------------------------------------------------------------ */

export function Ring({
  value,
  size = 132,
  stroke = 10,
  children,
}: {
  value: number
  size?: number
  stroke?: number
  children?: ReactNode
}) {
  const id = useId().replace(/:/g, '')
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const clamped = Math.max(0, Math.min(1, value))
  const offset = c * (1 - clamped)
  return (
    <div className="fw-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <defs>
          <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--fw-gold-4)" />
            <stop offset="55%" stopColor="var(--fw-gold)" />
            <stop offset="100%" stopColor="var(--fw-gold-3)" />
          </linearGradient>
        </defs>
        <circle className="fw-ring__track" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} />
        <circle
          className="fw-ring__bar"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#g${id})`}
          strokeWidth={stroke}
          strokeDasharray={c}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="fw-ring__label">{children}</div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Sheet                                                               */
/* ------------------------------------------------------------------ */

export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
}) {
  const ref = useRef<HTMLDivElement | null>(null)
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    // focus the first field if there is one, so a sheet opens ready to type
    const first =
      ref.current?.querySelector<HTMLElement>('input:not([type="file"]), textarea, [contenteditable="true"]') ??
      ref.current?.querySelector<HTMLElement>('button, [tabindex]:not([tabindex="-1"])')
    first?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab' && ref.current) {
        const items = Array.from(
          ref.current.querySelectorAll<HTMLElement>('button, input, textarea, select, a[href], [tabindex]:not([tabindex="-1"])'),
        ).filter((el) => !el.hasAttribute('disabled'))
        if (items.length === 0) return
        const firstEl = items[0]
        const lastEl = items[items.length - 1]
        if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault()
          firstEl?.focus()
        } else if (e.shiftKey && document.activeElement === firstEl) {
          e.preventDefault()
          lastEl?.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (!open) return null
  return createPortal(
    <>
      <div className="fw-sheet-backdrop" onClick={onClose} aria-hidden="true" />
      <div className="fw-sheet" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={ref}>
        <div className="fw-sheet__grip" aria-hidden="true" />
        <div className="fw-sheet__head">
          <h2 id={titleId} className="fw-lead">
            {title}
          </h2>
          <button type="button" className="fw-btn fw-btn--ghost" onClick={onClose} aria-label="إغلاق">
            <X size={20} weight="bold" />
          </button>
        </div>
        <div className="fw-sheet__body">{children}</div>
        {footer ? <div className="fw-sheet__foot">{footer}</div> : null}
      </div>
    </>,
    document.body,
  )
}

/* ------------------------------------------------------------------ */
/* Empty                                                               */
/* ------------------------------------------------------------------ */

export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="fw-empty">
      <div className="fw-empty__title">{title}</div>
      <div className="fw-empty__body">{body}</div>
      {action ? <div style={{ marginTop: 16 }}>{action}</div> : null}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Toast                                                               */
/* ------------------------------------------------------------------ */

type Toast = { id: number; message: string; actionLabel?: string; action?: () => void }
type ToastCtx = { toast: (message: string, opts?: { actionLabel?: string; action?: () => void }) => void }

const ToastContext = createContext<ToastCtx>({ toast: () => undefined })

export function useToast() {
  return useContext(ToastContext)
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([])
  const seq = useRef(0)

  const toast = useCallback((message: string, opts?: { actionLabel?: string; action?: () => void }) => {
    seq.current += 1
    const id = seq.current
    setItems((list) => [...list.slice(-2), { id, message, ...opts }])
    window.setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), opts ? 6000 : 3200)
  }, [])

  const value = useMemo(() => ({ toast }), [toast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fw-toasts" aria-live="polite">
        {items.map((t) => (
          <div className="fw-toast" key={t.id}>
            <span>{t.message}</span>
            {t.actionLabel && t.action ? (
              <button
                type="button"
                className="fw-toast__action"
                onClick={() => {
                  t.action?.()
                  setItems((list) => list.filter((x) => x.id !== t.id))
                }}
              >
                {t.actionLabel}
              </button>
            ) : null}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

/* ------------------------------------------------------------------ */
/* SwipeRow                                                            */
/* ------------------------------------------------------------------ */

export function SwipeRow({ children, onDelete }: { children: ReactNode; onDelete: () => void }) {
  const [dx, setDx] = useState(0)
  const start = useRef<{ x: number; y: number; locked: boolean } | null>(null)
  const width = 96

  const onPointerDown = (e: React.PointerEvent) => {
    start.current = { x: e.clientX, y: e.clientY, locked: false }
  }
  const onPointerMove = (e: React.PointerEvent) => {
    if (!start.current) return
    const deltaX = e.clientX - start.current.x
    const deltaY = e.clientY - start.current.y
    if (!start.current.locked) {
      if (Math.abs(deltaX) < 8) return
      if (Math.abs(deltaY) > Math.abs(deltaX)) {
        start.current = null
        return
      }
      start.current.locked = true
    }
    // RTL: swiping toward the start edge (right in RTL = positive clientX) reveals delete
    const next = Math.max(0, Math.min(width, deltaX))
    setDx(next)
  }
  const onPointerUp = () => {
    if (dx > width * 0.6) {
      setDx(width)
      onDelete()
      window.setTimeout(() => setDx(0), 220)
    } else {
      setDx(0)
    }
    start.current = null
  }

  return (
    <div className="fw-swipe">
      <div className="fw-swipe__behind" aria-hidden="true">
        حذف
      </div>
      <div
        className="fw-swipe__front"
        style={{ transform: `translateX(${dx}px)` }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {children}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Bars (hand-drawn chart)                                             */
/* ------------------------------------------------------------------ */

export function Bars({ values, max }: { values: number[]; max?: number }) {
  const top = max ?? Math.max(1, ...values)
  return (
    <div className="fw-bars" aria-hidden="true">
      {values.map((v, idx) => (
        <div
          key={idx}
          className={`fw-bars__bar ${v > 0 ? 'fw-bars__bar--on' : ''}`}
          style={{ height: `${Math.max(4, (v / top) * 100)}%`, opacity: v > 0 ? 1 : 0.5 }}
        />
      ))}
    </div>
  )
}
