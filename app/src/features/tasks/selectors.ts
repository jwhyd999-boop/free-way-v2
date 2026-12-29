import type { Task } from '../../data/db'
import { daysBetween, endOfDay, startOfDay } from '../../lib/date'

export const PRIORITY_WEIGHT: Record<Task['priority'], number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
}

export const PRIORITY_LABEL: Record<Task['priority'], string> = {
  critical: 'حرجة',
  high: 'عالية',
  medium: 'متوسطة',
  low: 'منخفضة',
}

export const STATUS_LABEL: Record<Task['status'], string> = {
  inbox: 'الوارد',
  todo: 'مطلوبة',
  doing: 'شغال عليها',
  waiting: 'مستنية',
  done: 'خلصت',
  archived: 'مؤرشفة',
}

export function isOpen(task: Task): boolean {
  return task.status !== 'done' && task.status !== 'archived'
}

/** Overdue only after the logical day has ended — a task due today is not late. */
export function isOverdue(task: Task, now: Date): boolean {
  if (!isOpen(task) || !task.dueAt) return false
  return new Date(task.dueAt).getTime() < startOfDay(now).getTime()
}

export function isDueToday(task: Task, now: Date): boolean {
  if (!isOpen(task) || !task.dueAt) return false
  const due = new Date(task.dueAt)
  return due >= startOfDay(now) && due <= endOfDay(now)
}

export function isDueSoon(task: Task, now: Date, days = 3): boolean {
  if (!isOpen(task) || !task.dueAt) return false
  const due = new Date(task.dueAt)
  const diff = daysBetween(now, due)
  return diff >= 0 && diff <= days
}

export function subtaskProgress(task: Task): { done: number; total: number; ratio: number } {
  const total = task.subtasks.length
  const done = task.subtasks.filter((s) => s.done).length
  return { done, total, ratio: total === 0 ? 0 : done / total }
}

export function isBlocked(task: Task, all: Task[]): boolean {
  if (task.blockedBy.length === 0) return false
  const byId = new Map(all.map((t) => [t.id, t]))
  return task.blockedBy.some((id) => {
    const blocker = byId.get(id)
    return blocker ? isOpen(blocker) : false
  })
}

/**
 * Ranking for "what should I do now": urgency (how close the deadline is),
 * importance (priority), and the cost of putting it off (postpone count).
 * Pure, deterministic, and takes `now` so it is testable.
 */
export function rankScore(task: Task, now: Date): number {
  let score = PRIORITY_WEIGHT[task.priority] * 12
  if (task.pinned) score += 14
  if (task.status === 'doing') score += 10
  if (task.dueAt) {
    const diff = daysBetween(now, new Date(task.dueAt))
    if (diff < 0) score += 42 + Math.min(20, -diff * 2)
    else if (diff === 0) score += 30
    else if (diff === 1) score += 20
    else if (diff <= 3) score += 12
    else if (diff <= 7) score += 6
  } else {
    score -= 4
  }
  score += Math.min(12, task.postponeCount * 3)
  const { total, ratio } = subtaskProgress(task)
  if (total > 0 && ratio > 0 && ratio < 1) score += 6
  return score
}

export function rankTasks(tasks: Task[], now: Date): Task[] {
  return tasks
    .filter(isOpen)
    .slice()
    .sort((a, b) => rankScore(b, now) - rankScore(a, now))
}

export function nextTask(tasks: Task[], now: Date): Task | null {
  const ranked = rankTasks(tasks, now)
  return ranked[0] ?? null
}

export function reasonFor(task: Task, now: Date): string {
  if (task.dueAt) {
    const diff = daysBetween(now, new Date(task.dueAt))
    if (diff < 0) return `متأخرة ${-diff} ${-diff === 1 ? 'يوم' : 'أيام'}`
    if (diff === 0) return 'ميعادها النهاردة'
    if (diff === 1) return 'ميعادها بكرة'
    return `فاضل ${diff} أيام على ميعادها`
  }
  if (task.pinned) return 'مثبتة في الأول'
  if (task.priority === 'critical') return 'أولوية حرجة'
  if (task.priority === 'high') return 'أولوية عالية'
  return 'مفيش ميعاد ليها — ابدأها وخلصها'
}

export function counts(tasks: Task[], now: Date) {
  const open = tasks.filter(isOpen)
  return {
    open: open.length,
    done: tasks.filter((t) => t.status === 'done').length,
    overdue: open.filter((t) => isOverdue(t, now)).length,
    today: open.filter((t) => isDueToday(t, now)).length,
    doing: open.filter((t) => t.status === 'doing').length,
  }
}

/** Two scheduled tasks whose windows overlap. */
export function findConflicts(tasks: Task[]): { a: Task; b: Task }[] {
  const scheduled = tasks
    .filter((t) => isOpen(t) && t.startAt && t.estimateMin && t.estimateMin > 0)
    .slice()
    .sort((a, b) => new Date(a.startAt ?? 0).getTime() - new Date(b.startAt ?? 0).getTime())
  const out: { a: Task; b: Task }[] = []
  for (let i = 0; i < scheduled.length; i += 1) {
    const a = scheduled[i]
    if (!a || !a.startAt) continue
    const aStart = new Date(a.startAt).getTime()
    const aEnd = aStart + (a.estimateMin ?? 0) * 60000
    for (let j = i + 1; j < scheduled.length; j += 1) {
      const b = scheduled[j]
      if (!b || !b.startAt) continue
      const bStart = new Date(b.startAt).getTime()
      if (bStart >= aEnd) break
      const bEnd = bStart + (b.estimateMin ?? 0) * 60000
      if (bStart < aEnd && aStart < bEnd) out.push({ a, b })
    }
  }
  return out
}
