import { useNavigate } from 'react-router-dom'
import { useSession, useTheme } from '../lib/store'
import { openDrawer } from './LiveDrawer'

export default function LiveHeader({ title, back }) {
  const [theme, setTheme] = useTheme()
  const [session] = useSession()
  const nav = useNavigate()
  const streak = (session.stats && session.stats.streak) || 0
  const moon = (
    <button className="thb" aria-label={theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 14.5A8.2 8.2 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />
      </svg>
    </button>
  )
  if (title) {
    return (
      <div className="top">
        <button className="bk2" aria-label="رجوع" onClick={() => (back ? nav(back) : nav(-1))}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5l7 7-7 7" /></svg>
        </button>
        <div className="brand" style={{ fontSize: '21px' }}>{title}</div>
        {moon}
      </div>
    )
  }
  return (
    <div className="top">
      <button className="mnb" aria-label="القائمة" aria-expanded="false" onClick={openDrawer}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></svg>
      </button>
      <div className="brand">
        <span className="lg nbl"><img className="wm" src="/logo/brand-wordmark-light.svg" alt="ذاكر" /><img className="em" src="/logo/brand-emblem-light.svg" alt="" /></span>
        <span className="lg nbd"><img className="wm" src="/logo/brand-wordmark-dark.svg" alt="ذاكر" /><img className="em" src="/logo/brand-emblem-dark.svg" alt="" /></span>
      </div>
      <div className="topr">
        {moon}
        {streak > 0 && (
          <div className="chip num" title="أيام متتالية" role="img" aria-label={'أيام متتالية: ' + streak}>
            <svg viewBox="0 0 24 24"><path d="M12 2.5c.6 3.2 4.5 5.2 4.5 10.2A4.5 4.5 0 0 1 12 17.2a4.5 4.5 0 0 1-4.5-4.5c0-1.8.8-2.9 1.7-3.9.2 1.3.9 2 1.6 2.3C10.2 8.2 10.4 5 12 2.5z" fill="#d2452f" /></svg>
            {streak}
          </div>
        )}
        <button className="ava guest" aria-label="حسابك" onClick={() => nav('/me')}>
          {session.user ? (session.user.name || 'حسابي').split(' ')[0] : 'ضيف'}
        </button>
      </div>
    </div>
  )
}
