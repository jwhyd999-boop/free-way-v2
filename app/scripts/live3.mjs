import { chromium } from 'playwright'

const BASE = process.env.BASE ?? 'https://jwhyd999-boop.github.io/free-way-v2'
const OUT = '/tmp/shots3live'

const run = async () => {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ar-EG', isMobile: true, hasTouch: true })
  const page = await ctx.newPage()
  const errors = []
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))

  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.fill('input[aria-label="كود الدخول"]', 'FW-NOTE-0003')
  await page.getByRole('button', { name: 'ادخل بالكود' }).click()
  await page.waitForTimeout(300)
  await page.fill('#p-name', 'مينا')
  await page.getByRole('button', { name: 'يلا نبدأ' }).click()
  await page.waitForTimeout(500)

  await page.goto(`${BASE}/#/knowledge`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${OUT}/40-notes-empty.png` })

  // first note
  await page.getByRole('button', { name: 'ملاحظة جديدة' }).click()
  await page.waitForTimeout(400)
  await page.fill('#n-title', 'أفكار إعلان GTC')
  await page.getByRole('button', { name: 'ابدأ الكتابة' }).click()
  await page.waitForTimeout(700)

  const blocks = page.locator('textarea[data-block]')
  await blocks.first().fill('الفكرة: المشهد يبدأ من الشارع وينتهي على اللوجو.')
  await blocks.first().press('Enter')
  await page.waitForTimeout(200)
  await page.keyboard.type('نبرة التصوير: دافئة، قريبة، بدون موسيقى صاخبة.')
  await page.keyboard.press('Enter')
  await page.waitForTimeout(200)
  await page.keyboard.type('مرتبطة بـ[[ميزانية الحملة]] ومحتاجة اعتماد العميل.')
  await page.waitForTimeout(800)
  await page.screenshot({ path: `${OUT}/41-note-editor.png` })

  await page.keyboard.press('Escape')
  await page.waitForTimeout(600)

  // second note so the list has more than one
  await page.getByRole('button', { name: 'ملاحظة جديدة' }).click()
  await page.waitForTimeout(300)
  await page.fill('#n-title', 'ميزانية الحملة')
  await page.getByRole('button', { name: 'ابدأ الكتابة' }).click()
  await page.waitForTimeout(600)
  await page.keyboard.type('٥٠ ألف جنيه على ٣ أسابيع.')
  await page.waitForTimeout(700)
  await page.keyboard.press('Escape')
  await page.waitForTimeout(700)
  await page.screenshot({ path: `${OUT}/42-notes-list.png` })

  // open the first note again to show links + backlinks
  await page.getByText('أفكار إعلان GTC').first().click()
  await page.waitForTimeout(800)
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${OUT}/43-note-links.png` })

  console.log(JSON.stringify({ errors }, null, 2))
  await browser.close()
}

run().catch((e) => { console.error(e); process.exit(1) })
