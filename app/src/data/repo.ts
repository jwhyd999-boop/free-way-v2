import { db, type Account, type Budget, type Profile, type Settings, type Task, type Txn, type WidgetId } from './db'
import { newId } from '../lib/util'
import { dayKey, endOfDay } from '../lib/date'

const nowIso = () => new Date().toISOString()

/* ------------------------------------------------------------------ */
/* Settings & profile                                                  */
/* ------------------------------------------------------------------ */

export const DEFAULT_WIDGETS: WidgetId[] = ['next', 'progress', 'plan', 'money', 'habits']

export const DEFAULT_SETTINGS: Settings = {
  id: 'app',
  name: '',
  email: '',
  theme: 'dark',
  weekStart: 6,
  workStart: 9 * 60,
  workEnd: 17 * 60,
  reminderLead: 10,
  notifications: true,
  focusPreset: 25,
  breakMinutes: 5,
  dailyFocusTarget: 120,
  widgets: DEFAULT_WIDGETS,
  offerSeen: false,
  pin: null,
  updatedAt: nowIso(),
}

export async function loadSettings(): Promise<Settings> {
  const row = await db.settings.get('app')
  if (row) return { ...DEFAULT_SETTINGS, ...row }
  return DEFAULT_SETTINGS
}

export async function saveSettings(patch: Partial<Settings>): Promise<void> {
  const current = await loadSettings()
  await db.settings.put({ ...current, ...patch, id: 'app', updatedAt: nowIso() })
}

export async function loadProfile(): Promise<Profile | null> {
  const row = await db.profile.get('me')
  return row ?? null
}

export async function saveProfile(patch: Partial<Profile>): Promise<Profile> {
  const current = (await loadProfile()) ?? {
    id: 'me' as const,
    email: '',
    name: '',
    age: '',
    job: '',
    hobbies: '',
    inviteCode: '',
    spot: 0,
    createdAt: nowIso(),
  }
  const next: Profile = { ...current, ...patch, id: 'me' }
  await db.profile.put(next)
  await saveSettings({ name: next.name, email: next.email })
  return next
}

export async function wipeAll(): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.tasks,
      db.projects,
      db.pages,
      db.events,
      db.habits,
      db.habitLogs,
      db.accounts,
      db.txns,
      db.budgets,
      db.recurring,
      db.goals,
      db.profile,
      db.settings,
      db.syncQueue,
      db.revisions,
      db.activity,
    ],
    async () => {
      await Promise.all([
        db.tasks.clear(),
        db.projects.clear(),
        db.pages.clear(),
        db.events.clear(),
        db.habits.clear(),
        db.habitLogs.clear(),
        db.accounts.clear(),
        db.txns.clear(),
        db.budgets.clear(),
        db.recurring.clear(),
        db.goals.clear(),
        db.profile.clear(),
        db.settings.clear(),
        db.syncQueue.clear(),
        db.revisions.clear(),
        db.activity.clear(),
      ])
    },
  )
}

/* ------------------------------------------------------------------ */
/* Tasks — every write goes through here                               */
/* ------------------------------------------------------------------ */

export type NewTask = {
  title: string
  dueAt?: string | null
  startAt?: string | null
  priority?: Task['priority']
  projectId?: string | null
  description?: string
  estimateMin?: number | null
  status?: Task['status']
  tags?: string[]
}

export async function addTask(input: NewTask): Promise<Task> {
  const ts = nowIso()
  const count = await db.tasks.count()
  const task: Task = {
    id: newId(),
    title: input.title.trim(),
    description: input.description ?? '',
    status: input.status ?? 'todo',
    priority: input.priority ?? 'medium',
    projectId: input.projectId ?? null,
    tags: input.tags ?? [],
    startAt: input.startAt ?? null,
    dueAt: input.dueAt ?? null,
    estimateMin: input.estimateMin ?? null,
    actualMin: null,
    subtasks: [],
    blockedBy: [],
    recurrence: null,
    reminderAt: null,
    pinned: false,
    goalId: null,
    createdAt: ts,
    updatedAt: ts,
    completedAt: null,
    order: count,
    postponeCount: 0,
  }
  await db.tasks.put(task)
  return task
}

export async function updateTask(id: string, patch: Partial<Task>): Promise<void> {
  await db.tasks.update(id, { ...patch, updatedAt: nowIso() })
}

export async function toggleTask(id: string): Promise<boolean> {
  const task = await db.tasks.get(id)
  if (!task) return false
  const done = task.status !== 'done'
  await db.tasks.update(id, {
    status: done ? 'done' : 'todo',
    completedAt: done ? nowIso() : null,
    updatedAt: nowIso(),
  })
  return done
}

export async function deleteTask(id: string): Promise<Task | null> {
  const task = await db.tasks.get(id)
  if (!task) return null
  await db.tasks.delete(id)
  return task
}

export async function restoreTask(task: Task): Promise<void> {
  await db.tasks.put({ ...task, updatedAt: nowIso() })
}

export async function postponeTask(id: string, days = 1): Promise<void> {
  const task = await db.tasks.get(id)
  if (!task) return
  const base = task.dueAt ? new Date(task.dueAt) : endOfDay(new Date())
  const next = new Date(base)
  next.setDate(next.getDate() + days)
  await db.tasks.update(id, {
    dueAt: endOfDay(next).toISOString(),
    postponeCount: task.postponeCount + 1,
    updatedAt: nowIso(),
  })
}

/** Due today at 23:59 local — an untimed task never slips a day. */
export function dueToday(at: Date = new Date()): string {
  return endOfDay(at).toISOString()
}

export function dueOn(key: string): string {
  const [y, m, d] = key.split('-').map(Number)
  return endOfDay(new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1)).toISOString()
}

/* ------------------------------------------------------------------ */
/* Money                                                               */
/* ------------------------------------------------------------------ */

export async function addAccount(input: { name: string; kind: Account['kind']; start: number }): Promise<Account> {
  const ts = nowIso()
  const account: Account = {
    id: newId(),
    name: input.name.trim(),
    kind: input.kind,
    start: Math.round(input.start),
    createdAt: ts,
    updatedAt: ts,
  }
  await db.accounts.put(account)
  return account
}

export async function updateAccount(id: string, patch: Partial<Account>): Promise<void> {
  await db.accounts.update(id, { ...patch, updatedAt: nowIso() })
}

export async function deleteAccount(id: string): Promise<void> {
  await db.transaction('rw', [db.accounts, db.txns], async () => {
    await db.txns.where('accountId').equals(id).delete()
    const moved = await db.txns.filter((t) => t.toAccountId === id).toArray()
    if (moved.length) await db.txns.bulkDelete(moved.map((t) => t.id))
    await db.accounts.delete(id)
  })
}

export type NewTxn = {
  accountId: string
  toAccountId?: string | null
  kind: Txn['kind']
  amount: number // minor, positive
  category: string
  note?: string | null
  tags?: string[]
  at?: string
}

export async function addTxn(input: NewTxn): Promise<Txn> {
  const ts = nowIso()
  const txn: Txn = {
    id: newId(),
    accountId: input.accountId,
    toAccountId: input.kind === 'move' ? (input.toAccountId ?? null) : null,
    kind: input.kind,
    amount: Math.abs(Math.round(input.amount)),
    category: input.category,
    note: input.note ?? null,
    tags: input.tags ?? [],
    at: input.at ?? new Date().toISOString(),
    recurringId: null,
    createdAt: ts,
    updatedAt: ts,
  }
  await db.txns.put(txn)
  return txn
}

export async function updateTxn(id: string, patch: Partial<Txn>): Promise<void> {
  await db.txns.update(id, { ...patch, updatedAt: nowIso() })
}

export async function deleteTxn(id: string): Promise<Txn | null> {
  const txn = await db.txns.get(id)
  if (!txn) return null
  await db.txns.delete(id)
  return txn
}

export async function restoreTxn(txn: Txn): Promise<void> {
  await db.txns.put({ ...txn, updatedAt: nowIso() })
}

export async function setBudget(category: string, amount: number): Promise<void> {
  const existing = await db.budgets.filter((b) => b.category === category).first()
  const row: Budget = {
    id: existing?.id ?? newId(),
    category,
    amount: Math.max(0, Math.round(amount)),
    updatedAt: nowIso(),
  }
  await db.budgets.put(row)
}

export async function removeBudget(category: string): Promise<void> {
  const existing = await db.budgets.filter((b) => b.category === category).toArray()
  await db.budgets.bulkDelete(existing.map((b) => b.id))
}

/* ------------------------------------------------------------------ */
/* Invite codes (local stage)                                          */
/* ------------------------------------------------------------------ */

const CODE_RE = /^FW-[A-Z0-9]{4}-[A-Z0-9]{4}$/

export function normalizeCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '')
}

export function codeLooksValid(raw: string): boolean {
  return CODE_RE.test(normalizeCode(raw))
}

/** Local ledger of codes used on this device, so a code works once here. */
const USED_KEY = 'fw.usedCodes'

export function usedCodes(): string[] {
  try {
    const raw = localStorage.getItem(USED_KEY)
    return raw ? (JSON.parse(raw) as string[]) : []
  } catch {
    return []
  }
}

export function markCodeUsed(code: string): void {
  const list = usedCodes()
  if (!list.includes(code)) localStorage.setItem(USED_KEY, JSON.stringify([...list, code]))
}

export const TOTAL_SPOTS = 10

export function spotsLeft(): number {
  return Math.max(0, TOTAL_SPOTS - usedCodes().length)
}

export { dayKey }
