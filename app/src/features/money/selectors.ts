import type { Account, Budget, Txn } from '../../data/db'
import { dayKey, startOfDay, startOfWeek } from '../../lib/date'

export type Period = 'day' | 'week' | 'month' | 'year'

export const CATEGORIES = [
  'أكل وشرب',
  'مواصلات',
  'فواتير',
  'تسوق',
  'صحة',
  'ترفيه',
  'تعليم',
  'البيت',
  'شغل',
  'دخل',
  'أخرى',
] as const

export type Category = (typeof CATEGORIES)[number]

export const INCOME_CATEGORY: Category = 'دخل'

export function balanceOf(account: Account, txns: Txn[]): number {
  let sum = account.start
  for (const t of txns) {
    if (t.kind === 'in' && t.accountId === account.id) sum += t.amount
    else if (t.kind === 'out' && t.accountId === account.id) sum -= t.amount
    else if (t.kind === 'move') {
      if (t.accountId === account.id) sum -= t.amount
      if (t.toAccountId === account.id) sum += t.amount
    }
  }
  return sum
}

export function balances(accounts: Account[], txns: Txn[]): { id: string; balance: number }[] {
  return accounts.map((a) => ({ id: a.id, balance: balanceOf(a, txns) }))
}

export function totalBalance(accounts: Account[], txns: Txn[]): number {
  return balances(accounts, txns).reduce((sum, b) => sum + b.balance, 0)
}

export function periodRange(period: Period, now: Date, weekStart = 6): { from: Date; to: Date } {
  if (period === 'day') return { from: startOfDay(now), to: now }
  if (period === 'week') return { from: startOfWeek(now, weekStart), to: now }
  if (period === 'month') return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: now }
  return { from: new Date(now.getFullYear(), 0, 1), to: now }
}

export function inRange(txns: Txn[], from: Date, to: Date): Txn[] {
  const a = from.getTime()
  const b = to.getTime()
  return txns.filter((t) => {
    const at = new Date(t.at).getTime()
    return at >= a && at <= b
  })
}

/** Money in and out, transfers excluded (a transfer is not spending). */
export function totals(txns: Txn[]): { income: number; expense: number; net: number } {
  let income = 0
  let expense = 0
  for (const t of txns) {
    if (t.kind === 'in') income += t.amount
    else if (t.kind === 'out') expense += t.amount
  }
  return { income, expense, net: income - expense }
}

export type CategorySlice = { category: string; total: number; share: number }

export function byCategory(txns: Txn[], kind: 'in' | 'out' = 'out'): CategorySlice[] {
  const map = new Map<string, number>()
  for (const t of txns) {
    if (t.kind !== kind) continue
    map.set(t.category, (map.get(t.category) ?? 0) + t.amount)
  }
  const sum = Array.from(map.values()).reduce((a, b) => a + b, 0)
  return Array.from(map.entries())
    .map(([category, total]) => ({ category, total, share: sum === 0 ? 0 : total / sum }))
    .sort((a, b) => b.total - a.total)
}

export type BudgetLine = { category: string; amount: number; spent: number; remaining: number; ratio: number }

export function budgetLines(budgets: Budget[], txns: Txn[], now: Date): BudgetLine[] {
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const monthTxns = inRange(txns, monthStart, now)
  return budgets
    .map((b) => {
      const spent = monthTxns
        .filter((t) => t.kind === 'out' && t.category === b.category)
        .reduce((sum, t) => sum + t.amount, 0)
      return {
        category: b.category,
        amount: b.amount,
        spent,
        remaining: b.amount - spent,
        ratio: b.amount === 0 ? 0 : spent / b.amount,
      }
    })
    .sort((a, b) => b.ratio - a.ratio)
}

/** Daily expense series for the last n days, oldest first. */
export function dailySeries(txns: Txn[], days: number, now: Date): { key: string; total: number }[] {
  const out: { key: string; total: number }[] = []
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    const key = dayKey(d)
    const total = txns
      .filter((t) => t.kind === 'out' && dayKey(new Date(t.at)) === key)
      .reduce((sum, t) => sum + t.amount, 0)
    out.push({ key, total })
  }
  return out
}

export function groupByDay(txns: Txn[]): { key: string; rows: Txn[]; total: number }[] {
  const map = new Map<string, Txn[]>()
  for (const t of txns) {
    const key = dayKey(new Date(t.at))
    const list = map.get(key) ?? []
    list.push(t)
    map.set(key, list)
  }
  return Array.from(map.entries())
    .map(([key, rows]) => ({
      key,
      rows: rows.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()),
      total: rows.filter((r) => r.kind === 'out').reduce((s, r) => s + r.amount, 0),
    }))
    .sort((a, b) => (a.key < b.key ? 1 : -1))
}
