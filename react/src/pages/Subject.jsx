import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { progress } from '../lib/store'
import { subjectIcons } from '../data/subjects'
import subjectPalette from '../data/palette'

let curriculumCache = null
let lessonMapCache = null

async function getJson(url) {
  const r = await fetch(url)
  if (!r.ok) throw new Error('http_' + r.status)
  return r.json()
}

export default function Subject() {
  const { subject = '' } = useParams()
  const nav = useNavigate()
  const [chapters, setChapters] = useState([])
  const [counts, setCounts] = useState({})
  const [bankTotal, setBankTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  const color = (subjectPalette[subject] && subjectPalette[subject].c) || '#b0840f'
  const icon = subjectIcons[subject]

  useEffect(() => {
    let alive = true
    setLoading(true)
    setFailed(false)
    async function load() {
      if (!curriculumCache) curriculumCache = await getJson('/curriculum.json')
      if (!lessonMapCache) lessonMapCache = await getJson('/lessonmap2.json')
      const chs = curriculumCache[subject] || []
      const map = lessonMapCache
      const lessons = await api.lessons(subject)
      const per = {}
      const seen = new Set()
      let totalQs = 0
      for (const l of lessons.lessons || []) {
        const qs = await api.questions(subject, l.lesson)
        for (const q of qs.questions || []) {
          if (seen.has(q.id)) continue
          seen.add(q.id)
          totalQs++
          const hit = map[q.id]
          const key = hit ? hit.l || 'g' + hit.c : 'g*'
          per[key] = (per[key] || 0) + 1
        }
      }
      if (!alive) return
      setChapters(chs)
      setCounts(per)
      setBankTotal(totalQs)
      setLoading(false)
    }
    load().catch(() => { if (alive) { setFailed(true); setLoading(false) } })
    return () => { alive = false }
  }, [subject])

  const all = useMemo(() => chapters.flatMap((c) => c.lessons || []), [chapters])
  const total = bankTotal || all.reduce((n, l) => n + (counts[l.id] || 0), 0)
  const stats = useMemo(() => {
    let ok = 0
    let done = 0
    for (const l of all) {
      const p = progress.of(subject, l.t)
      done += p.done.length
      ok += p.ok.length
    }
    return { ok, done }
  }, [all, subject])

  function open(l) {
    nav('/practice?subject=' + encodeURIComponent(subject) + '&lesson=' + encodeURIComponent(l.t))
  }

  return (
    <div className="scr">
      <div className="sh" style={{ background: color }}>
        <span className="gl" dangerouslySetInnerHTML={icon ? { __html: icon } : undefined} />
        <button className="bk" aria-label="رجوع" onClick={() => nav('/subjects')}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5l7 7-7 7" /></svg>
        </button>
        <h1>{subject}</h1>
        {loading ? <p>بنجهّز الدروس…</p> : <p>{total} سؤال في {all.length} درس · حليت صح {stats.ok}</p>}
        {!loading && (
          <>
            <div className="mix">
              <i style={{ width: '0%', background: '#fff' }} />
              <i style={{ width: '0%', background: '#3f8f87' }} />
              <i style={{ width: '0%', background: '#9fc3b6' }} />
              <i style={{ width: '0%', background: '#e3d5ad' }} />
            </div>
            <div className="legend">
              <span><s style={{ background: '#fff' }} />مُتقن 0</span>
              <span><s style={{ background: '#3f8f87' }} />متمكّن 0</span>
              <span><s style={{ background: '#9fc3b6' }} />فاهم 0</span>
              <span><s style={{ background: '#e3d5ad' }} />بدأت 0</span>
            </div>
          </>
        )}
      </div>

      <div id="path">
        {loading && <><div className="sk" style={{ marginTop: 20 }} /><div className="sk" /><div className="sk" /></>}
        {failed && <div className="trail"><div className="chap"><span className="n">!</span><b>مش قادر أجيب الدروس</b></div></div>}
        {chapters.map((ch, ci) => {
          const lessons = ch.lessons || []
          const step = 92
          const d = lessons
            .map((_, i) => {
              const x1 = i % 2 === 0 ? 318 : 292
              const x2 = i % 2 === 0 ? 292 : 318
              const y1 = i * step + 48
              return 'C' + x1 + ' ' + (y1 + 44) + ' ' + x2 + ' ' + (y1 + 44) + ' ' + x2 + ' ' + (y1 + 92)
            })
            .join(' ')
          return (
            <div key={ch.t + ci}>
              <div className="chap"><span className="n">الباب {ci + 1}</span><b>{ch.t}</b></div>
              <div className="trail">
                {lessons.length > 1 && (
                  <svg className="riv" viewBox="0 0 390 1000" preserveAspectRatio="none">
                    <path d={'M318 48 ' + d} fill="none" stroke="#cfc4ac" strokeWidth="5" strokeDasharray="2 11" strokeLinecap="round" />
                  </svg>
                )}
                {lessons.map((l, i) => {
                  const p = progress.of(subject, l.t)
                  const n = counts[l.id] || 0
                  const lv = p.done.length === 0 ? 0 : p.ok.length >= p.done.length ? 4 : p.ok.length > 0 ? 3 : 2
                  return (
                    <button
                      key={l.id}
                      className={'nd' + (i === 0 && ci === 0 ? ' next' : '') + (p.done.length > 0 ? ' done' : '')}
                      style={{ '--sc': color, '--p': n ? Math.round((p.done.length / n) * 100) : 0 }}
                      onClick={() => open(l)}
                    >
                      <span className="c" style={{ '--off': (i % 3) * 26 }}>
                        <span className="rg" />
                        <span className="in num">{i + 1}</span>
                      </span>
                      <span className="tx">
                        <b>{l.t}</b>
                        {n > 0 && <small className="num">{n} سؤال</small>}
                        <span className="lvl">
                          <i className={lv > 0 ? 'f' : ''} /><i className={lv > 1 ? 'f' : ''} /><i className={lv > 2 ? 'f' : ''} /><i className={lv > 3 ? 'f' : ''} />
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
