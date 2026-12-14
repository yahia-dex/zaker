import { useState } from 'react'
import { motion } from 'framer-motion'
import { api } from '../lib/api'
import { useSession } from '../lib/store'
import { Icon } from '../components/icons'

export default function Account() {
  const [session, setSession] = useSession()
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ email: '', password: '', name: '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const user = session.user

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setErr('')
    try {
      const d = mode === 'login'
        ? await api.login({ email: form.email.trim(), password: form.password })
        : await api.register({ email: form.email.trim(), password: form.password, name: form.name.trim() })
      setSession({ loading: false, user: d.user || null, stats: null, username: '' })
    } catch (ex) {
      const map = {
        bad_login: 'الإيميل أو الباسورد غلط',
        bad_email: 'الإيميل مش مظبوط',
        weak_password: 'الباسورد لازم 8 حروف على الأقل',
        email_taken: 'الإيميل ده مسجّل قبل كده، سجّل دخول',
        rate_limited: 'محاولات كتير، جرّب بعد شوية'
      }
      setErr(map[ex.message] || 'حصلت مشكلة، جرّب تاني')
    } finally {
      setBusy(false)
    }
  }

  async function signOut() {
    try { await api.logout() } catch { /* ignore */ }
    setSession({ loading: false, user: null, stats: null, username: '' })
  }

  if (session.loading) {
    return <div className="mt-6 h-40 animate-pulse rounded-xl2 border border-line bg-card/70" />
  }

  if (user) {
    const s = session.stats || {}
    return (
      <div>
        <h1 className="text-[26px]">حسابك</h1>
        <div className="mt-4 rounded-xl2 border border-line bg-card p-4 shadow-soft">
          <div className="flex items-center gap-3">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-nile/10 text-[22px] font-bold text-nile">
              {(user.name || user.email || '؟').slice(0, 1)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[17px] font-bold">{user.name || 'طالب'}</p>
              <p dir="ltr" className="truncate text-left text-[12.5px] text-soft">{user.email}</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[
              { k: 'محلولة', v: s.answered || 0 },
              { k: 'صح', v: s.correct || 0 },
              { k: 'سلسلة', v: s.streak || 0 }
            ].map((x) => (
              <div key={x.k} className="rounded-2xl bg-paper p-2.5 text-center">
                <span className="num block text-[19px] font-bold">{x.v}</span>
                <span className="text-[11.5px] text-soft">{x.k}</span>
              </div>
            ))}
          </div>
          <button onClick={signOut} className="mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-line font-bold">
            <Icon name="logout" className="h-5 w-5" />
            تسجيل خروج
          </button>
        </div>
        <p className="mt-3 text-[12px] text-soft">التقدّم اللي بتحله في النسخة الجديدة بيتسجل على الجهاز ده.</p>
      </div>
    )
  }

  return (
    <div>
      <h1 className="text-[26px]">حسابك</h1>
      <p className="mt-1 text-[13.5px] text-soft">سجّل دخول عشان تقدّمك يتحفظ معاك على أي جهاز.</p>

      <div className="mt-4 flex rounded-2xl border border-line bg-card p-1">
        {[['login', 'دخول'], ['register', 'حساب جديد']].map(([k, label]) => (
          <button
            key={k}
            onClick={() => { setMode(k); setErr('') }}
            className="relative flex-1 rounded-xl py-2.5 text-[14px] font-bold"
          >
            {mode === k && (
              <motion.span layoutId="authtab" className="absolute inset-0 rounded-xl bg-nile" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />
            )}
            <span className={'relative ' + (mode === k ? 'text-white' : 'text-soft')}>{label}</span>
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mt-4 space-y-3">
        {mode === 'register' && (
          <Field label="الاسم" value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="اسمك" autoComplete="name" />
        )}
        <Field label="الإيميل" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} placeholder="you@example.com" autoComplete="email" dir="ltr" />
        <Field label="الباسورد" type="password" value={form.password} onChange={(v) => setForm({ ...form, password: v })} placeholder="٨ حروف على الأقل" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} dir="ltr" />
        {err && <p className="rounded-xl bg-pen/10 px-3 py-2 text-[13px] font-semibold text-pen">{err}</p>}
        <button disabled={busy} className="min-h-[50px] w-full rounded-2xl bg-ink font-bold text-paper disabled:opacity-40">
          {busy ? 'لحظة…' : mode === 'login' ? 'دخول' : 'اعمل حساب'}
        </button>
      </form>
      <p className="mt-4 text-[12px] leading-relaxed text-soft">
        نفس حساب ذاكر بتاعك على النسخة القديمة شغال هنا، الداتا واحدة.
      </p>
    </div>
  )
}

function Field({ label, value, onChange, type = 'text', placeholder, autoComplete, dir }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[12.5px] font-semibold text-soft">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        dir={dir}
        className="h-12 w-full rounded-2xl border border-line bg-card px-3 text-[15px] outline-none focus:border-nile"
      />
    </label>
  )
}
