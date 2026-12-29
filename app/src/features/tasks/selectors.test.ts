import { describe, expect, it } from 'vitest'
import type { Task } from '../../data/db'
import { findConflicts, isOverdue, nextTask, rankScore, subtaskProgress } from './selectors'

const make = (p: Partial<Task>): Task => ({
  id: Math.random().toString(36),
  title: 'مهمة',
  description: '',
  status: 'todo',
  priority: 'medium',
  projectId: null,
  tags: [],
  startAt: null,
  dueAt: null,
  estimateMin: null,
  actualMin: null,
  subtasks: [],
  blockedBy: [],
  recurrence: null,
  reminderAt: null,
  pinned: false,
  goalId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  completedAt: null,
  order: 0,
  postponeCount: 0,
  ...p,
})

const now = new Date(2026, 5, 10, 12, 0, 0)

describe('task rules', () => {
  it('does not call a task due today overdue', () => {
    const dueToday = make({ dueAt: new Date(2026, 5, 10, 23, 59, 0).toISOString() })
    expect(isOverdue(dueToday, now)).toBe(false)
  })

  it('calls yesterday overdue and ignores done tasks', () => {
    const late = make({ dueAt: new Date(2026, 5, 9, 23, 59, 0).toISOString() })
    expect(isOverdue(late, now)).toBe(true)
    expect(isOverdue({ ...late, status: 'done' }, now)).toBe(false)
  })

  it('ranks an overdue critical task above a pinned low one with no date', () => {
    const late = make({ priority: 'critical', dueAt: new Date(2026, 5, 8, 23, 59, 0).toISOString() })
    const pinned = make({ priority: 'low', pinned: true })
    expect(rankScore(late, now)).toBeGreaterThan(rankScore(pinned, now))
  })

  it('picks the ranked first task as the next one and never a done one', () => {
    const done = make({ status: 'done', priority: 'critical', dueAt: new Date(2026, 5, 1).toISOString() })
    const open = make({ priority: 'high', dueAt: new Date(2026, 5, 10, 23, 59, 0).toISOString() })
    expect(nextTask([done, open], now)?.id).toBe(open.id)
  })

  it('computes subtask progress without dividing by zero', () => {
    expect(subtaskProgress(make({}))).toEqual({ done: 0, total: 0, ratio: 0 })
    const withSubs = make({ subtasks: [
      { id: '1', title: 'أ', done: true },
      { id: '2', title: 'ب', done: false },
    ] })
    expect(subtaskProgress(withSubs).ratio).toBe(0.5)
  })

  it('finds two scheduled tasks whose windows overlap', () => {
    const a = make({ startAt: new Date(2026, 5, 10, 10, 0).toISOString(), estimateMin: 60 })
    const b = make({ startAt: new Date(2026, 5, 10, 10, 30).toISOString(), estimateMin: 30 })
    const c = make({ startAt: new Date(2026, 5, 10, 12, 0).toISOString(), estimateMin: 30 })
    const conflicts = findConflicts([a, b, c])
    expect(conflicts).toHaveLength(1)
    expect([conflicts[0]?.a.id, conflicts[0]?.b.id].sort()).toEqual([a.id, b.id].sort())
  })
})
