import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useSubjects, useSession, progress } from '../lib/store'
import { SubjectCard, SectionHead, Bar, Skeleton } from '../components/ui'
import { Icon } from '../components/icons'

export default function Home() {
  const { list, loading } = useSubjects()
  const [session] = useSession()
  const user = session.user
  const last = progress.last()
  const solved = progress.totalDone()
  const streak = (session.stats && session.stats.streak) || 0
  const first = (user && (user.name || user.email || '').split(' ')[0]) || ''
  const top = list.slice(0, 6)

  return (
    <div>
      <div className="mb-1 pt-1">
        <p className="text-[13.5px] text-soft">{first ? 'أهلًا يا ' + first : 'أهلًا بيك'}</p>
        <h1 className="mt-0.5 text-[26px]">مذاكرة النهاردة</h1>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.22, 0.9, 0.24, 1] }}
        className="relative mt-3 overflow-hidden rounded-[26px] bg-nile p-5 text-white"
        style={{ boxShadow: '0 14px 30px -14px rgba(14,74,90,.7)' }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-[.13]"
          style={{ backgroundImage: 'repeating-linear-gradient(0deg,transparent 0 31px,#fff 31px 32px)' }}
        />
        {last ? (
          <div className="relative">
            <p className="text-[12.5px] text-white/75">كمّل من حيث ما وقفت</p>
            <h2 className="mt-1 text-[22px]">{last.lesson}</h2>
            <p className="text-[13.5px] text-white/80">{last.subject}</p>
            <div className="mt-4 flex items-center justify-between gap-4">
              <Link
                to={'/practice?subject=' + encodeURIComponent(last.subject) + '&lesson=' + encodeURIComponent(last.lesson)}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-gold px-5 font-bold text-[#201a08] active:translate-y-[1px]"
              >
                <Icon name="play" className="h-5 w-5" />
                كمّل
              </Link>
              <span className="num text-[12.5px] text-white/75">{last.done.length} سؤال محلول</span>
            </div>
          </div>
        ) : (
          <div className="relative">
            <p className="text-[12.5px] text-white/75">أسئلة امتحانات حقيقية من 2014 لـ 2026</p>
            <h2 className="mt-1 text-[22px]">اختار مادتك وابدأ</h2>
            <p className="mt-1 text-[13.5px] text-white/80">سؤال ورا سؤال، وإجابة وشرح بعد كل محاولة.</p>
            <Link
              to="/subjects"
              className="mt-4 inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-gold px-5 font-bold text-[#201a08] active:translate-y-[1px]"
            >
              <Icon name="books" className="h-5 w-5" />
              المواد
            </Link>
          </div>
        )}
      </motion.div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {[
          { k: 'محلولة', v: solved, icon: 'check' },
          { k: 'مواد', v: list.length, icon: 'books' },
          { k: 'سلسلة', v: streak, icon: 'flame' }
        ].map((s, i) => (
          <motion.div
            key={s.k}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06 + i * 0.05, duration: 0.3 }}
            className="rounded-2xl border border-line bg-card p-3 shadow-soft"
          >
            <span className="flex items-center gap-1.5 text-soft">
              <Icon name={s.icon} className="h-4 w-4" />
              <span className="text-[12px] font-semibold">{s.k}</span>
            </span>
            <span className="num mt-1 block text-[20px] font-bold">{s.v}</span>
          </motion.div>
        ))}
      </div>

      <SectionHead title="المواد" action={<Link to="/subjects" className="text-[13.5px] font-semibold text-nile">كل المواد</Link>} />
      {loading ? <Skeleton rows={3} /> : (
        <div className="grid grid-cols-1 gap-2.5">
          {top.map((s, i) => (
            <SubjectCard key={s.subject} subject={s.subject} count={s.n} index={i} to={'/s/' + encodeURIComponent(s.subject)} />
          ))}
        </div>
      )}

      {solved > 0 && (
        <div className="mt-6 rounded-xl2 border border-line bg-card p-4 shadow-soft">
          <div className="flex items-baseline justify-between">
            <p className="text-[14px] font-bold">تقدّمك</p>
            <span className="num text-[12.5px] text-soft">{solved} سؤال</span>
          </div>
          <Bar value={solved} max={Math.max(solved, 50)} className="mt-2" tone="gold" />
          <p className="mt-2 text-[12.5px] text-soft">كل سؤال بتحله بيتسجل على الجهاز ده. سجّل دخول عشان يتحفظ على حسابك.</p>
        </div>
      )}

      <p className="mt-8 text-center text-[12px] text-soft">© يحيى رضا</p>
    </div>
  )
}
