import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { api } from '../lib/api'
import { progress } from '../lib/store'
import { Bar, Empty, Skeleton } from '../components/ui'
import { Icon } from '../components/icons'
import MathText from '../components/MathText'

const LETTER = { a: 'أ', b: 'ب', c: 'ج', d: 'د' }

function answerKey(q) {
  const a = String(q.answer || '').trim().toLowerCase()
  if (['a', 'b', 'c', 'd'].includes(a)) return a
  for (const k of ['a', 'b', 'c', 'd']) {
    const v = String(q[k] || '').trim()
    if (v && v === String(q.answer || '').trim()) return k
  }
  return null
}

function figsOf(q) {
  try {
    const v = JSON.parse(q.figs || '[]')
    if (!Array.isArray(v)) return []
    return v.map((f) => (typeof f === 'string' ? f : f && (f.url || f.src || f.u))).filter(Boolean)
  } catch { return [] }
}

export default function Practice() {
  const [params] = useSearchParams()
  const subject = params.get('subject') || ''
  const lesson = params.get('lesson') || ''
  const limit = Number(params.get('n') || 0)
  const shuffle = params.get('shuffle') === '1'
  const startAt = Number(params.get('i') || 0)
  const ids = (params.get('ids') || '').split(',').filter(Boolean)
  const [state, setState] = useState({ loading: true, questions: [] })
  const [i, setI] = useState(startAt > 0 ? startAt : 0)
  const [picked, setPicked] = useState(null)
  const [revealed, setRevealed] = useState(false)
  const [essay, setEssay] = useState('')
  const [score, setScore] = useState({ ok: 0, n: 0 })
  const [done, setDone] = useState(false)

  useEffect(() => {
    let alive = true
    setState({ loading: true, questions: [] })
    const load = ids.length
      ? Promise.all(ids.map((id) => api.q(id).then((d) => d.question).catch(() => null))).then((list) => ({ questions: list.filter(Boolean) }))
      : api.questions(subject, lesson)
    load
      .then((d) => {
        if (!alive) return
        let list = d.questions || []
        if (!shuffle && !limit && startAt === 0) {
          const saved = Number(localStorage.getItem('zk-pos:' + subject + '|' + lesson) || 0)
          if (saved > 0 && saved < list.length) setI(saved)
        }
        if (shuffle) list = [...list].sort(() => Math.random() - 0.5)
        if (limit > 0) list = list.slice(0, limit)
        setState({ loading: false, questions: list })
      })
      .catch(() => { if (alive) setState({ loading: false, questions: [], error: true }) })
    return () => { alive = false }
  }, [subject, lesson, limit, shuffle])

  const qs = state.questions
  const q = qs[i]
  const isMcq = !!(q && (q.a || q.b || q.c || q.d))
  const key = q ? answerKey(q) : null
  const figs = useMemo(() => (q ? figsOf(q) : []), [q])

  function choose(k) {
    if (revealed) return
    setPicked(k)
    setRevealed(true)
    const correct = k === key
    progress.mark(subject, lesson, q.id, correct)
    setScore((s) => ({ ok: s.ok + (correct ? 1 : 0), n: s.n + 1 }))
  }

  function revealEssay() {
    if (revealed) return
    setRevealed(true)
    progress.mark(subject, lesson, q.id, false)
    setScore((s) => ({ ok: s.ok, n: s.n + 1 }))
  }

  function next() {
    if (i + 1 >= qs.length) { setDone(true); return }
    try { localStorage.setItem('zk-pos:' + subject + '|' + lesson, String(i + 1)) } catch (e) {}
    setI(i + 1)
    setPicked(null)
    setRevealed(false)
    setEssay('')
    window.scrollTo({ top: 0 })
  }

  function restart() {
    setI(0); setPicked(null); setRevealed(false); setEssay(''); setScore({ ok: 0, n: 0 }); setDone(false)
  }

  const backTo = subject ? '/s/' + encodeURIComponent(subject) : '/subjects'

  if (state.loading) {
    return (
      <div>
        <div className="h-12 w-40 animate-pulse rounded-xl bg-card/70" />
        <div className="mt-4 h-56 animate-pulse rounded-xl2 border border-line bg-card/70" />
      </div>
    )
  }
  if (state.error || !qs.length) {
    return (
      <div>
        <BackLink to={backTo} label={subject || 'المواد'} />
        <div className="mt-4"><Empty title="مفيش أسئلة في الدرس ده" note="جرّب درس تاني من المادة." /></div>
      </div>
    )
  }

  if (done) {
    const pct = score.n ? Math.round((score.ok / score.n) * 100) : 0
    return (
      <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3 }}>
        <div className="mt-6 rounded-[26px] border border-line bg-card p-6 text-center shadow-soft">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-ok/10 text-ok">
            <Icon name="check" className="h-8 w-8" />
          </span>
          <h1 className="mt-3 text-[24px]">خلصت الدرس</h1>
          <p className="num mt-1 text-[14px] text-soft">{lesson}</p>
          <p dir="ltr" className="num mt-4 text-[34px] font-bold">{score.ok} / {score.n}</p>
          <p className="num text-[13px] text-soft">دقة {pct}%</p>
          <div className="mt-5 flex flex-col gap-2">
            <button onClick={restart} className="min-h-[48px] rounded-2xl bg-ink font-bold text-paper">حل تاني</button>
            <Link to={backTo} className="grid min-h-[48px] place-items-center rounded-2xl border-2 border-line font-bold">دروس {subject}</Link>
          </div>
        </div>
      </motion.div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <BackLink to={backTo} label={lesson} />
        <span dir="ltr" className="num shrink-0 text-[12.5px] text-soft">{i + 1} / {qs.length}</span>
      </div>
      <Bar value={i + (revealed ? 1 : 0)} max={qs.length} className="mt-2" tone="gold" />

      <AnimatePresence mode="wait">
        <motion.div
          key={q.id}
          initial={{ opacity: 0, x: -14 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 14 }}
          transition={{ duration: 0.22, ease: [0.22, 0.9, 0.24, 1] }}
          className="mt-4 rounded-xl2 border border-line bg-card p-4 shadow-soft"
        >
          <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
            {q.year ? <span className="num rounded-full bg-line/50 px-2 py-0.5 font-semibold">{q.year}</span> : null}
            {q.session ? <span className="rounded-full bg-line/50 px-2 py-0.5 font-semibold">{q.session}</span> : null}
            {q.src === 'ai' ? <span className="rounded-full bg-gold/15 px-2 py-0.5 font-semibold text-gold">AI</span> : null}
          </div>

          <p className="mt-3 whitespace-pre-wrap text-[16.5px] leading-[1.85]"><MathText text={q.body} /></p>

          {figs.map((src, n) => (
            <img key={n} src={src} alt={'شكل السؤال ' + (n + 1)} className="mt-3 w-full rounded-xl border border-line" loading="lazy" />
          ))}

          {isMcq ? (
            <div className="mt-4 space-y-2">
              {['a', 'b', 'c', 'd'].map((k) => {
                if (!q[k]) return null
                const isKey = key === k
                const isPick = picked === k
                let cls = 'border-line bg-paper'
                if (revealed && isKey) cls = 'border-ok bg-ok/10'
                else if (revealed && isPick) cls = 'border-pen bg-pen/10'
                return (
                  <motion.button
                    key={k}
                    onClick={() => choose(k)}
                    disabled={revealed}
                    animate={revealed && isPick && !isKey ? { x: [0, -6, 6, -3, 0] } : {}}
                    transition={{ duration: 0.32 }}
                    className={'flex w-full items-start gap-3 rounded-2xl border-2 p-3 text-right ' + cls}
                  >
                    <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-current text-[13px] font-bold">
                      {LETTER[k]}
                    </span>
                    <span className="flex-1 text-[15px] leading-[1.7]"><MathText text={q[k]} /></span>
                    {revealed && isKey && <Icon name="check" className="mt-1 h-5 w-5 shrink-0 text-ok" />}
                    {revealed && isPick && !isKey && <Icon name="x" className="mt-1 h-5 w-5 shrink-0 text-pen" />}
                  </motion.button>
                )
              })}
            </div>
          ) : (
            <div className="mt-4">
              <textarea
                value={essay}
                onChange={(e) => setEssay(e.target.value)}
                disabled={revealed}
                rows={4}
                placeholder="اكتب إجابتك هنا"
                className="w-full resize-y rounded-2xl border border-line bg-paper p-3 text-[15px] leading-[1.8] outline-none focus:border-nile"
              />
              {!revealed && (
                <button onClick={revealEssay} className="mt-2 min-h-[46px] w-full rounded-2xl bg-ink font-bold text-paper">
                  شوف الإجابة
                </button>
              )}
            </div>
          )}

          <AnimatePresence>
            {revealed && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.26, ease: [0.22, 0.9, 0.24, 1] }}
                className="overflow-hidden"
              >
                <div className="mt-4 border-t border-line pt-3">
                  {isMcq ? (
                    <p className={'text-[14px] font-bold ' + (picked === key ? 'text-ok' : 'text-pen')}>
                      {picked === key ? 'إجابة صح' : 'الإجابة كانت ' + (key ? LETTER[key] : '')}
                    </p>
                  ) : (
                    <p className="text-[14px] font-bold text-nile">الإجابة النموذجية</p>
                  )}
                  {q.answer && !isMcq && <p className="mt-1 whitespace-pre-wrap text-[15px] leading-[1.8]"><MathText text={q.answer} /></p>}
                  {q.explanation && (
                    <>
                      <p className="mt-3 text-[13px] font-bold text-soft">ليه؟</p>
                      <p className="mt-1 whitespace-pre-wrap text-[15px] leading-[1.85]"><MathText text={q.explanation} /></p>
                    </>
                  )}
                  {(q.src === 'ai' || !q.answer) && (
                    <p className="mt-3 block rounded-xl bg-gold/10 px-3 py-2 text-[12.5px] font-semibold text-gold">
                      إجابة AI غير رسمية
                    </p>
                  )}
                  {q.source_page && <p className="num mt-2 text-[11.5px] text-soft">صفحة {q.source_page} في ورقة الامتحان</p>}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </AnimatePresence>

      {revealed && (
        <motion.button
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={next}
          className="mt-3 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-nile font-bold text-white"
        >
          {i + 1 >= qs.length ? 'خلصت' : 'السؤال اللي بعده'}
          <Icon name="chevron" className="h-5 w-5 rotate-180" />
        </motion.button>
      )}
    </div>
  )
}

function BackLink({ to, label }) {
  return (
    <Link to={to} className="inline-flex min-h-[40px] items-center gap-1 text-[13.5px] font-semibold text-soft">
      <Icon name="chevron" className="h-4 w-4 rotate-180" />
      <span className="max-w-[220px] truncate">{label}</span>
    </Link>
  )
}
