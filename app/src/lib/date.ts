/* Dates, in Arabic, with Latin digits everywhere. */

export const AR_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
]

export const AR_DAYS = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت']

export const AR_DAYS_SHORT = ['حد', 'تن', 'تل', 'أر', 'خم', 'جم', 'سب']

const pad = (n: number) => (n < 10 ? `0${n}` : String(n))

/** Local calendar day key: YYYY-MM-DD. Never UTC — a day boundary is local. */
export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function fromDayKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1, 0, 0, 0, 0)
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0)
}

/** A due date is a deadline: the end of the local day, not its midnight. */
export function endOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999)
}

export function addDays(d: Date, n: number): Date {
  const next = new Date(d)
  next.setDate(next.getDate() + n)
  return next
}

export function startOfWeek(d: Date, weekStart = 6): Date {
  const s = startOfDay(d)
  const diff = (s.getDay() - weekStart + 7) % 7
  return addDays(s, -diff)
}

export function daysBetween(a: Date, b: Date): number {
  const ms = startOfDay(b).getTime() - startOfDay(a).getTime()
  return Math.round(ms / 86400000)
}

export function fmtDate(d: Date): string {
  return `${d.getDate()} ${AR_MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

export function fmtDateShort(d: Date): string {
  return `${d.getDate()} ${AR_MONTHS[d.getMonth()]}`
}

export function fmtTime(d: Date): string {
  const h24 = d.getHours()
  const m = d.getMinutes()
  const h = h24 % 12 === 0 ? 12 : h24 % 12
  const suffix = h24 < 12 ? 'ص' : 'م'
  return `${h}:${pad(m)} ${suffix}`
}

export function fmtDayRelative(d: Date, now: Date): string {
  const diff = daysBetween(now, d)
  if (diff === 0) return 'النهاردة'
  if (diff === 1) return 'بكرة'
  if (diff === -1) return 'إمبارح'
  if (diff === 2) return 'بعد بكرة'
  if (diff > 1 && diff < 7) return AR_DAYS[d.getDay()] ?? ''
  return fmtDateShort(d)
}

export function greeting(now: Date): string {
  const h = now.getHours()
  if (h < 12) return 'صباح الخير'
  if (h < 17) return 'مساء الخير'
  return 'مساء الخير'
}

export function minutesOfDay(d: Date): number {
  return d.getHours() * 60 + d.getMinutes()
}

export function hhmmToMinutes(v: string): number {
  const [h, m] = v.split(':').map(Number)
  return (h ?? 0) * 60 + (m ?? 0)
}

export function minutesToHHMM(v: number): string {
  const h = Math.floor(v / 60)
  const m = Math.round(v % 60)
  return `${pad(h)}:${pad(m)}`
}

/** "3:40 م" from minutes-of-day */
export function fmtMinutes(v: number): string {
  const d = new Date(2000, 0, 1, Math.floor(v / 60), Math.round(v % 60))
  return fmtTime(d)
}

export function durationLabel(minutes: number): string {
  if (minutes < 60) return `${Math.round(minutes)} دقيقة`
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  if (m === 0) return h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : `${h} ساعات`
  return `${h} س و${m} د`
}

export function isSameDay(a: Date, b: Date): boolean {
  return dayKey(a) === dayKey(b)
}
