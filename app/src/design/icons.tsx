/* Hand-drawn two-tone icons for the shelf. 24×24, a solid body layer at low
   opacity plus a crisp stroke layer, so the icon still reads at 22px. */

type P = { size?: number; active?: boolean }

const body = 'rgba(246,243,238,0.22)'

function frame(size: number) {
  return { width: size, height: size, viewBox: '0 0 24 24', fill: 'none' as const, 'aria-hidden': true }
}

export function IconToday({ size = 24, active = false }: P) {
  return (
    <svg {...frame(size)}>
      <path d="M4 17.5a8 8 0 0 1 16 0Z" fill={active ? 'var(--fw-gold-22)' : body} />
      <path
        d="M3.2 18.2h17.6M6.4 14.6a5.6 5.6 0 0 1 11.2 0"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path d="M12 3.4v2.6M5.6 5.9 7.4 7.7M18.4 5.9l-1.8 1.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}

export function IconTasks({ size = 24, active = false }: P) {
  return (
    <svg {...frame(size)}>
      <rect x="3.2" y="4.2" width="6.4" height="6.4" rx="2.6" fill={active ? 'var(--fw-gold-22)' : body} />
      <rect x="3.2" y="13.4" width="6.4" height="6.4" rx="2.6" fill={active ? 'var(--fw-gold-22)' : body} />
      <path d="M5.4 7.4 6.7 8.7 8.9 5.9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5.4 16.6 6.7 17.9 8.9 15.1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12.8 7.4h7.6M12.8 16.6h7.6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}

export function IconMoney({ size = 24, active = false }: P) {
  return (
    <svg {...frame(size)}>
      <ellipse cx="12" cy="8.4" rx="6.4" ry="3.2" fill={active ? 'var(--fw-gold-22)' : body} />
      <path
        d="M5.6 8.4v7.2c0 1.8 2.9 3.2 6.4 3.2s6.4-1.4 6.4-3.2V8.4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path d="M5.6 12c0 1.8 2.9 3.2 6.4 3.2s6.4-1.4 6.4-3.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="12" cy="8.4" r="1.5" fill="currentColor" />
    </svg>
  )
}

export function IconBoards({ size = 24, active = false }: P) {
  return (
    <svg {...frame(size)}>
      <rect x="3.2" y="4.6" width="5" height="14.8" rx="2.4" fill={active ? 'var(--fw-gold-22)' : body} />
      <rect x="9.5" y="4.6" width="5" height="9.6" rx="2.4" fill={active ? 'var(--fw-gold-22)' : body} />
      <rect x="15.8" y="4.6" width="5" height="12.2" rx="2.4" fill={active ? 'var(--fw-gold-22)' : body} />
      <path d="M4.4 7.2h2.6M10.7 7.2h2.6M17 7.2h2.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

export function IconKnowledge({ size = 24, active = false }: P) {
  return (
    <svg {...frame(size)}>
      <path d="M6 3.6h7.6L18.8 8.8v11.6H6z" fill={active ? 'var(--fw-gold-22)' : body} />
      <path
        d="M6 3.6h7.6L18.8 8.8v11.6H6z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path d="M13.2 3.8v5.2h5.2" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M8.8 12.6h6.4M8.8 16h4.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

/* The mark: one stroke that starts low, bends, and leaves the frame as an arrow. */
export function Mark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="mk" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="var(--fw-gold-3)" />
          <stop offset="55%" stopColor="var(--fw-gold)" />
          <stop offset="100%" stopColor="var(--fw-gold-4)" />
        </linearGradient>
      </defs>
      <path
        d="M7 31c6.5 0 9.5-4.5 11.5-9.5S23 11 30.5 10"
        stroke="url(#mk)"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <path d="M25.6 6.6 33 9.7l-4.4 6.6" stroke="url(#mk)" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
