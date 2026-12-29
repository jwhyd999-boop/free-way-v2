import { db, type SyncJob } from './db'
import { cloudConfigured, supabase } from './cloud'

/**
 * Sync model: Dexie is the truth. Every write is already in Dexie; sync only
 * mirrors it. Each table row is one row on the server with a jsonb payload,
 * a rev and a deleted_at tombstone. Pull is incremental on updated_at.
 */

export const SYNCED_TABLES = [
  'tasks',
  'projects',
  'pages',
  'events',
  'habits',
  'habitLogs',
  'settings',
  'accounts',
  'txns',
  'budgets',
  'recurring',
  'goals',
  'sessions',
] as const

export type SyncedTable = (typeof SYNCED_TABLES)[number]

const SERVER_NAME: Record<SyncedTable, string> = {
  tasks: 'tasks',
  projects: 'projects',
  pages: 'pages',
  events: 'events',
  habits: 'habits',
  habitLogs: 'habit_logs',
  settings: 'settings',
  accounts: 'accounts',
  txns: 'txns',
  budgets: 'budgets',
  recurring: 'recurring',
  goals: 'goals',
  sessions: 'focus_sessions',
}

export async function enqueue(table: SyncedTable, op: 'put' | 'delete', rowId: string, payload: unknown): Promise<void> {
  if (!cloudConfigured()) return
  const job: SyncJob = {
    table,
    op,
    rowId,
    payload,
    tries: 0,
    nextAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  }
  await db.syncQueue.add(job)
}

export type SyncState = { pushing: boolean; lastPush: string | null; lastPull: string | null; queued: number; dead: number }

export const syncState: SyncState = { pushing: false, lastPush: null, lastPull: null, queued: 0, dead: 0 }

/** Push the outbox. Idempotent upserts; a job that keeps failing is kept, never dropped. */
export async function pushOnce(): Promise<{ pushed: number; failed: number }> {
  if (!cloudConfigured() || syncState.pushing) return { pushed: 0, failed: 0 }
  syncState.pushing = true
  let pushed = 0
  let failed = 0
  try {
    const now = Date.now()
    const jobs = await db.syncQueue.toArray()
    for (const job of jobs) {
      if (new Date(job.nextAt).getTime() > now) continue
      const table = SERVER_NAME[job.table as SyncedTable]
      if (!table) {
        await db.syncQueue.delete(job.id as number)
        continue
      }
      const row = {
        id: job.rowId,
        payload: job.payload,
        updated_at: new Date().toISOString(),
        deleted_at: job.op === 'delete' ? new Date().toISOString() : null,
      }
      const { error } = await supabase().from(table).upsert(row, { onConflict: 'id' })
      if (error) {
        failed += 1
        const tries = job.tries + 1
        const backoff = Math.min(600, 2 ** tries * 5)
        await db.syncQueue.update(job.id as number, {
          tries,
          nextAt: new Date(Date.now() + backoff * 1000).toISOString(),
        })
      } else {
        await db.syncQueue.delete(job.id as number)
        pushed += 1
      }
    }
    syncState.lastPush = new Date().toISOString()
    syncState.queued = await db.syncQueue.count()
  } finally {
    syncState.pushing = false
  }
  return { pushed, failed }
}

/** Pull rows changed since the last successful pull, per table. */
export async function pullOnce(since?: string): Promise<{ pulled: number }> {
  if (!cloudConfigured()) return { pulled: 0 }
  let pulled = 0
  const sinceIso = since ?? syncState.lastPull ?? '1970-01-01T00:00:00.000Z'

  for (const local of SYNCED_TABLES) {
    const table = SERVER_NAME[local]
    const { data, error } = await supabase()
      .from(table)
      .select('id,payload,updated_at,deleted_at')
      .gt('updated_at', sinceIso)
      .order('updated_at', { ascending: true })
      .limit(500)
    if (error || !data) continue

    for (const row of data as { id: string; payload: unknown; updated_at: string; deleted_at: string | null }[]) {
      const store = db.table(local)
      if (row.deleted_at) {
        await store.delete(row.id)
        pulled += 1
        continue
      }
      const localRow = await store.get(row.id)
      if (localRow) {
        const localUpdated = (localRow as { updatedAt?: string }).updatedAt
        if (localUpdated && new Date(localUpdated).getTime() >= new Date(row.updated_at).getTime()) continue
      }
      await store.put(row.payload as never)
      pulled += 1
    }
  }

  syncState.lastPull = new Date().toISOString()
  return { pulled }
}

let timer: number | null = null

export function startSync(intervalMs = 20000): void {
  if (!cloudConfigured() || timer !== null) return
  const run = () => {
    void pushOnce().then(() => pullOnce())
  }
  run()
  timer = window.setInterval(run, intervalMs)
  window.addEventListener('online', run)
}

export function stopSync(): void {
  if (timer !== null) window.clearInterval(timer)
  timer = null
}
