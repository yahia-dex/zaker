import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { chat, timeOf } from '../lib/chat'
import { Icon } from '../components/icons'

export default function ChatThread() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const [state, setState] = useState({ loading: true, msgs: [], thread: null, me: null })
  const [text, setText] = useState('')
  const [err, setErr] = useState('')
  const lastId = useRef(0)
  const endRef = useRef(null)

  useEffect(() => {
    let alive = true
    chat.msgs(id)
      .then((d) => {
        if (!alive) return
        const msgs = d.msgs || []
        lastId.current = msgs.length ? msgs[msgs.length - 1].id : 0
        setState({ loading: false, msgs, thread: d.thread, me: d.me })
        if (lastId.current) chat.read(id, lastId.current).catch(() => {})
      })
      .catch((e) => alive && setState({ loading: false, msgs: [], error: e.status }))
    return () => { alive = false }
  }, [id])

  useEffect(() => {
    const t = setInterval(async () => {
      if (!lastId.current) return
      try {
        const d = await chat.poll(id, lastId.current)
        const fresh = d.msgs || []
        if (fresh.length) {
          lastId.current = fresh[fresh.length - 1].id
          setState((s) => ({ ...s, msgs: [...s.msgs, ...fresh] }))
          chat.read(id, lastId.current).catch(() => {})
        }
      } catch { /* keep polling */ }
    }, 6000)
    return () => clearInterval(t)
  }, [id])

  useEffect(() => {
    const t = setTimeout(() => { window.scrollTo({ top: document.body.scrollHeight }) }, 60)
    return () => clearTimeout(t)
  }, [state.msgs.length])

  async function send(e) {
    e.preventDefault()
    const body = text.trim()
    if (!body) return
    setText('')
    setErr('')
    try {
      await chat.send(id, body)
      const d = await chat.msgs(id)
      const msgs = d.msgs || []
      lastId.current = msgs.length ? msgs[msgs.length - 1].id : lastId.current
      setState((s) => ({ ...s, msgs }))
    } catch (ex) {
      setErr(ex.body && ex.body.message ? ex.body.message : 'الرسالة مبعتتش')
      setText(body)
    }
  }

  const meId = state.me && (state.me.id || state.me)
  const title = state.thread && state.thread.title ? state.thread.title : 'محادثة'
  const sub = state.thread && state.thread.kind === 'room' ? 'ساحة عامة · الكل هنا' : 'محادثة خاصة'
  const avatar = state.thread && state.thread.kind === 'room' ? '/room/room-av-320.webp?v=4' : null

  if (state.loading) return <div className="cz scr"><div className="cz-gtop"><div className="cz-gbar" /></div></div>
  if (state.error) {
    return (
      <div className="cz scr">
        <div className="cz-gtop"><div className="cz-gbar">
          <button className="cz-gbtn" aria-label="رجوع" onClick={() => nav('/chat')}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg></button>
          <div className="cz-gmid"><div className="cz-gcap"><span className="cz-gtxt"><b>{state.error === 403 ? 'مش عضو في المحادثة دي' : 'مش قادر أفتح المحادثة'}</b></span></div></div>
        </div></div>
      </div>
    )
  }

  return (
    <div className="cz scr is-thread">
      <div className="cz-gtop">
        <div className="cz-gbar">
          <button className="cz-gbtn" aria-label="رجوع" onClick={() => nav('/chat')}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
          </button>
          <div className="cz-gmid">
            <div className="cz-gav">
              {avatar ? <img className="zkav roomav" src={avatar} alt="" /> : <span className="cz-avt ini">{String(title).slice(0, 2)}</span>}
            </div>
            <div className="cz-gcap">
              <span className="cz-gtxt"><b>{title}</b><span className="cz-sub">{sub}</span></span>
            </div>
          </div>
          <button className="cz-gbtn" aria-label="خيارات">
            <svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.7" /><circle cx="12" cy="12" r="1.7" /><circle cx="19" cy="12" r="1.7" /></svg>
          </button>
        </div>
      </div>

      <div className="cz-thread">
        <div className="cz-stream">
          <div className="cz-day"><span>النهاردة</span></div>
          {state.msgs.map((m) => {
            const ai = m.k === 'ai'
            const mine = !ai && m.u === meId
            if (ai) {
              return (
                <div className="cz-airow" key={m.id}>
                  <img className="zkav zk-st-idle" src="/zika/pose-idle-96.webp" alt="" width="26" height="26" />
                  <div className="cz-msg ai">
                    <span className="who">زيكا <i className="cz-tag">ذكاء اصطناعي</i></span>
                    <div className="cz-bub">{m.b}</div>
                    <span className="tm num">{timeOf(m.at)}</span>
                  </div>
                </div>
              )
            }
            return (
              <div className={'cz-inrow' + (mine ? ' me' : '')} key={m.id}>
                <span className="cz-iav">
                  <span className="cz-avt ini sm">{String(m.n || '؟').slice(0, 2)}</span>
                </span>
                <div className="cz-msg">
                  {!mine && <span className="who">{m.n || 'طالب'}</span>}
                  <div className="cz-bub">{m.b}</div>
                  <span className="tm num">{timeOf(m.at)}</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {err && <p className="cz-err">{err}</p>}

      <form className="cz-form" onSubmit={send}>
        <div className="in">
          <textarea
            rows={1}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="اكتب رسالة…"
            aria-label="اكتب رسالة…"
          />
          <button type="submit" className="send" aria-label="ابعت">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12l16-8-6 8 6 8z" /></svg>
          </button>
        </div>
      </form>
    </div>
  )
}
