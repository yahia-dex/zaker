import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Icon } from '../components/icons'

const LIVE = 'https://zaker-eg.pages.dev'

const tools = [
  { t: 'بنك الأسئلة', d: 'كل الأسئلة من كل الأوراق', icon: 'book', to: '/subjects' },
  { t: 'امتحان سريع', d: '10 أسئلة عشوائية من مادة', icon: 'clock', to: '/quick' },
  { t: 'دفتر الأخطاء', d: 'الأخطاء ترجعلك تاني', icon: 'pen', to: '/notebook' },
  { t: 'مراجعة الليلة', d: 'أهم حاجة قبل الامتحان', icon: 'moon', href: LIVE + '/#/night' },
  { t: 'خطتي', d: 'خطة للمتأخر', icon: 'target', href: LIVE + '/#/plan' },
  { t: 'وضع التركيز', d: 'سؤال في الشاشة، من غير تشتيت', icon: 'play', href: LIVE + '/#/focus' },
  { t: 'شرح الدروس', d: 'فيديوهات مرتبة بالدرس', icon: 'books', href: LIVE + '/#/sharh' },
  { t: 'الشات', d: 'ساحة ذاكر', icon: 'chat', href: LIVE + '/#/chat' }
]

export default function Tools() {
  return (
    <div>
      <h1 className="text-[26px]">أدوات</h1>
      <p className="mt-1 text-[13.5px] text-soft">اللي اتنقل للنسخة الجديدة شغال هنا، والباقي بيفتح على النسخة القديمة لحد ما يتحوّل.</p>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        {tools.map((x, i) => {
          const inner = (
            <div className="flex h-full flex-col gap-1.5 rounded-xl2 border border-line bg-card p-3.5 shadow-soft active:scale-[.98] transition-transform">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-nile/10 text-nile">
                <Icon name={x.icon} className="h-5 w-5" />
              </span>
              <span className="mt-1 text-[15px] font-bold">{x.t}</span>
              <span className="text-[12px] leading-snug text-soft">{x.d}</span>
              {x.href && <span className="mt-auto pt-1 text-[10.5px] font-semibold text-gold">النسخة القديمة</span>}
            </div>
          )
          return (
            <motion.div key={x.t} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03, duration: 0.26 }}>
              {x.to ? <Link to={x.to}>{inner}</Link> : <a href={x.href}>{inner}</a>}
            </motion.div>
          )
        })}
      </div>
      <p className="mt-6 text-[12px] leading-relaxed text-soft">
        التحويل لرياكت ماشي شاشة شاشة. الشات والامتحانات والشرح لسه على الكود القديم، وبيفتحوا في نفس المتصفح عادي.
      </p>
    </div>
  )
}
