import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'

const BASE = process.env.BASE ?? 'http://127.0.0.1:4173'
const OUT = process.env.OUT ?? '/tmp/shots'
const iso = (d) => d.toISOString()
const day = (offset, h = 23, m = 59) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  d.setHours(h, m, 0, 0)
  return iso(d)
}

const TASKS = [
  { title: 'تسليم فيديو GTC النهائي', priority: 'critical', dueAt: day(0), estimateMin: 90, status: 'doing', pinned: true },
  { title: 'مكالمة مع كلينك لاب عن الهوية الجديدة', priority: 'high', dueAt: day(0, 15, 0), estimateMin: 45, status: 'todo' },
  { title: 'مراجعة سكريبت إعلان الفتح', priority: 'high', dueAt: day(1), estimateMin: 60, status: 'todo' },
  { title: 'تصدير نسخة البورتفوليو للموبايل', priority: 'medium', dueAt: day(-1), estimateMin: 30, status: 'todo' },
  { title: 'ترتيب ملفات المونتاج على الدرايف', priority: 'low', dueAt: null, estimateMin: 20, status: 'todo' },
  { title: 'قراءة ملاحظات العميل على المونتاج الأول', priority: 'medium', dueAt: day(3), estimateMin: 40, status: 'waiting' },
  { title: 'تحديث صفحة الخدمات على الموقع', priority: 'medium', dueAt: day(0, 12, 0), estimateMin: 25, status: 'done', completedAt: iso(new Date()) },
  { title: 'رد على رسالة وكالة GM', priority: 'high', dueAt: day(0, 11, 0), estimateMin: 15, status: 'done', completedAt: iso(new Date()) },
]

const ACCOUNTS = [
  { name: 'كاش', kind: 'cash', start: 185000 },
  { name: 'CIB', kind: 'bank', start: 1240000 },
]

const TXNS = [
  { accountId: 0, kind: 'out', amount: 12500, category: 'أكل وشرب', note: 'غدا مع العميل', at: day(0, 14, 20) },
  { accountId: 1, kind: 'in', amount: 350000, category: 'دخل', note: 'دفعة مشروع GTC', at: day(0, 10, 5) },
  { accountId: 0, kind: 'out', amount: 4000, category: 'مواصلات', note: 'أوبر', at: day(0, 9, 30) },
  { accountId: 1, kind: 'out', amount: 89900, category: 'شغل', note: 'اشتراك أدوبي', at: day(-1, 20, 0) },
  { accountId: 0, kind: 'out', amount: 6500, category: 'أكل وشرب', note: 'قهوة', at: day(-1, 17, 10) },
  { accountId: 1, kind: 'out', amount: 45000, category: 'فواتير', note: 'كهربا', at: day(-2, 12, 0) },
  { accountId: 0, kind: 'out', amount: 22000, category: 'تسوق', note: 'هدوم', at: day(-3, 18, 0) },
  { accountId: 1, kind: 'out', amount: 15000, category: 'صحة', note: 'دوا', at: day(-4, 11, 0) },
  { accountId: 1, kind: 'in', amount: 600000, category: 'دخل', note: 'مشروع كلينك لاب', at: day(-6, 13, 0) },
  { accountId: 0, kind: 'out', amount: 3000, category: 'ترفيه', note: 'سينما', at: day(-8, 21, 0) },
]

async function seed(page) {
  await page.evaluate(
    async ({ TASKS, ACCOUNTS, TXNS }) => {
      const open = () =>
        new Promise((resolve, reject) => {
          const req = indexedDB.open('freeway')
          req.onsuccess = () => resolve(req.result)
          req.onerror = () => reject(req.error)
        })
      const db = await open()
      const tx = db.transaction(['tasks', 'accounts', 'txns', 'budgets'], 'readwrite')
      const uid = () => crypto.randomUUID()
      TASKS.forEach((t, i) => {
        const ts = new Date().toISOString()
        tx.objectStore('tasks').put({
          id: uid(),
          title: t.title,
          description: '',
          status: t.status ?? 'todo',
          priority: t.priority ?? 'medium',
          projectId: null,
          tags: [],
          startAt: null,
          dueAt: t.dueAt ?? null,
          estimateMin: t.estimateMin ?? null,
          actualMin: null,
          subtasks: [],
          blockedBy: [],
          recurrence: null,
          reminderAt: null,
          pinned: !!t.pinned,
          goalId: null,
          createdAt: ts,
          updatedAt: ts,
          completedAt: t.completedAt ?? null,
          order: i,
          postponeCount: 0,
        })
      })
      const accIds = ACCOUNTS.map((a) => {
        const id = uid()
        tx.objectStore('accounts').put({
          id,
          name: a.name,
          kind: a.kind,
          start: a.start,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        })
        return id
      })
      TXNS.forEach((t) => {
        tx.objectStore('txns').put({
          id: uid(),
          accountId: accIds[t.accountId],
          toAccountId: null,
          kind: t.kind,
          amount: t.amount,
          category: t.category,
          note: t.note,
          tags: [],
          at: t.at,
          recurringId: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        })
      })
      ;[
        { category: 'أكل وشرب', amount: 300000 },
        { category: 'شغل', amount: 200000 },
        { category: 'مواصلات', amount: 60000 },
      ].forEach((b) => {
        tx.objectStore('budgets').put({ id: uid(), category: b.category, amount: b.amount, updatedAt: new Date().toISOString() })
      })
      await new Promise((resolve, reject) => {
        tx.oncomplete = resolve
        tx.onerror = () => reject(tx.error)
      })
      db.close()
    },
    { TASKS, ACCOUNTS, TXNS },
  )
}

const run = async () => {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    locale: 'ar-EG',
    isMobile: true,
    hasTouch: true,
  })
  const page = await ctx.newPage()
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))

  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.waitForTimeout(700)
  await page.screenshot({ path: `${OUT}/01-offer.png` })

  await page.fill('input[aria-label="كود الدخول"]', 'FW-A1B2-C3D4')
  await page.getByRole('button', { name: 'ادخل بالكود' }).click()
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${OUT}/02-profile.png` })

  await page.fill('#p-name', 'مينا')
  await page.getByRole('button', { name: 'يلا نبدأ' }).click()
  await page.waitForTimeout(900)
  await page.screenshot({ path: `${OUT}/03-today-empty.png` })

  await seed(page)
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForTimeout(900)
  await page.screenshot({ path: `${OUT}/04-today.png` })

  await page.goto(`${BASE}/#/tasks`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(700)
  await page.screenshot({ path: `${OUT}/05-tasks.png` })

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${OUT}/05b-tasks-bottom.png` })

  await page.goto(`${BASE}/#/money`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(800)
  await page.screenshot({ path: `${OUT}/06-money.png` })

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${OUT}/06b-money-bottom.png` })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(200)

  await page.getByRole('button', { name: 'أضف حركة' }).click()
  await page.waitForTimeout(600)
  await page.screenshot({ path: `${OUT}/07-money-sheet.png` })
  await page.keyboard.press('Escape')

  await page.goto(`${BASE}/#/settings`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(600)
  await page.screenshot({ path: `${OUT}/08-settings.png` })

  await page.goto(`${BASE}/#/today`, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'إضافة سريعة' }).click()
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${OUT}/09-quick.png` })
  await page.keyboard.press('Escape')

  // light theme
  await page.goto(`${BASE}/#/settings`, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'فاتح' }).click()
  await page.waitForTimeout(500)
  await page.goto(`${BASE}/#/today`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(700)
  await page.screenshot({ path: `${OUT}/10-today-light.png` })

  // full-page today for layout review
  await page.goto(`${BASE}/#/today`, { waitUntil: 'networkidle' })
  await page.screenshot({ path: `${OUT}/11-today-full.png`, fullPage: true })

  writeFileSync(`${OUT}/console.json`, JSON.stringify(errors, null, 2))
  await browser.close()
  console.log(JSON.stringify({ errors }, null, 2))
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})
