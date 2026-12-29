import type { EventRow, Task } from '../../data/db'
import { AR_DAYS_SHORT, dayKey, fmtTime, startOfDay } from '../../lib/date'

export function monthMatrix(now: Date, weekStart = 6): Date[][] {
  const first = new Date(now.getFullYear(), now.getMonth(), 1)
  const startOffset = (first.getDay() - weekStart + 7) % 7
  const start = new Date(first)
  start.setDate(first.getDate() - startOffset)
  const weeks: Date[][] = []
  for (let w = 0; w < 6; w += 1) {
    const row: Date[] = []
    for (let d = 0; d < 7; d += 1) {
      const day = new Date(start)
      day.setDate(start.getDate() + w * 7 + d)
      row.push(day)
    }
    weeks.push(row)
  }
  return weeks
}

export function weekdayLabels(weekStart = 6): string[] {
  return Array.from({ length: 7 }, (_, i) => AR_DAYS_SHORT[(weekStart + i) % 7] ?? '')
}

export type DayItem = { id: string; title: string; at: Date; kind: 'event' | 'task'; done: boolean }

export function itemsForDay(day: Date, events: EventRow[], tasks: Task[]): DayItem[] {
  const key = dayKey(day)
  const items: DayItem[] = []
  for (const e of events) {
    if (dayKey(new Date(e.startAt)) === key) {
      items.push({ id: e.id, title: e.title, at: new Date(e.startAt), kind: 'event', done: false })
    }
  }
  for (const t of tasks) {
    if (t.dueAt && dayKey(new Date(t.dueAt)) === key && t.status !== 'archived') {
      items.push({ id: t.id, title: t.title, at: new Date(t.dueAt), kind: 'task', done: t.status === 'done' })
    }
  }
  return items.sort((a, b) => a.at.getTime() - b.at.getTime())
}

export function countByDay(events: EventRow[], tasks: Task[]): Map<string, number> {
  const map = new Map<string, number>()
  for (const e of events) {
    const k = dayKey(new Date(e.startAt))
    map.set(k, (map.get(k) ?? 0) + 1)
  }
  for (const t of tasks) {
    if (!t.dueAt || t.status === 'done' || t.status === 'archived') continue
    const k = dayKey(new Date(t.dueAt))
    map.set(k, (map.get(k) ?? 0) + 1)
  }
  return map
}

export function dayLabel(d: Date, now: Date): string {
  if (dayKey(d) === dayKey(now)) return 'النهاردة'
  const tomorrow = new Date(now)
  tomorrow.setDate(now.getDate() + 1)
  if (dayKey(d) === dayKey(tomorrow)) return 'بكرة'
  return `${d.getDate()} ${['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'][d.getMonth()]}`
}

export function timeLabel(item: DayItem): string {
  const d = startOfDay(item.at)
  const isEnd = item.at.getHours() === 23 && item.at.getMinutes() === 59
  if (isEnd) return 'ميعاد'
  void d
  return fmtTime(item.at)
}
