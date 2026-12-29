import type { Settings, Task } from '../../data/db'
import { fmtMinutes, startOfDay } from '../../lib/date'
import { isOpen, rankTasks } from '../tasks/selectors'

export type PlanBlock = { task: Task; startMin: number; endMin: number; reason: string }

/**
 * Compose the day: take the ranked open tasks, give each its estimate (or a
 * 30-minute default), and lay them inside the working window without
 * overlapping. Pure — takes `now` and `settings`.
 */
export function buildPlan(tasks: Task[], now: Date, settings: Settings): PlanBlock[] {
  const ranked = rankTasks(tasks, now)
  const dayEnd = settings.workEnd
  let cursor = Math.max(settings.workStart, now.getHours() * 60 + now.getMinutes())
  const blocks: PlanBlock[] = []

  for (const task of ranked) {
    const minutes = task.estimateMin && task.estimateMin > 0 ? task.estimateMin : 30
    if (cursor + minutes > dayEnd + 120) break
    const startMin = cursor
    const endMin = cursor + minutes
    blocks.push({
      task,
      startMin,
      endMin,
      reason: task.dueAt ? 'ميعادها قريب' : task.priority === 'critical' ? 'أولوية حرجة' : 'مكمّلة لليوم',
    })
    cursor = endMin + 10
    if (blocks.length >= 5) break
  }
  return blocks
}

export function freeMinutes(tasks: Task[], now: Date, settings: Settings): number {
  const dayStart = startOfDay(now)
  const nowMin = (now.getTime() - dayStart.getTime()) / 60000
  const leftInDay = Math.max(0, settings.workEnd - Math.max(settings.workStart, nowMin))
  const planned = tasks
    .filter((t) => isOpen(t) && t.estimateMin && t.estimateMin > 0 && t.startAt)
    .reduce((sum, t) => sum + (t.estimateMin ?? 0), 0)
  return Math.max(0, leftInDay - planned)
}

export function workdayProgress(now: Date, settings: Settings): number {
  const dayStart = startOfDay(now)
  const nowMin = (now.getTime() - dayStart.getTime()) / 60000
  const span = Math.max(1, settings.workEnd - settings.workStart)
  return Math.max(0, Math.min(1, (nowMin - settings.workStart) / span))
}

export function planLine(block: PlanBlock): string {
  return `${fmtMinutes(block.startMin)} — ${fmtMinutes(block.endMin)}`
}
