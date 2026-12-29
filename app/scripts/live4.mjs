import { chromium } from 'playwright'

const BASE = process.env.BASE ?? 'https://jwhyd999-boop.github.io/free-way-v2'
const OUT = process.env.OUT ?? '/tmp/shots4live'

const run = async () => {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ar-EG', isMobile: true, hasTouch: true })
  const page = await ctx.newPage()
  const errors = []
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))

  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.fill('input[aria-label="كود الدخول"]', 'FW-SRCH-0004')
  await page.getByRole('button', { name: 'ادخل بالكود' }).click()
  await page.waitForTimeout(300)
  await page.fill('#p-name', 'مينا')
  await page.getByRole('button', { name: 'يلا نبدأ' }).click()
  await page.waitForTimeout(500)

  // seed a few tasks + a note directly in IndexedDB
  await page.evaluate(async () => {
    const open = () => new Promise((res, rej) => { const r = indexedDB.open('freeway'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error) })
    const db = await open()
    const tx = db.transaction(['tasks', 'pages', 'accounts'], 'readwrite')
    const uid = () => crypto.randomUUID()
    const ts = new Date().toISOString()
    const due = new Date(); due.setHours(23, 59, 0, 0)
    ;['كتابة سكريبت إعلان GTC', 'مراجعة مونتاج الفيديو', 'مكالمة كلينك لاب'].forEach((title, i) => {
      tx.objectStore('tasks').put({
        id: uid(), title, description: '', status: 'todo', priority: i === 0 ? 'critical' : 'medium',
        projectId: null, tags: [], startAt: null, dueAt: due.toISOString(), estimateMin: 45, actualMin: null,
        subtasks: [], blockedBy: [], recurrence: null, reminderAt: null, pinned: false, goalId: null,
        createdAt: ts, updatedAt: ts, completedAt: null, order: i, postponeCount: 0,
      })
    })
    tx.objectStore('pages').put({ id: uid(), title: 'أفكار سكريبت GTC', content: '[]', parentId: null, tags: [], pinned: false, createdAt: ts, updatedAt: ts })
    tx.objectStore('accounts').put({ id: uid(), name: 'CIB', kind: 'bank', start: 1240000, createdAt: ts, updatedAt: ts })
    await new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = () => rej(tx.error) })
    db.close()
  })
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForTimeout(700)

  await page.getByRole('button', { name: 'إضافة سريعة' }).click()
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${OUT}/50-quick-sheet.png` })

  await page.getByRole('button', { name: 'ابحث' }).click()
  await page.waitForTimeout(600)
  await page.screenshot({ path: `${OUT}/51-palette-empty.png` })

  await page.keyboard.type('سكريبت')
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${OUT}/52-palette-search.png` })

  await page.keyboard.press('Escape')
  await page.waitForTimeout(300)

  console.log(JSON.stringify({ errors }, null, 2))
  await browser.close()
}

run().catch((e) => { console.error(e); process.exit(1) })
