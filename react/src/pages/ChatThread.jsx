import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { chat, timeOf } from '../lib/chat'
import { Icon } from '../components/icons'

export default function ChatThread() {
  const { id = '' } = useParams()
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

  if (state.loading) return <div className="mt-4 h-24 animate-pulse rounded-xl2 border border-line bg-card/70" />
  if (state.error) {
    return (
      <div className="mt-4 rounded-xl2 border border-line bg-card p-5 text-center">
        <p className="font-bold">{state.error === 403 ? 'مش عضو في المحادثة دي' : 'مش قادر أفتح المحادثة'}</p>
        <Link to="/chat" className="mt-3 inline-block text-nile font-bold">رجوع للشات</Link>
      </div>
    )
  }

  return (
    <div className="flex min-h-[70vh] flex-col">
      <div className="flex items-center gap-2">
        <Link to="/chat" className="inline-flex min-h-[40px] items-center gap-1 text-[13.5px] font-semibold text-soft">
          <Icon name="chevron" className="h-4 w-4 rotate-180" />
          الشات
        </Link>
        <span className="mx-auto truncate text-[15px] font-bold">{title}</span>
        <span className="w-10" />
      </div>

      <div className="mt-3 flex-1 space-y-2 pb-24">
        {state.msgs.map((m) => {
          const mine = m.u === meId
          const ai = m.k === 'ai'
          return (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              className={'flex ' + (mine ? 'justify-start' : 'justify-end')}
            >
              <div className={'max-w-[82%] rounded-2xl px-3 py-2 ' + (ai ? 'bg-gold/10 border border-gold/40' : mine ? 'bg-nile text-white' : 'border border-line bg-card')}>
                {!mine && !ai && <p className="mb-0.5 text-[11px] font-bold text-soft">{m.n || 'طالب'}</p>}
                {ai && <p className="mb-0.5 text-[11px] font-bold text-gold">زيكا · ذكاء اصطناعي</p>}
                <p className="whitespace-pre-wrap text-[14.5px] leading-[1.7]">{m.b}</p>
                <p className={'num mt-1 text-[10.5px] ' + (mine && !ai ? 'text-white/60' : 'text-soft')}>{timeOf(m.at)}</p>
              </div>
            </motion.div>
          )
        })}
        <div ref={endRef} className="h-6" />
      </div>

      {err && <p className="mt-2 rounded-xl bg-pen/10 px-3 py-2 text-[13px] font-semibold text-pen">{err}</p>}

      <form onSubmit={send} className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-[560px] items-end gap-2 border-t border-line bg-paper/95 px-3 py-2 backdrop-blur-md">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="اكتب رسالة"
          aria-label="اكتب رسالة"
          className="min-h-[42px] min-w-0 flex-1 bg-transparent px-2 text-[15px] outline-none placeholder:text-soft"
        />
        <button className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-nile text-white" aria-label="ابعت">
          <Icon name="chevron" className="h-5 w-5 rotate-180" />
        </button>
      </form>
    </div>
  )
}
