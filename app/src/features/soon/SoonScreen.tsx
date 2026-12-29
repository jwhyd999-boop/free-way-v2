import { useNavigate } from 'react-router-dom'
import { ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { Btn, Card } from '../../design/primitives'
import { Mark } from '../../design/icons'

const CONTENT: Record<string, { what: string; items: string[] }> = {
  البورد: {
    what: 'البوردات بترتب نفس المهام اللي عندك في أعمدة، بدل قائمة واحدة طويلة.',
    items: ['أعمدة تقدر تغير اسمها وترتيبها', 'سحب الكروت بين الأعمدة', 'قوالب جاهزة: مشروع، سبرنت، محتوى', 'سجل بكل حركة في البورد'],
  },
  المعرفة: {
    what: 'المعرفة هي مكان الملاحظات، مربوطة بالمهام والمواعيد بنفس اليوم.',
    items: ['مجلدات وملاحظات', 'محرر كامل بالعناوين والقوايم', 'ربط الملاحظات ببعضها', 'سجل نسخ قديمة ترجع لأي واحدة'],
  },
  التقويم: {
    what: 'التقويم بيجمع المواعيد والمهام على نفس الشاشة.',
    items: ['شهر وأسبوع', 'أكتر من تقويم بلون لكل واحد', 'المواعيد المتكررة', 'سحب لإنشاء موعد أو تحريكه'],
  },
  العادات: {
    what: 'العادات بتتابع الحاجات اللي بتتكرر كل يوم أو أيام محددة.',
    items: ['علامة لكل يوم', 'سلسلة الأيام المتصلة', 'نسبة الالتزام الأسبوعية', 'أرشفة من غير ما تمسح التاريخ'],
  },
  التركيز: {
    what: 'مؤقت التركيز بيمشي معاك حتى لو قفلت الشاشة.',
    items: ['٢٥/٥ و٥٠/١٠ أو وقت تختاره', 'ربط الجلسة بمهمة', 'جلسات اليوم', 'وضع عدم الإزعاج'],
  },
}

export function SoonScreen({ title }: { title: string }) {
  const navigate = useNavigate()
  const content = CONTENT[title]
  return (
    <div className="fw-screen">
      <header className="fw-head">
        <div className="fw-eyebrow">المرحلة الجاية</div>
        <h1 className="fw-display">{title}</h1>
      </header>

      <Card>
        <div className="fw-row-between" style={{ alignItems: 'flex-start' }}>
          <p className="fw-body" style={{ color: 'var(--fw-txt-72)', lineHeight: 1.7 }}>
            {content?.what ?? 'الشاشة دي لسه بتتبني.'}
          </p>
          <Mark size={30} />
        </div>
        <hr className="fw-hr" />
        <ul className="fw-soon-list">
          {(content?.items ?? []).map((item) => (
            <li key={item}>
              <span className="fw-dot" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      </Card>

      <p className="fw-micro" style={{ marginTop: 16, textAlign: 'center', lineHeight: 1.8 }}>
        الشاشة دي مش جاهزة في النسخة اللي في إيدك دلوقتي. مش هتلاقي فيها حاجة وهمية — بس لما تخلص هتشتغل على نفس بياناتك.
      </p>

      <Btn block onClick={() => navigate('/today')} className="fw-soon-back">
        <ArrowRight size={18} weight="bold" />
        رجوع للنهاردة
      </Btn>
    </div>
  )
}
