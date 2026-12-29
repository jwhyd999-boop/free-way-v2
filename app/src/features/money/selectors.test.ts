import { describe, expect, it } from 'vitest'
import type { Account, Budget, Txn } from '../../data/db'
import { balanceOf, budgetLines, byCategory, groupByDay, inRange, periodRange, totalBalance, totals } from './selectors'

const acc = (id: string, start: number): Account => ({
  id,
  name: id,
  kind: 'cash',
  start,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
})

const tx = (p: Partial<Txn>): Txn => ({
  id: Math.random().toString(36),
  accountId: 'a',
  toAccountId: null,
  kind: 'out',
  amount: 1000,
  category: 'أكل وشرب',
  note: null,
  tags: [],
  at: '2026-01-15T12:00:00.000Z',
  recurringId: null,
  createdAt: '2026-01-15T12:00:00.000Z',
  updatedAt: '2026-01-15T12:00:00.000Z',
  ...p,
})

describe('money balances', () => {
  it('adds income and subtracts expense', () => {
    const a = acc('a', 5000)
    const txns = [tx({ kind: 'in', amount: 2000 }), tx({ kind: 'out', amount: 1500 })]
    expect(balanceOf(a, txns)).toBe(5500)
  })

  it('moves money between accounts without creating or destroying it', () => {
    const a = acc('a', 10000)
    const b = acc('b', 0)
    const move = tx({ kind: 'move', amount: 3000, accountId: 'a', toAccountId: 'b' })
    expect(balanceOf(a, [move])).toBe(7000)
    expect(balanceOf(b, [move])).toBe(3000)
    expect(totalBalance([a, b], [move])).toBe(10000)
  })

  it('counts transfers in neither income nor expense', () => {
    const t = totals([tx({ kind: 'move', amount: 5000 }), tx({ kind: 'in', amount: 700 }), tx({ kind: 'out', amount: 300 })])
    expect(t).toEqual({ income: 700, expense: 300, net: 400 })
  })

  it('groups spend by category and shares add up to 1', () => {
    const slices = byCategory([tx({ amount: 3000 }), tx({ amount: 1000, category: 'مواصلات' })], 'out')
    expect(slices[0]?.category).toBe('أكل وشرب')
    expect(slices[0]?.total).toBe(3000)
    expect(Math.round(slices.reduce((s, x) => s + x.share, 0))).toBe(1)
  })

  it('reports a budget as remaining money, not a percentage', () => {
    const now = new Date('2026-01-20T12:00:00.000Z')
    const budgets: Budget[] = [{ id: 'b1', category: 'أكل وشرب', amount: 10000, updatedAt: '' }]
    const lines = budgetLines(budgets, [tx({ amount: 2500 })], now)
    expect(lines[0]?.spent).toBe(2500)
    expect(lines[0]?.remaining).toBe(7500)
    expect(lines[0]?.ratio).toBeCloseTo(0.25)
  })

  it('scopes a period to local days', () => {
    const now = new Date(2026, 0, 20, 12, 0, 0)
    const range = periodRange('month', now)
    expect(range.from.getDate()).toBe(1)
    const inside = tx({ at: new Date(2026, 0, 5, 9, 0, 0).toISOString() })
    const outside = tx({ at: new Date(2025, 11, 31, 23, 0, 0).toISOString() })
    expect(inRange([inside, outside], range.from, range.to)).toHaveLength(1)
  })

  it('groups movements by day, newest day first', () => {
    const days = groupByDay([
      tx({ at: new Date(2026, 0, 10, 10, 0, 0).toISOString() }),
      tx({ at: new Date(2026, 0, 12, 10, 0, 0).toISOString(), amount: 500 }),
    ])
    expect(days[0]?.key).toBe('2026-01-12')
    expect(days[0]?.total).toBe(500)
  })
})
