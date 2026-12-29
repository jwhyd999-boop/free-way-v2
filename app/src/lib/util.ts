export function newId(): string {
  const c = globalThis.crypto as Crypto | undefined
  if (c && typeof c.randomUUID === 'function') return c.randomUUID()
  // RFC 4122 v4 fallback for older WebViews
  const bytes = new Uint8Array(16)
  if (c && typeof c.getRandomValues === 'function') c.getRandomValues(bytes)
  else for (let i = 0; i < 16; i += 1) bytes[i] = Math.floor(Math.random() * 256)
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

/** Money is stored in piasters (integer) so a float never loses a pound. */
export function toMinor(amount: number): number {
  return Math.round(amount * 100)
}

export function fromMinor(minor: number): number {
  return minor / 100
}

export function fmtMoney(minor: number, opts?: { sign?: boolean; compact?: boolean }): string {
  const value = fromMinor(Math.abs(minor))
  const sign = opts?.sign && minor !== 0 ? (minor < 0 ? '-' : '+') : minor < 0 ? '-' : ''
  if (opts?.compact && value >= 1000000) return `${sign}${(value / 1000000).toFixed(1)} م`
  if (opts?.compact && value >= 10000) return `${sign}${Math.round(value / 1000)} ألف`
  const [whole, frac] = value.toFixed(2).split('.')
  const grouped = (whole ?? '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return frac === '00' ? `${sign}${grouped}` : `${sign}${grouped}.${frac}`
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}
