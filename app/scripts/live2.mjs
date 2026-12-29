import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'

const BASE = process.env.BASE ?? 'https://jwhyd999-boop.github.io/free-way-v2'
const OUT = '/tmp/shots2live'

const iso = (d) => d.toISOString()
const at = (h, m = 0, dayOffset = 0) => {
  const d = new Date()
  d.setDate(d.getDate() + dayOffset)
  d.setHours(h, m, 0, 0)
  return iso(d)
}

const SEED = {
  project: { name: 'حملة GTC', columns: [
    { title: 'قيد الانتظار', status: 'todo', limit: null },
    { title: 'شغال عليه', status: 'doing', limit: 2 },
    { title: 'مراجعة', status: 'waiting', limit: null },
    { title: 'خلص', status: 'done', limit: null },
  ]},
  tasks: [
    { title: 'كتابة سكريبت الإعلان', status: 'doing', priority: 'critical', dueAt: at(23, 59) },
    { title: 'تصوير المشاهد الخارجية', status: 'todo', priority: 'high', dueAt: at(23, 59, 2) },
    { title: 'مونتاج النسخة الأولى', status: 'waiting', priority: 'medium', dueAt: at(23, 59, 4) },
    { title: 'اعتماد الألوان من العميل', status: 'done', priority: 'low', dueAt: at(23, 59, -1) },
    { title: 'موسيقى الخلفية', status: 'todo', priority: 'medium', dueAt: null },
  ],
  habit: { name: '٢٠ دقيقة قراية', days: [] },
  event: { title: 'اجتماع GTC', start: at(14, 0), end: at(15, 0) },
}

async function seed(page, seed) {
  await page.evaluate(async (seed) => {
    const open = () => new Promise((res, rej) => { const r = indexedDB.open('freeway'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error) })
    const db = await open()
    const stores = ['projects', 'tasks', 'habits', 'habitLogs', 'events']
    const tx = db.transaction(stores, 'readwrite')
    const uid = () => crypto.randomUUID()
    const ts = new Date().toISOString()
    const projectId = uid()
    tx.objectStore('projects').put({
      id: projectId, name: seed.project.name, emoji: '', color: null, description: '',
      columns: seed.project.columns.map((c) => ({ id: uid(), title: c.title, status: c.status, limit: c.limit })),
      archived: false, createdAt: ts, updatedAt: ts,
    })
    seed.tasks.forEach((t, i) => tx.objectStore('tasks').put({
      id: uid(), title: t.title, description: '', status: t.status, priority: t.priority,
      projectId, tags: [], startAt: null, dueAt: t.dueAt ?? null, estimateMin: 45, actualMin: null,
      subtasks: [], blockedBy: [], recurrence: null, reminderAt: null, pinned: false, goalId: null,
      createdAt: ts, updatedAt: ts, completedAt: t.status === 'done' ? ts : null, order: i, postponeCount: 0,
    }))
    const habitId = uid()
    tx.objectStore('habits').put({ id: habitId, name: seed.habit.name, days: [], color: null, archived: false, createdAt: ts, updatedAt: ts })
    for (let i = 1; i <= 4; i += 1) {
      const d = new Date(); d.setDate(d.getDate() - i)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      tx.objectStore('habitLogs').put({ id: uid(), habitId, date: key, done: true })
    }
    tx.objectStore('events').put({
      id: uid(), title: seed.event.title, startAt: seed.event.start, endAt: seed.event.end,
      allDay: false, calendarId: 'default', location: null, notes: null, recurrence: null,
      createdAt: ts, updatedAt: ts,
    })
    await new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = () => rej(tx.error) })
    db.close()
  }, seed)
}

const run = async () => {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ar-EG', isMobile: true, hasTouch: true })
  const page = await ctx.newPage()
  const errors = []
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))

  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.fill('input[aria-label="كود الدخول"]', 'FW-STAG-0002')
  await page.getByRole('button', { name: 'ادخل بالكود' }).click()
  await page.waitForTimeout(300)
  await page.fill('#p-name', 'مينا')
  await page.getByRole('button', { name: 'يلا نبدأ' }).click()
  await page.waitForTimeout(600)

  await page.goto(`${BASE}/#/boards`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(600)
  await page.screenshot({ path: `${OUT}/30-boards-empty.png` })

  await seed(page, SEED)
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForTimeout(900)
  await page.screenshot({ path: `${OUT}/31-boards.png` })

  await page.goto(`${BASE}/#/habits`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(700)
  await page.screenshot({ path: `${OUT}/32-habits.png` })

  await page.goto(`${BASE}/#/focus`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(700)
  await page.screenshot({ path: `${OUT}/33-focus.png` })

  await page.goto(`${BASE}/#/calendar`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(700)
  await page.screenshot({ path: `${OUT}/34-calendar.png` })

  await page.goto(`${BASE}/#/boards`, { waitUntil: 'networkidle' })
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${OUT}/35-boards-bottom.png` })

  writeFileSync(`${OUT}/console.json`, JSON.stringify(errors, null, 2))
  console.log(JSON.stringify({ errors }, null, 2))
  await browser.close()
}

run().catch((e) => { console.error(e); process.exit(1) })
