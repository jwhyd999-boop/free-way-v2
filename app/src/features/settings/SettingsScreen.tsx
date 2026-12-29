import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'
import { Download } from '@phosphor-icons/react/dist/csr/Download'
import { Upload } from '@phosphor-icons/react/dist/csr/Upload'
import { db, type Settings, type WidgetId } from '../../data/db'
import { loadProfile, saveProfile, saveSettings, wipeAll } from '../../data/repo'
import { Btn, Card, Chip, useToast } from '../../design/primitives'
import { Mark } from '../../design/icons'
import { minutesToHHMM } from '../../lib/date'

const WIDGET_LABEL: Record<WidgetId, string> = {
  next: 'دورك دلوقتي',
  progress: 'إنجاز اليوم',
  plan: 'خطة النهاردة',
  money: 'فلوس النهاردة',
  habits: 'العادات',
}

const WIDGETS: WidgetId[] = ['next', 'progress', 'plan', 'money']

export function SettingsScreen({
  settings,
  onSettings,
}: {
  settings: Settings
  onSettings: (s: Settings) => void
}) {
  const navigate = useNavigate()
  const { toast } = useToast()
  const profile = useLiveQuery(() => loadProfile(), [], null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const fileRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    setName(profile?.name ?? settings.name)
    setEmail(profile?.email ?? settings.email)
  }, [profile, settings.name, settings.email])

  const apply = async (patch: Partial<Settings>) => {
    await saveSettings(patch)
    onSettings({ ...settings, ...patch })
  }

  const exportBackup = async () => {
    const data = {
      app: 'FREE WAY',
      version: 5,
      exportedAt: new Date().toISOString(),
      tasks: await db.tasks.toArray(),
      projects: await db.projects.toArray(),
      pages: await db.pages.toArray(),
      events: await db.events.toArray(),
      habits: await db.habits.toArray(),
      habitLogs: await db.habitLogs.toArray(),
      accounts: await db.accounts.toArray(),
      txns: await db.txns.toArray(),
      budgets: await db.budgets.toArray(),
      recurring: await db.recurring.toArray(),
      goals: await db.goals.toArray(),
      profile: await db.profile.toArray(),
      settings: await db.settings.toArray(),
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `free-way-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast('النسخة الاحتياطية نزلت')
  }

  const importBackup = async (file: File) => {
    try {
      const text = await file.text()
      const data = JSON.parse(text) as Record<string, unknown>
      if (data.app !== 'FREE WAY') throw new Error('bad file')
      const tables = db as unknown as Record<string, { bulkPut: (rows: unknown[]) => Promise<unknown> }>
      for (const key of [
        'tasks',
        'projects',
        'pages',
        'events',
        'habits',
        'habitLogs',
        'accounts',
        'txns',
        'budgets',
        'recurring',
        'goals',
      ]) {
        const rows = data[key]
        const table = tables[key]
        if (table && Array.isArray(rows) && rows.length) await table.bulkPut(rows)
      }
      toast('النسخة رجعت')
    } catch {
      toast('الملف مش نسخة احتياطية صحيحة')
    }
  }

  return (
    <div className="fw-screen">
      <header className="fw-head">
        <div className="fw-eyebrow">الإعدادات</div>
        <h1 className="fw-display">ظبطها على مزاجك</h1>
      </header>

      <Card tight>
        <div className="fw-field-group">
          <label className="fw-label" htmlFor="s-name">
            الاسم
          </label>
          <input
            id="s-name"
            className="fw-field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => {
              if (name.trim()) void saveProfile({ name: name.trim() }).then(() => toast('اتحفظ'))
            }}
          />
        </div>
        <div className="fw-field-group">
          <label className="fw-label" htmlFor="s-email">
            الإيميل
          </label>
          <input
            id="s-email"
            className="fw-field"
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => void saveProfile({ email: email.trim() })}
            placeholder="you@example.com"
          />
        </div>
      </Card>

      <section className="fw-section">
        <div className="fw-section-head">
          <h2 className="fw-lead">الشكل</h2>
        </div>
        <div className="fw-seg">
          <button type="button" className="fw-seg__item" aria-pressed={settings.theme === 'dark'} onClick={() => void apply({ theme: 'dark' })}>
            غامق
          </button>
          <button type="button" className="fw-seg__item" aria-pressed={settings.theme === 'light'} onClick={() => void apply({ theme: 'light' })}>
            فاتح
          </button>
        </div>
      </section>

      <section className="fw-section">
        <div className="fw-section-head">
          <h2 className="fw-lead">يوم الشغل</h2>
        </div>
        <Card tight>
          <div className="fw-grid-2">
            <div>
              <label className="fw-label" htmlFor="s-ws">
                بيبدأ
              </label>
              <input
                id="s-ws"
                type="time"
                className="fw-field fw-num"
                value={minutesToHHMM(settings.workStart)}
                onChange={(e) => {
                  const [h, m] = e.target.value.split(':').map(Number)
                  void apply({ workStart: (h ?? 0) * 60 + (m ?? 0) })
                }}
              />
            </div>
            <div>
              <label className="fw-label" htmlFor="s-we">
                بيخلص
              </label>
              <input
                id="s-we"
                type="time"
                className="fw-field fw-num"
                value={minutesToHHMM(settings.workEnd)}
                onChange={(e) => {
                  const [h, m] = e.target.value.split(':').map(Number)
                  void apply({ workEnd: (h ?? 0) * 60 + (m ?? 0) })
                }}
              />
            </div>
          </div>
          <p className="fw-micro" style={{ marginTop: 10 }}>
            الأرقام دي بتحدد شريط اليوم وحساب الوقت الفاضي.
          </p>
        </Card>
      </section>

      <section className="fw-section">
        <div className="fw-section-head">
          <h2 className="fw-lead">شاشة النهاردة</h2>
          <span className="fw-micro">اختار اللي يظهر</span>
        </div>
        <div className="fw-chips fw-chips--wrap">
          {WIDGETS.map((w) => (
            <Chip
              key={w}
              on={settings.widgets.includes(w)}
              onClick={() => {
                const has = settings.widgets.includes(w)
                const next = has ? settings.widgets.filter((x) => x !== w) : [...settings.widgets, w]
                void apply({ widgets: next })
              }}
            >
              {WIDGET_LABEL[w]}
            </Chip>
          ))}
        </div>
      </section>

      <section className="fw-section">
        <div className="fw-section-head">
          <h2 className="fw-lead">النسخ الاحتياطي</h2>
        </div>
        <div className="fw-stack fw-gap-2">
          <Btn block onClick={exportBackup}>
            <Download size={18} weight="bold" />
            نزّل نسخة من كل بياناتك
          </Btn>
          <Btn block onClick={() => fileRef.current?.click()}>
            <Upload size={18} weight="bold" />
            رجّع من نسخة
          </Btn>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="fw-sr"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void importBackup(file)
              e.target.value = ''
            }}
          />
        </div>
      </section>

      <section className="fw-section">
        <Card>
          <div className="fw-row-between" style={{ alignItems: 'flex-start' }}>
            <div>
              <div className="fw-lead">FREE WAY</div>
              <div className="fw-micro" style={{ marginTop: 4 }}>
                النسخة 5.0.0 · مرحلة 1
              </div>
            </div>
            <Mark size={34} />
          </div>
          <hr className="fw-hr" />
          <p className="fw-meta" style={{ lineHeight: 1.8 }}>
            © 2026 FREE WAY — ملك مينا منير. جميع الحقوق محفوظة.
            <br />
            Designed by Mina Monir
          </p>
        </Card>
      </section>

      <section className="fw-section">
        <div className="fw-stack fw-gap-2">
          <Btn
            block
            onClick={() => {
              void wipeAll().then(() => {
                window.location.hash = '#/today'
                window.location.reload()
              })
            }}
          >
            سجّل خروج من الجهاز
          </Btn>
          <Btn
            variant="danger"
            block
            onClick={() => {
              if (window.confirm('هتمسح كل حاجة على الجهاز: المهام، الفلوس، والإعدادات. متأكد؟')) {
                void wipeAll().then(() => window.location.reload())
              }
            }}
          >
            امسح كل البيانات
          </Btn>
        </div>
      </section>

      <button type="button" className="fw-linkrow" onClick={() => navigate('/today')}>
        رجوع للنهاردة
      </button>
    </div>
  )
}
