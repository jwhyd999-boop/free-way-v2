import { useState } from 'react'
import type { Profile } from '../../data/db'
import { codeLooksValid, markCodeUsed, normalizeCode, saveProfile, spotsLeft, TOTAL_SPOTS, usedCodes } from '../../data/repo'
import { Btn, Card } from '../../design/primitives'
import { Mark } from '../../design/icons'

const ADMIN_PHONE = '01282676848'
const WA_LINK = 'https://wa.me/201282676848?text=' + encodeURIComponent('مساء الخير كنت حابب اشترك ف الابليكيشن..')

export function Onboarding({ onDone }: { onDone: (p: Profile) => void }) {
  const [step, setStep] = useState<'offer' | 'profile'>('offer')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [age, setAge] = useState('')
  const [job, setJob] = useState('')
  const [hobbies, setHobbies] = useState('')

  const left = spotsLeft()
  const closed = left === 0 && usedCodes().length >= TOTAL_SPOTS

  const claim = () => {
    const normal = normalizeCode(code)
    if (!codeLooksValid(normal)) {
      setError('الكود شكله مش صح. الشكل: FW-XXXX-XXXX')
      return
    }
    if (usedCodes().includes(normal)) {
      setError('الكود ده اتستخدم قبل كده')
      return
    }
    setError('')
    markCodeUsed(normal)
    setStep('profile')
  }

  const finish = async () => {
    const trimmed = name.trim()
    if (!trimmed) return
    const profile = await saveProfile({
      name: trimmed,
      email: email.trim(),
      age,
      job,
      hobbies,
      inviteCode: normalizeCode(code),
      spot: TOTAL_SPOTS - left + 1,
    })
    onDone(profile)
  }

  if (closed) {
    return (
      <div className="fw-app fw-onb">
        <div className="fw-screen fw-onb__inner">
          <Mark size={44} />
          <h1 className="fw-display" style={{ marginTop: 18 }}>
            الأماكن العشرة اتملت
          </h1>
          <p className="fw-meta" style={{ marginTop: 10 }}>
            التسجيل اتقفل. لو حابب تعرف أكتر أو تستنى مكان يفضى، كلمني على الرقم ده.
          </p>
          <Card style={{ marginTop: 22, width: '100%' }}>
            <div className="fw-eyebrow">رقم الإدارة</div>
            <div className="fw-hero-num fw-num" style={{ fontSize: 28, marginTop: 6 }}>
              {ADMIN_PHONE}
            </div>
            <a className="fw-btn fw-btn--primary fw-btn--block" style={{ marginTop: 16 }} href={WA_LINK} target="_blank" rel="noreferrer">
              كلّمني على واتساب
            </a>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="fw-app fw-onb">
      <div className="fw-screen fw-onb__inner">
        {step === 'offer' ? (
          <>
            <div className="fw-onb__mark">
              <Mark size={48} />
            </div>
            <h1 className="fw-display">FREE WAY</h1>
            <p className="fw-onb__tag">وقتك في إيدك</p>

            <div className="fw-onb__spots">
              <span className="fw-onb__spots-num fw-num">{left}</span>
              <span>فاضل من {TOTAL_SPOTS}</span>
            </div>

            <Card style={{ marginTop: 22, width: '100%' }}>
              <div className="fw-eyebrow">كود الدخول</div>
              <input
                className="fw-field fw-onb__code"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value)
                  setError('')
                }}
                placeholder="FW-XXXX-XXXX"
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                dir="ltr"
                aria-label="كود الدخول"
              />
              {error ? <p className="fw-onb__error">{error}</p> : null}
              <Btn variant="primary" block lg onClick={claim} disabled={!code.trim()} className="fw-onb__cta">
                ادخل بالكود
              </Btn>
              <p className="fw-micro" style={{ marginTop: 12, textAlign: 'center' }}>
                مجاني وبدون إعلانات لأول {TOTAL_SPOTS} أشخاص. الكود بيشتغل مرة واحدة.
              </p>
            </Card>

            <p className="fw-onb__note">
              النسخة دي بتحفظ بياناتك على جهازك. الحساب بالإيميل والباسورد والاسترجاع على السيرفر جاي في المرحلة الجاية.
            </p>
          </>
        ) : (
          <>
            <h1 className="fw-title" style={{ marginTop: 8 }}>
              عرّفني بنفسك
            </h1>
            <p className="fw-meta" style={{ marginTop: 6 }}>
              الاسم بس هو المطلوب. الباقي اختياري وبيساعدني أظبط التطبيق عليك.
            </p>

            <Card style={{ marginTop: 20, width: '100%' }}>
              <div className="fw-field-group">
                <label className="fw-label" htmlFor="p-name">
                  الاسم
                </label>
                <input
                  id="p-name"
                  className="fw-field"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مينا"
                  autoComplete="given-name"
                />
              </div>
              <div className="fw-field-group">
                <label className="fw-label" htmlFor="p-email">
                  الإيميل (اختياري)
                </label>
                <input
                  id="p-email"
                  className="fw-field"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  dir="ltr"
                  autoComplete="email"
                />
              </div>
              <div className="fw-grid-2 fw-field-group">
                <div>
                  <label className="fw-label" htmlFor="p-age">
                    السن
                  </label>
                  <input id="p-age" className="fw-field" value={age} onChange={(e) => setAge(e.target.value)} />
                </div>
                <div>
                  <label className="fw-label" htmlFor="p-job">
                    الشغل
                  </label>
                  <input id="p-job" className="fw-field" value={job} onChange={(e) => setJob(e.target.value)} />
                </div>
              </div>
              <div className="fw-field-group">
                <label className="fw-label" htmlFor="p-hob">
                  بتحب تعمل إيه في وقتك؟
                </label>
                <input id="p-hob" className="fw-field" value={hobbies} onChange={(e) => setHobbies(e.target.value)} />
              </div>
            </Card>

            <Btn variant="primary" block lg onClick={finish} disabled={!name.trim()} className="fw-onb__cta">
              يلا نبدأ
            </Btn>
          </>
        )}
      </div>
    </div>
  )
}
