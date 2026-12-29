import type { Habit, HabitLog } from '../../data/db'
import { dayKey } from '../../lib/date'

export function isScheduled(habit: Habit, date: Date): boolean {
  return habit.days.length === 0 || habit.days.includes(date.getDay())
}

export function isDone(logs: HabitLog[], habitId: string, date: Date): boolean {
  const key = dayKey(date)
  return logs.some((l) => l.habitId === habitId && l.date === key && l.done)
}

/** Consecutive scheduled days completed, counting back from today. */
export function streak(habit: Habit, logs: HabitLog[], now: Date): number {
  let count = 0
  const cursor = new Date(now)
  // today only counts once it is done; otherwise the streak is measured to yesterday
  if (isScheduled(habit, cursor) && !isDone(logs, habit.id, cursor)) cursor.setDate(cursor.getDate() - 1)
  for (let i = 0; i < 400; i += 1) {
    if (isScheduled(habit, cursor)) {
      if (isDone(logs, habit.id, cursor)) count += 1
      else break
    }
    cursor.setDate(cursor.getDate() - 1)
  }
  return count
}

/** Completed / scheduled days over the last 7 days. */
export function weekAdherence(habit: Habit, logs: HabitLog[], now: Date): { done: number; scheduled: number; ratio: number } {
  let done = 0
  let scheduled = 0
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    if (!isScheduled(habit, d)) continue
    scheduled += 1
    if (isDone(logs, habit.id, d)) done += 1
  }
  return { done, scheduled, ratio: scheduled === 0 ? 0 : done / scheduled }
}

export function weekDays(now: Date, weekStart = 6): Date[] {
  const out: Date[] = []
  const start = new Date(now)
  const diff = (start.getDay() - weekStart + 7) % 7
  start.setDate(start.getDate() - diff)
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    out.push(d)
  }
  return out
}

export function todayHabits(habits: Habit[], now: Date): Habit[] {
  return habits.filter((h) => !h.archived && isScheduled(h, now))
}
