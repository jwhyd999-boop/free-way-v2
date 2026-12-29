import Dexie, { type Table } from 'dexie'

/* ------------------------------------------------------------------ */
/* Entities — the data model of the rebuilt app                        */
/* ------------------------------------------------------------------ */

export type TaskStatus = 'inbox' | 'todo' | 'doing' | 'waiting' | 'done' | 'archived'
export type Priority = 'critical' | 'high' | 'medium' | 'low'

export type Recurrence =
  | { freq: 'daily' | 'weekly' | 'monthly'; interval: number; until?: string }
  | null

export type Subtask = { id: string; title: string; done: boolean }

export type Task = {
  id: string
  title: string
  description: string
  status: TaskStatus
  priority: Priority
  projectId: string | null
  tags: string[]
  startAt: string | null
  dueAt: string | null
  estimateMin: number | null
  actualMin: number | null
  subtasks: Subtask[]
  blockedBy: string[]
  recurrence: Recurrence
  reminderAt: string | null
  pinned: boolean
  goalId: string | null
  createdAt: string
  updatedAt: string
  completedAt: string | null
  order: number
  postponeCount: number
}

export type BoardColumn = { id: string; title: string; status: TaskStatus; limit: number | null }

export type Project = {
  id: string
  name: string
  emoji: string
  color: string | null
  description: string
  columns: BoardColumn[]
  archived: boolean
  createdAt: string
  updatedAt: string
}

export type Page = {
  id: string
  title: string
  content: string
  parentId: string | null
  tags: string[]
  pinned: boolean
  createdAt: string
  updatedAt: string
}

export type EventRow = {
  id: string
  title: string
  startAt: string
  endAt: string
  allDay: boolean
  calendarId: string
  location: string | null
  notes: string | null
  recurrence: Recurrence
  createdAt: string
  updatedAt: string
}

export type Habit = {
  id: string
  name: string
  days: number[]
  color: string | null
  archived: boolean
  createdAt: string
  updatedAt: string
}

export type HabitLog = { id: string; habitId: string; date: string; done: boolean }

export type Account = {
  id: string
  name: string
  kind: 'cash' | 'bank' | 'wallet'
  start: number // minor units
  createdAt: string
  updatedAt: string
}

export type TxnKind = 'in' | 'out' | 'move'

export type Txn = {
  id: string
  accountId: string
  toAccountId: string | null
  kind: TxnKind
  amount: number // minor units, always positive
  category: string
  note: string | null
  tags: string[]
  at: string
  recurringId: string | null
  createdAt: string
  updatedAt: string
}

export type Budget = { id: string; category: string; amount: number; updatedAt: string }

export type RecurringRule = {
  id: string
  accountId: string
  kind: 'in' | 'out'
  amount: number
  category: string
  note: string | null
  freq: 'daily' | 'weekly' | 'monthly'
  startOn: string
  lastOn: string | null
  active: boolean
  createdAt: string
  updatedAt: string
}

export type MoneyGoal = {
  id: string
  name: string
  target: number
  accountId: string
  deadline: string | null
  createdAt: string
  updatedAt: string
}

export type WidgetId = 'next' | 'progress' | 'plan' | 'habits' | 'money'

export type Settings = {
  id: 'app'
  name: string
  email: string
  theme: 'dark' | 'light'
  weekStart: number
  workStart: number // minutes of day
  workEnd: number
  reminderLead: number
  notifications: boolean
  focusPreset: number
  breakMinutes: number
  dailyFocusTarget: number
  widgets: WidgetId[]
  offerSeen: boolean
  pin: string | null
  updatedAt: string
}

export type Profile = {
  id: 'me'
  email: string
  name: string
  age: string
  job: string
  hobbies: string
  inviteCode: string
  spot: number
  createdAt: string
}

export type SyncJob = {
  id?: number
  table: string
  op: 'put' | 'delete'
  rowId: string
  payload: unknown
  tries: number
  nextAt: string
  createdAt: string
}

export type FocusSession = {
  id: string
  taskId: string | null
  minutes: number
  startedAt: string
  endedAt: string | null
  mode: 'focus' | 'break'
}

export type Revision = { id: string; pageId: string; content: string; at: string }

export type ActivityRow = { id: string; projectId: string; line: string; at: string }

/* ------------------------------------------------------------------ */
/* Database                                                            */
/* ------------------------------------------------------------------ */

export class FreeWayDB extends Dexie {
  tasks!: Table<Task, string>
  projects!: Table<Project, string>
  pages!: Table<Page, string>
  events!: Table<EventRow, string>
  habits!: Table<Habit, string>
  habitLogs!: Table<HabitLog, string>
  accounts!: Table<Account, string>
  txns!: Table<Txn, string>
  budgets!: Table<Budget, string>
  recurring!: Table<RecurringRule, string>
  goals!: Table<MoneyGoal, string>
  settings!: Table<Settings, string>
  profile!: Table<Profile, string>
  syncQueue!: Table<SyncJob, number>
  sessions!: Table<FocusSession, string>
  revisions!: Table<Revision, string>
  activity!: Table<ActivityRow, string>

  constructor() {
    super('freeway')
    // v1 — the rebuilt schema. Every store is created now so later stages add
    // no migration: a store or index is never renamed or dropped.
    this.version(1).stores({
      tasks: 'id, status, priority, projectId, dueAt, startAt, updatedAt, order, completedAt',
      projects: 'id, archived, updatedAt',
      pages: 'id, parentId, updatedAt, pinned',
      events: 'id, startAt, calendarId, updatedAt',
      habits: 'id, archived, updatedAt',
      habitLogs: 'id, habitId, date, [habitId+date]',
      accounts: 'id, updatedAt',
      txns: 'id, accountId, at, kind, category, recurringId, updatedAt',
      budgets: 'id, category',
      recurring: 'id, accountId, active, updatedAt',
      goals: 'id, accountId, updatedAt',
      settings: 'id',
      profile: 'id',
      syncQueue: '++id, table, nextAt, createdAt',
      revisions: 'id, pageId, at',
      activity: 'id, projectId, at',
    })
    // v2 — focus sessions. Adding a store only; nothing is renamed or dropped.
    this.version(2).stores({
      sessions: 'id, startedAt, taskId, mode',
    })
  }
}

export const db = new FreeWayDB()
