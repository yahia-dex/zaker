import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { chat, timeOf } from '../lib/chat'

function initials(name) {
  const s = String(name || '؟').trim()
  return s.slice(0, 2)
}

export default function Chat() {
  const [state, setState] = useState({ loading: true })
  const nav = useNavigate()

  useEffect(() => {
    let alive = true
    chat.list()
      .then((d) => alive && setState({ loading: false, data: d }))
      .catch((e) => alive && setState({ loading: false, error: e.status }))
    return () => { alive = false }
  }, [])

  if (state.loading) {
    return <div className="cz scr"><div className="cz-top"><h1>الشات</h1></div><div className="cz-body" /></div>
  }

  if (state.error === 401) {
    return (
      <div className="cz scr">
        <div className="cz-top"><h1>الشات</h1></div>
        <div className="cz-body">
          <p className="cz-lead">الشات محتاج حساب. سجّل أو ادخل عشان تكلّم الطلاب وتشوف المحادثات.</p>
          <Link to="/me" className="btn block">سجّل أو ادخل</Link>
          <p className="cz-back"><Link to="/">رجوع للرئيسية</Link></p>
        </div>
      </div>
    )
  }

  const d = state.data || {}
  const threads = d.threads || []
  const me = d.me || {}

  return (
    <div className="cz scr">
      <div className="cz-top">
        <h1>الشات</h1>
        <button className="cz-me" aria-label="بروفايلي" onClick={() => nav('/me')}>
          <span className="cz-avt ini sm">{initials(me.name || me.uname)}</span>
        </button>
        <button className="cz-ico" aria-label="محادثة جديدة" onClick={() => nav('/me')}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
        </button>
      </div>

      <div className="cz-sbox">
        <span className="cz-sico">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.6-3.6" /></svg>
        </span>
        <input id="czfind" type="search" placeholder="ابحث عن أي طالب بالاسم أو @اليوزر" aria-label="ابحث عن أي طالب بالاسم أو @اليوزر" />
      </div>

      <div className="cz-seg">
        <button type="button" className="on">الرسايل</button>
        <button type="button">الطلبات</button>
      </div>

      <div className="cz-body">
        <button className="cz-zika" onClick={() => nav('/chat/t/zika')}>
          <img className="zkav" src="/zika/head-128.webp" alt="زيكا" width="42" height="42" />
          <span className="t"><b>زيكا</b><span>مساعدك في المنهج · اسأل عن أي درس أو سؤال</span></span>
        </button>

        <div className="cz-acts">
          <button type="button">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="9" r="3.2" /><path d="M3.5 19c.6-2.7 2.8-4.3 5.5-4.3s4.9 1.6 5.5 4.3" /><circle cx="17" cy="10" r="2.4" /><path d="M16 14.6c2.3.2 3.9 1.6 4.4 4" /></svg>
            مجموعة جديدة
          </button>
          <button type="button">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 12.5c0 3.6-3.6 6.5-8 6.5a9.6 9.6 0 0 1-2.6-.35L5 20.5l1-3.1A6.6 6.6 0 0 1 4 12.5C4 8.9 7.6 6 12 6s8 2.9 8 6.5z" /></svg>
            أضف زميل
          </button>
        </div>

        <div className="cz-code">
          <button type="button" className="cz-cme">
            <span className="cz-avt ini me-av">{initials(me.name || me.uname)}</span>
            <span className="grow">
              <span className="k">اسم المستخدم بتاعك · دوس تفتح بروفايلك</span>
              <br />
              <b id="czcode" dir="ltr">{me.uname ? '@' + me.uname : me.code || '-'}</b>
            </span>
          </button>
          <button className="cz-copy">غيّر</button>
        </div>

        <ul className="cz-list">
          {threads.map((t) => (
            <li key={t.id}>
              <button className="cz-row" onClick={() => nav('/chat/t/' + encodeURIComponent(t.id))}>
                <span className={'cz-avt ini ' + (t.kind === 'room' ? 'room' : '')}>{initials(t.title)}</span>
                <span className="m">
                  <b>{t.title || 'محادثة'}</b>
                  <span>{t.last || 'ابدأ الكلام'}</span>
                </span>
                <span className="r">
                  <time className="num">{t.lastAt ? timeOf(t.lastAt) : ''}</time>
                  {t.unread > 0 ? <i className="cz-un num">{t.unread}</i> : null}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {threads.length === 0 && <p className="cz-lead">مفيش محادثات لسه.</p>}
      </div>
    </div>
  )
}
