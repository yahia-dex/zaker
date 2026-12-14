import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import LiveHeader from '../components/LiveHeader'
import { api } from '../lib/api'
import { useSession, progress } from '../lib/store'
import { getGoal, setGoal, GOALS, heat, heatClass, stats, todayCount } from '../lib/progress'

const AC = {
  pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3z"/><path d="M13.5 7.5l3 3"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10" width="15" height="10.5" rx="2.6"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10"/><circle cx="12" cy="15.3" r="1.2" fill="currentColor"/></svg>',
  eraser: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 19.5H20"/><path d="M5.2 15.6l8.3-8.3a2 2 0 0 1 2.8 0l1.9 1.9a2 2 0 0 1 0 2.8l-6.2 6.2H7.6l-2.4-2.6z"/></svg>',
  out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4.5h3.5A1.5 1.5 0 0 1 20 6v12a1.5 1.5 0 0 1-1.5 1.5H15"/><path d="M10.5 8L6.5 12l4 4"/><path d="M6.5 12H16"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 7h15"/><path d="M9.5 7V5.2A1.2 1.2 0 0 1 10.7 4h2.6a1.2 1.2 0 0 1 1.2 1.2V7"/><path d="M6.5 7l.9 12a1.6 1.6 0 0 0 1.6 1.5h6a1.6 1.6 0 0 0 1.6-1.5L17.5 7"/><path d="M10 11v6M14 11v6"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.2"/><path d="M12 11v5.5"/><circle cx="12" cy="7.9" r="1" fill="currentColor"/></svg>',
  target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="3.6"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.2 8.2 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>'
}

const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']

function monthYear(ts) {
  if (!ts) return ''
  const d = new Date(Number(ts) * 1000)
  return MONTHS[d.getMonth()] + ' ' + d.getFullYear()
}

function Kpis({ st }) {
  return (
    <div className="acc-kpis">
      <div className="acc-k"><b className="num">{st.answered}</b><span>أسئلة محلولة</span></div>
      <div className="acc-k"><b className="num">{st.answered ? st.acc + '٪' : '·'}</b><span>نسبة الصح</span></div>
      <div className="acc-k"><b className="num">{st.streak}</b><span>أيام متتالية</span></div>
      <div className="acc-k"><b className="num">{st.days}</b><span>أيام مذاكرة</span></div>
    </div>
  )
}

function Goal({ goal, today }) {
  const p = Math.min(100, Math.round((100 * today) / goal))
  return (
    <div className="acc-goal">
      <div className="acc-gl"><span>هدف النهاردة</span><b className="num">{today}/{goal}</b></div>
      <div className="acc-gb"><i style={{ width: p + '%' }} /></div>
    </div>
  )
}

function Heat() {
  const cells = heat()
  const studied = cells.filter(Boolean).length
  return (
    <div className="acc-heat">
      <div className="acc-hh"><b>آخر ٢٨ يوم</b><span>{studied ? studied + ' يوم فيهم مذاكرة' : 'لسه ما بدأتش'}</span></div>
      <div className="heat">{cells.map((n, i) => <i key={i} className={heatClass(n)} />)}</div>
    </div>
  )
}

function Row({ icon, label, value, onClick }) {
  return (
    <button className="acc-row" onClick={onClick}>
      <span className="acc-ri" dangerouslySetInnerHTML={{ __html: icon }} />
      <span className="acc-rl">{label}</span>
      <span className="acc-rv num" dir="ltr" hidden={!value}>{value}</span>
      <span className="acc-rc" dangerouslySetInnerHTML={{ __html: AC.back }} />
    </button>
  )
}

export default function Account() {
  const [session, setSession] = useSession()
  const nav = useNavigate()
  const [tick, setTick] = useState(0)
  const [mode, setMode] = useState('up')
  const [form, setForm] = useState({ name: '', email: '', username: '', password: '' })
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const [pwFocus, setPwFocus] = useState(false)

  useEffect(() => {
    const on = () => setTick((n) => n + 1)
    window.addEventListener('zk-progress', on)
    return () => window.removeEventListener('zk-progress', on)
  }, [])

  const st = stats()
  const goal = getGoal()
  const today = todayCount()
  const user = session.user

  async function submit(e) {
    e.preventDefault()
    if (busy) return
    setMsg('')
    if (mode === 'up' && !form.name.trim()) return setMsg('اكتب اسمك')
    if (!form.email.trim()) return setMsg('اكتب بريدك الإلكتروني')
    if (form.password.length < 8) return setMsg('كلمة المرور لازم 8 حروف على الأقل')
    setBusy(true)
    try {
      const d = mode === 'up'
        ? await api.register({ email: form.email.trim(), password: form.password, name: form.name.trim() })
        : await api.login({ email: form.email.trim(), password: form.password })
      if (mode === 'up' && form.username.trim()) {
        try {
          await fetch('/api/chat/username', {
            method: 'POST',
            credentials: 'include',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ username: form.username.trim() })
          })
        } catch { /* name is optional */ }
      }
      setSession({ loading: false, user: d.user || null, stats: null, username: '' })
      window.dispatchEvent(new Event('zk-progress'))
    } catch (ex) {
      const m = (ex.body && (ex.body.message || ex.body.error)) || ''
      setMsg(m || (mode === 'up' ? 'مش عارفين نعمل الحساب دلوقتي، جرّب تاني' : 'البريد الإلكتروني أو كلمة المرور غلط'))
    } finally {
      setBusy(false)
    }
  }

  async function signOut() {
    try { await api.logout() } catch { /* ignore */ }
    setSession({ loading: false, user: null, stats: null, username: '' })
  }

  function clearProgress() {
    if (!window.confirm('تمسح كل تقدمك؟ الأسئلة اللي حليتها هتتمسح.')) return
    localStorage.removeItem('zk-prog')
    localStorage.removeItem('zk-days')
    setTick((n) => n + 1)
  }

  function cycleGoal() {
    const i = GOALS.indexOf(goal)
    setGoal(GOALS[(i + 1) % GOALS.length])
  }

  async function post(url, body) {
    const r = await fetch(url, {
      method: 'POST',
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body || {})
    })
    try { return await r.json() } catch { return { ok: r.ok } }
  }

  async function changeName() {
    const name = window.prompt('اسمك', (user && user.name) || '')
    if (!name || !name.trim()) return
    const d = await post('/api/profile', { name: name.trim() })
    if (d && d.ok) setSession({ ...session, user: { ...user, name: name.trim() } })
    else window.alert((d && d.message) || 'مش عارف أحفظ الاسم دلوقتي')
  }

  async function changeUsername() {
    const v = window.prompt('اسم المستخدم (حروف إنجليزي وأرقام و _)', session.username || '')
    if (v == null) return
    const d = await post('/api/chat/username', { username: v.trim() })
    if (d && d.ok) setSession({ ...session, username: v.trim() })
    else window.alert((d && d.message) || 'مش عارف أحفظ اسم المستخدم')
  }

  async function changePassword() {
    const current = window.prompt('الباسورد الحالي')
    if (!current) return
    const next = window.prompt('الباسورد الجديد (8 حروف على الأقل)')
    if (!next) return
    if (next.length < 8) return window.alert('الباسورد الجديد لازم 8 حروف على الأقل')
    const d = await post('/api/auth/password', { current, next })
    if (d && d.ok) window.alert('الباسورد اتغير')
    else window.alert((d && d.message) || 'مش عارف أغيّره دلوقتي')
  }

  async function deleteAccount() {
    if (!window.confirm('تحذف حسابك؟ هيتشال اسمك وتقدمك وكل حاجة عليه، ومش هينفع نرجّعه.')) return
    const password = window.prompt('اكتب الباسورد عشان نأكد الحذف')
    if (!password) return
    const d = await post('/api/auth/delete', { password })
    if (d && d.ok) {
      localStorage.removeItem('zk-prog')
      localStorage.removeItem('zk-days')
      setSession({ loading: false, user: null, stats: null, username: '' })
    } else {
      window.alert((d && d.message) || 'مش عارف أمسح الحساب دلوقتي')
    }
  }

  const head = <LiveHeader title="حسابك" back="/" />

  if (session.loading) {
    return (
      <div className="scr">
        {head}
        <div className="acc-wait"><span className="sp" />بنجهز حسابك…</div>
      </div>
    )
  }

  if (user) {
    return (
      <div className="scr">
        {head}
        <div className="acc-me">
          <button className="acc-ava num" type="button" aria-label="صورة الحساب">
            {String(user.name || user.email || '؟').trim().slice(0, 1)}
          </button>
          <div className="acc-id">
            <b>{user.name || 'من غير اسم'}</b>
            {session.username ? <span className="acc-un" dir="ltr">@{session.username}</span> : null}
            <span className="acc-mail" dir="ltr">{user.email || ''}</span>
            {user.created_at ? <small>معانا من {monthYear(user.created_at)}</small> : null}
          </div>
          <button className="acc-edit" aria-label="تغيير الاسم" onClick={changeName}>
            <span dangerouslySetInnerHTML={{ __html: AC.pen }} />
          </button>
        </div>
        <div className="sec"><h3>تقدّمك</h3></div>
        <Kpis st={st} />
        <Goal goal={goal} today={today} />
        <Heat />
        <div className="acc-sync"><span className="acc-dot" /><span>تقدمك محفوظ على حسابك، وتفتح من أي موبايل تكمل من نفس المكان.</span></div>
        {st.subjects.length > 0 && (
          <>
            <div className="sec"><h3>المواد</h3></div>
            <div className="acc-list">
              {st.subjects.map((s) => (
                <div className="acc-sub" key={s.subject}>
                  <div className="acc-sh">
                    <b>{s.subject}</b>
                    <span className="num">{s.answered} محلول · {Math.round((100 * s.correct) / s.answered)}٪ صح</span>
                  </div>
                  <div className="acc-bar"><i style={{ width: Math.round((100 * s.correct) / s.answered) + '%' }} /></div>
                </div>
              ))}
            </div>
          </>
        )}
        <div className="sec"><h3>إعدادات</h3></div>
        <div className="acc-acts">
          <Row icon={AC.pen} label="تغيير الاسم" onClick={changeName} />
          <Row icon={AC.pen} label="اسم المستخدم" value={session.username ? '@' + session.username : 'اختار'} onClick={changeUsername} />
          <Row icon={AC.lock} label="تغيير الباسورد" onClick={changePassword} />
          <Row icon={AC.target} label="هدفك اليومي" value={goal + ' سؤال'} onClick={cycleGoal} />
          <Row icon={AC.moon} label="الوضع الليلي" value={document.documentElement.dataset.theme === 'dark' ? 'مفتوح' : 'مقفول'} onClick={() => {
            const dark = document.documentElement.dataset.theme === 'dark'
            document.documentElement.dataset.theme = dark ? 'light' : 'dark'
            localStorage.setItem('zk-theme', dark ? 'light' : 'dark')
            setTick((n) => n + 1)
          }} />
          <Row icon={AC.eraser} label="مسح تقدمي من الحساب" onClick={clearProgress} />
          <Row icon={AC.out} label="تسجيل خروج" onClick={signOut} />
          <Row icon={AC.trash} label="حذف الحساب" onClick={deleteAccount} />
          <Row icon={AC.info} label="عن المنصة" onClick={() => nav('/about')} />
        </div>
      </div>
    )
  }

  const up = mode === 'up'
  return (
    <div className="scr">
      {head}
      <div className="guestbar">
        <span className="gbadge">ضيف</span>
        <span>تقدمك محفوظ على الجهاز ده بس. اعمل حساب مجاني، وتقدمك يتحفظ معاك على أي موبايل.</span>
      </div>
      <div className="sec"><h3>تقدّمك على الجهاز ده</h3></div>
      <Kpis st={st} />
      <Goal goal={goal} today={today} />
      <Heat />
      <div className="acc-guest">
        <div className="acc-gh">
          <b>تقدمك دلوقتي على الجهاز ده بس</b>
          <span>اعمل حساب مجاني، وتقدمك يتحفظ على حسابك وتكمّل من أي موبايل تدخل منه بنفس الحساب.</span>
        </div>
        <div className="g2-title">{up ? 'إنشاء حساب' : 'دخول'}</div>
        <div className="g2-form">
          {up && (
            <div className="g2-f g2-nm on">
              <span>الاسم الكامل</span>
              <input type="text" maxLength={40} autoComplete="name" aria-label="الاسم الكامل" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
          )}
          <div className="g2-f">
            <span>البريد الإلكتروني</span>
            <input type="email" dir="ltr" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck="false" aria-label="البريد الإلكتروني" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          {up && (
            <div className="g2-unw on">
              <div className="g2-f g2-un">
                <span>اسم المستخدم</span>
                <input type="text" dir="ltr" maxLength={20} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck="false" aria-label="اسم المستخدم" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value.replace(/[^A-Za-z0-9_]/g, '') })} />
                <i className="g2-at" aria-hidden="true">@</i>
              </div>
            </div>
          )}
          <div className="g2-pwgrp">
            <div className="g2-f pw">
              <span>كلمة المرور</span>
              <input type={showPw ? 'text' : 'password'} dir="ltr" autoComplete={up ? 'new-password' : 'current-password'} aria-label="كلمة المرور" value={form.password} onFocus={() => setPwFocus(true)} onBlur={() => setPwFocus(false)} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              <button type="button" className="g2-eye" aria-label="إظهار كلمة المرور" onClick={() => setShowPw(!showPw)}>
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M2.5 12s3.6-6.5 9.5-6.5S21.5 12 21.5 12 17.9 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="2.7" /></svg>
              </button>
            </div>
            <div className="g2-hint" data-w="1" hidden={!pwFocus}>8 حروف على الأقل</div>
          </div>
          <div className="g2-msg" role="alert">{msg}</div>
          <button className="g2-go" type="button" disabled={busy} onClick={submit}>{busy ? 'ثواني...' : up ? 'سجّل وابدأ' : 'دخول'}</button>
        </div>
        <button className="g2-switch" type="button" onClick={() => { setMode(up ? 'in' : 'up'); setMsg('') }}>
          {up ? 'عندي حساب بالفعل' : 'معييش حساب، اعمل حساب جديد'}
        </button>
      </div>
      <a className="aboutlink" href="#/about">عن المنصة</a>
      <div className="cpr"><span className="cprk">© 2026</span> <span className="sig">يحيى رضا</span><span className="cprk"> · جميع الحقوق محفوظة</span></div>
    </div>
  )
}
