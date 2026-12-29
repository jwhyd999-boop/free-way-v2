import { chromium } from 'playwright'
const BASE = process.argv[2] ?? 'http://127.0.0.1:4173'
const b = await chromium.launch()
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'ar-EG' })
const p = await ctx.newPage()
const errs = []
p.on('pageerror', e => errs.push(e.message))
await p.goto(BASE, { waitUntil: 'networkidle' })
const reg = await p.evaluate(async () => {
  if (!('serviceWorker' in navigator)) return 'no-sw'
  const r = await navigator.serviceWorker.ready.catch(() => null)
  return r ? 'ready' : 'failed'
})
const manifest = await p.evaluate(async () => {
  const link = document.querySelector('link[rel=manifest]')
  if (!link) return null
  const res = await fetch(link.getAttribute('href'))
  const json = await res.json()
  return { name: json.name, icons: json.icons.length, display: json.display }
})
console.log(JSON.stringify({ reg, manifest, errs }))
await b.close()
