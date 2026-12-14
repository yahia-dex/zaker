import { useEffect, useMemo, useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { progress } from '../lib/store'
import MathText from '../components/MathText'
import subjectPalette from '../data/palette'

const LETTER = { a: 'أ', b: 'ب', c: 'ج', d: 'د' }
const PEN = (
  <svg className="pen" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M4 16c3 2 5 5 7 8 3-8 8-15 15-20" /></svg>
)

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
  const nav = useNavigate()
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
  const color = (subjectPalette[subject] && subjectPalette[subject].c) || '#b0840f'

  function verify() {
    if (revealed || !q) return
    setRevealed(true)
    const correct = isMcq ? picked === key : false
    progress.mark(subject, lesson, q.id, correct)
    setScore((s) => ({ ok: s.ok + (correct ? 1 : 0), n: s.n + 1 }))
  }

  function skip() {
    if (revealed) return
    setPicked(null)
    setRevealed(true)
    progress.mark(subject, lesson, q.id, false)
    setScore((s) => ({ ok: s.ok, n: s.n + 1 }))
  }

  function next() {
    if (i + 1 >= qs.length) { setDone(true); return }
    setI(i + 1)
    setPicked(null)
    setRevealed(false)
    window.scrollTo({ top: 0 })
  }

  const backTo = subject ? '/s/' + encodeURIComponent(subject) : '/subjects'

  if (state.loading) {
    return <div className="scr"><div className="play" style={{ '--sc': color }}><div className="pt"><span className="ct num">…</span></div></div></div>
  }
  if (state.error || !qs.length) {
    return (
      <div className="scr">
        <div className="play" style={{ '--sc': color }}>
          <div className="pt">
            <button className="x" aria-label="إغلاق" onClick={() => nav(backTo)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
            <span className="ct num">0/0</span>
          </div>
          <div className="sheetq"><div className="qh"><span>{lesson}</span></div><div className="qb"><p>مفيش أسئلة في الدرس ده.</p></div></div>
        </div>
      </div>
    )
  }

  if (done) {
    const pct = score.n ? Math.round((score.ok / score.n) * 100) : 0
    return (
      <div className="scr">
        <div className="play" style={{ '--sc': color }}>
          <div className="pt">
            <button className="x" aria-label="إغلاق" onClick={() => nav(backTo)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
            <span className="ct num">{qs.length}/{qs.length}</span>
          </div>
          <div className="sheetq">
            <div className="qh"><span>{lesson}</span></div>
            <div className="qb">
              <p>خلصت الجولة.</p>
              <p className="num">{score.ok} صح من {score.n} · دقة {pct}%</p>
            </div>
          </div>
          <div className="foot">
            <button className="btn gold block" onClick={() => nav(backTo)}>رجوع للدروس</button>
          </div>
        </div>
      </div>
    )
  }

  const ok = revealed && picked === key
  const stamp = q.year ? 'ثانوية عامة ' + q.year : q.session || ''
  const paras = String(q.body || '').split(/\n+/).filter(Boolean)

  return (
    <div className="scr">
      <div className="play" style={{ '--sc': color }}>
        <div className="pt">
          <button className="x" aria-label="إغلاق" onClick={() => nav(backTo)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
          <div className="segs">
            {qs.map((_, k) => <i key={k} className={k === i ? 'cur' : ''} />)}
          </div>
          <span className="ct num">{i + 1}/{qs.length}</span>
        </div>

        <div className="sheetq" style={revealed ? { paddingBottom: 6, marginBottom: 0 } : undefined}>
          <div className="qh">
            {stamp ? <span className="stamp">{stamp}</span> : null}
            <span>{lesson}</span>
          </div>
          <div className="qb">
            {paras.map((p, k) => <p key={k}><MathText text={p} /></p>)}
            {figs.map((src, n) => (
              <img key={n} src={src} alt={'شكل السؤال ' + (n + 1)} loading="lazy" style={{ width: '100%', borderRadius: 14, marginTop: 10 }} />
            ))}
          </div>

          {isMcq ? (
            <div className="opts" role="radiogroup" aria-label="الاختيارات">
              {['a', 'b', 'c', 'd'].map((k) => {
                if (!q[k]) return null
                const isKey = key === k
                const isPick = picked === k
                let cls = 'op'
                if (!revealed && isPick) cls += ' sel'
                if (revealed && isKey) cls += ' sel good'
                if (revealed && isPick && !isKey) cls += ' sel bad'
                if (revealed && !isKey && !isPick) cls += ' dim'
                return (
                  <button key={k} className={cls} role="radio" aria-checked={isPick} aria-label={'الإجابة ' + LETTER[k]} disabled={revealed} onClick={() => setPicked(k)}>
                    <span className="bub">{LETTER[k]}</span>
                    <span className="tx"><MathText text={q[k]} /></span>
                    {revealed && isKey ? PEN : null}
                  </button>
                )
              })}
            </div>
          ) : null}
        </div>

        {!revealed && (
          <>
            <div className="grow" />
            <div className="foot">
              {isMcq ? (
                <button className="btn gold block" disabled={!picked} aria-label="تحقق من الإجابة" onClick={verify}>تحقق</button>
              ) : (
                <button className="btn gold block" onClick={skip}>شوف الإجابة</button>
              )}
              <div className="skrow">
                <button className="skip" onClick={skip}>معرفش، عدّي</button>
              </div>
            </div>
          </>
        )}

        {revealed && (
          <div className={'fb ' + (ok ? 'ok' : 'bad')}>
            <div className="fbh">
              <h3><span className="fbi">{ok ? PEN : null}</span>{ok ? 'تمام كده' : 'مش كده'}</h3>
            </div>
            <div className="fbr">
              {isMcq && picked ? (
                <div><small>إجابتك</small><b><i className="lbadge sm">{LETTER[picked]}</i><MathText text={q[picked]} /></b></div>
              ) : null}
              {isMcq && key ? (
                <div><small>الصحيحة</small><b><i className="lbadge sm okb">{LETTER[key]}</i><MathText text={q[key]} /></b></div>
              ) : null}
              {!isMcq && q.answer ? (
                <div><small>الإجابة النموذجية</small><b><MathText text={q.answer} /></b></div>
              ) : null}
            </div>
            {q.explanation ? <p><MathText text={q.explanation} /></p> : null}
            <button className="btn block" onClick={next}>{i + 1 >= qs.length ? 'خلصت' : 'كمّل'}</button>
            {q.source_page ? <div className="fbt"><span className="num">صفحة {q.source_page} في ورقة الامتحان</span></div> : null}
          </div>
        )}
      </div>
    </div>
  )
}
