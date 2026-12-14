import { Link, useNavigate } from 'react-router-dom'
import { useSubjects, useSession, progress, useTheme } from '../lib/store'

const WD = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت']
const MO = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']

function Flame() {
  return (
    <svg viewBox="0 0 24 24">
      <path d="M12 2.5c.6 3.2 4.5 5.2 4.5 10.2A4.5 4.5 0 0 1 12 17.2a4.5 4.5 0 0 1-4.5-4.5c0-1.8.8-2.9 1.7-3.9.2 1.3.9 2 1.6 2.3C10.2 8.2 10.4 5 12 2.5z" fill="#d2452f" />
    </svg>
  )
}

export default function Home() {
  const { list } = useSubjects()
  const [session] = useSession()
  const [theme, setTheme] = useTheme()
  const nav = useNavigate()
  const last = progress.last()
  const now = new Date()
  const streak = (session.stats && session.stats.streak) || 0
  const answered = (session.stats && session.stats.answered) || 0
  const accuracy = (session.stats && session.stats.accuracy) || 0
  const hour = now.getHours()
  const greet = hour < 12 ? 'صباح الخير' : hour < 17 ? 'مساء الخير' : 'مساء النور'

  const subs = list.slice(0, 6)
  const pct = last ? Math.round(((last.done || []).length / Math.max(1, (last.done || []).length + 9)) * 100) : 0

  return (
    <div className="scr still">
      <div className="top">
        <button className="mnb" aria-label="القائمة" aria-expanded="false">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" />
          </svg>
        </button>
        <div className="brand">
          <span className="lg nbl">
            <img className="wm" src="/logo/brand-wordmark-light.svg" alt="ذاكر" />
            <img className="em" src="/logo/brand-emblem-light.svg" alt="" />
          </span>
          <span className="lg nbd">
            <img className="wm" src="/logo/brand-wordmark-dark.svg" alt="ذاكر" />
            <img className="em" src="/logo/brand-emblem-dark.svg" alt="" />
          </span>
        </div>
        <div className="topr">
          <button className="thb" aria-label={theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 14.5A8.2 8.2 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />
            </svg>
          </button>
          <div className="chip num" title="أيام متتالية" role="img" aria-label={'أيام متتالية: ' + streak}>
            <Flame />
            {streak}
          </div>
          <button className="ava guest" aria-label="حسابك" onClick={() => nav('/me')}>
            {session.user ? (session.user.name || 'حسابي').split(' ')[0] : 'ضيف'}
          </button>
        </div>
      </div>

      <div className="hello">
        <small>{WD[now.getDay()] + ' ' + now.getDate() + ' ' + MO[now.getMonth()]}</small>
        <h1>{greet}</h1>
      </div>

      <div className="bhero">
        <div className="bcol">
          <section className="bresume">
            <div className="bring">
              <svg width="56" height="56" aria-hidden="true">
                <circle cx="28" cy="28" r="24" fill="none" stroke="#e9e6dc" strokeWidth="6" />
                <circle
                  cx="28" cy="28" r="24" fill="none" stroke="#0e7c74" strokeWidth="6" strokeLinecap="round"
                  strokeDasharray="150.8" strokeDashoffset={150.8 - (150.8 * pct) / 100}
                />
              </svg>
              <span className="num">{pct}٪</span>
            </div>
            <div className="btxt">
              <div className="bk">متابعة من حيث وقفت</div>
              <h2>{last ? last.lesson : 'اختار مادة وابدأ'}</h2>
              <div className="bs num">
                {last ? last.subject + ' · فاضل ' + Math.max(0, 10 - (last.done || []).length) + ' على هدف النهاردة' : 'مفيش درس بدأته لسه'}
              </div>
            </div>
          </section>
          <button
            className="btn gold bcta"
            onClick={() => nav(last
              ? '/practice?subject=' + encodeURIComponent(last.subject) + '&lesson=' + encodeURIComponent(last.lesson)
              : '/subjects')}
          >
            {last ? 'كمّل الدرس' : 'ابدأ'}
          </button>
        </div>
        <div className="bstat3">
          <div><b className="num">{answered}</b><small>سؤال النهاردة</small></div>
          <div><b className="num">{accuracy}٪</b><small>نسبة الصح</small></div>
          <div><b className="num">{streak}</b><small>يوم متتالي</small></div>
        </div>
      </div>

      <button className="tracklink" onClick={() => nav('/subjects')}>
        <span className="tl-i">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3.5" y="4" width="5" height="16" rx="1" />
            <rect x="10" y="4" width="5" height="16" rx="1" />
            <path d="M16.5 6.5l4 1-3.4 12.6-4-1" />
          </svg>
        </span>
        <span className="tl-t">
          <b>اختار شعبتك</b>
          <small>عشان نعرض لك موادك الأساسية بس</small>
        </span>
        <span className="tl-c">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </span>
      </button>

      <div className="sec">
        <h3>الأدوات</h3>
        <Link to="/tools">الكل</Link>
      </div>
      <div className="trow">
        {[
          { t: 'تركيز', to: '/quick' },
          { t: 'الغلطات', to: '/notebook' },
          { t: 'امتحان', to: '/quick' },
          { t: 'خطتي', to: '/tools' }
        ].map((x) => (
          <button key={x.t} className="tbtn" onClick={() => nav(x.to)}>
            <span style={{ color: '#0e7c74' }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                <circle cx="12" cy="12" r="8.2" />
                <circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none" />
              </svg>
            </span>
            {x.t}
          </button>
        ))}
      </div>

      <div className="sec">
        <h3>موادك</h3>
        <Link to="/subjects">كل المواد</Link>
      </div>
      <div className="bsub">
        {subs.map((s) => {
          const done = Object.entries(progress.all())
            .filter(([k]) => k.startsWith(s.subject + '|'))
            .reduce((n, [, v]) => n + (v.done || []).length, 0)
          const pc = s.n ? Math.round((done / s.n) * 100) : 0
          return (
            <button key={s.subject} className="bsub-i" onClick={() => nav('/s/' + encodeURIComponent(s.subject))}>
              <span className="bsub-h">
                <b>{s.subject}</b>
                <span className="bsub-pc num">{pc}٪</span>
              </span>
              <span className="bsub-ct">
                <span className="cnt num">{s.n} سؤال</span>
                {done > 0 && <span className="dn num"> · حليت {done}</span>}
              </span>
              <span className="pb"><i style={{ width: pc + '%' }} /></span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
