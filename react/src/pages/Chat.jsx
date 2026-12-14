import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { chat, timeOf } from '../lib/chat'
import { Empty, Skeleton } from '../components/ui'

export default function Chat() {
  const [state, setState] = useState({ loading: true })
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [copied, setCopied] = useState(false)
  const nav = useNavigate()

  useEffect(() => {
    chat.list()
      .then((d) => setState({ loading: false, data: d }))
      .catch((e) => setState({ loading: false, error: e.status }))
  }, [])

  async function addFriend(e) {
    e.preventDefault()
    setErr('')
    const c = code.trim().toUpperCase()
    if (!c) return
    try {
      const d = await chat.openDm(c)
      const id = d.thread && d.thread.id ? d.thread.id : d.id
      if (id) nav('/chat/t/' + id)
      else setErr('مش لاقي الكود ده')
    } catch (ex) {
      setErr(ex.body && ex.body.message ? ex.body.message : 'الكود مش مظبوط')
    }
  }

  if (state.loading) return <div className="mt-4"><Skeleton rows={4} /></div>

  if (state.error === 401) {
    return (
      <div>
        <h1 className="text-[26px]">الشات</h1>
        <div className="mt-4">
          <Empty
            title="الشات محتاج حساب"
            note="سجّل دخول عشان تشوف محادثاتك."
            action={<Link to="/me" className="mt-4 inline-flex min-h-[46px] items-center rounded-2xl bg-nile px-5 font-bold text-white">تسجيل الدخول</Link>}
          />
        </div>
      </div>
    )
  }

  const d = state.data || {}
  const threads = d.threads || []
  const me = d.me || {}

  return (
    <div>
      <h1 className="text-[26px]">الشات</h1>
      <p className="mt-1 text-[13.5px] text-soft">كودك اللي بتشاركه مع زمايلك، ومحادثاتك.</p>

      <div className="mt-4 flex items-center gap-2 rounded-xl2 border border-line bg-card p-3 shadow-soft">
        <span className="text-[12.5px] text-soft">كودك</span>
        <span dir="ltr" className="num flex-1 text-[17px] font-bold tracking-wide">{me.code || '-'}</span>
        <button
          onClick={() => {
            if (navigator.clipboard) navigator.clipboard.writeText(me.code || '')
            setCopied(true)
            setTimeout(() => setCopied(false), 1600)
          }}
          className="min-h-[38px] rounded-xl border border-line px-3 text-[12.5px] font-bold"
        >
          {copied ? 'اتنسخ' : 'انسخ'}
        </button>
      </div>

      <form onSubmit={addFriend} className="mt-2.5 flex gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="ZK-XXXXX"
          dir="ltr"
          aria-label="كود زميل"
          className="h-12 min-w-0 flex-1 rounded-2xl border border-line bg-card px-3 text-center text-[15px] tracking-wide outline-none focus:border-nile"
        />
        <button className="min-h-[48px] rounded-2xl bg-ink px-4 font-bold text-paper">أضف زميل</button>
      </form>
      {err && <p className="mt-2 rounded-xl bg-pen/10 px-3 py-2 text-[13px] font-semibold text-pen">{err}</p>}

      <div className="mt-5 space-y-2.5">
        {threads.length === 0 && <Empty title="مفيش محادثات لسه" note="ابعت كودك لزميلك، أو ابعتله كوده." />}
        {threads.map((t, i) => (
          <motion.div key={t.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.03, 0.2), duration: 0.26 }}>
            <Link to={'/chat/t/' + encodeURIComponent(t.id)} className="flex items-center gap-3 rounded-xl2 border border-line bg-card p-3 shadow-soft active:scale-[.99]">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-nile/10 text-[18px] font-bold text-nile">
                {(t.title || '؟').slice(0, 1)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate text-[15px] font-bold">{t.title || 'محادثة'}</span>
                  <span className="num shrink-0 text-[11px] text-soft">{t.lastAt ? timeOf(t.lastAt) : ''}</span>
                </span>
                <span className="mt-0.5 flex items-center justify-between gap-2">
                  <span className="truncate text-[12.5px] text-soft">{t.last || 'ابدأ الكلام'}</span>
                  {t.unread > 0 && (
                    <span className="num grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1.5 text-[11px] font-bold text-[#201a08]">{t.unread}</span>
                  )}
                </span>
              </span>
            </Link>
          </motion.div>
        ))}
      </div>

      <p className="mt-6 text-[12px] leading-relaxed text-soft">الصور والملفات والمجموعات وزيكا لسه على الشات القديم.</p>
    </div>
  )
}
