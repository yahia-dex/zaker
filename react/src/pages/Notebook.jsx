import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { progress } from '../lib/store'
import subjectPalette from '../data/palette'
import LiveHeader from '../components/LiveHeader'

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

export default function Notebook() {
  const [state, setState] = useState({ loading: true, rows: [] })
  const nav = useNavigate()

  useEffect(() => {
    const wrong = progress.allWrong()
    if (!wrong.length) { setState({ loading: false, rows: [] }); return }
    const ids = [...new Set(wrong.map((r) => r.id))].slice(0, 40)
    Promise.all(ids.map((id) => api.q(id).then((d) => d.question).catch(() => null)))
      .then((list) => {
        const meta = new Map(wrong.map((r) => [r.id, r]))
        const rows = list
          .filter(Boolean)
          .map((q) => ({ q, meta: meta.get(q.id) || {} }))
        setState({ loading: false, rows })
      })
      .catch(() => setState({ loading: false, rows: [] }))
  }, [])

  const rows = state.rows

  function redo() {
    const pick = rows.slice(0, 12).map((r) => r.q.id)
    nav('/practice?ids=' + pick.join(','))
  }

  return (
    <div className="scr">
      <LiveHeader title="دفتر الغلطات" back="/tools" />
      <div className="lead">
        {rows.length ? rows.length + ' سؤال غلطت فيهم. الورقة بتتشال لما تحلها صح.' : 'كل سؤال غلطت فيه، في ورقة واحدة. الورقة بتتشال لوحدها لما تحله صح.'}
      </div>

      {!state.loading && rows.length === 0 && <div className="empty">الدفتر فاضي. لسه ما غلطتش في حاجة.</div>}

      {rows.length > 0 && (
        <>
          <button className="btn gold block" onClick={redo} style={{ margin: '4px 18px 6px', width: 'calc(100% - 36px)' }}>
            حلّهم تاني ({Math.min(12, rows.length)})
          </button>
          <div className="pad">
            {rows.map(({ q, meta }) => {
              const key = answerKey(q)
              const color = (subjectPalette[meta.subject] && subjectPalette[meta.subject].c) || '#b0840f'
              let text = String(q.body || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
              if (text.length > 120) text = text.slice(0, 120) + '…'
              return (
                <div className="nbk" key={q.id}>
                  <div className="nbh">
                    <span className="nbs" style={{ background: color }}>{meta.subject}</span>
                    <span className="nbw num">{q.year || ''}</span>
                  </div>
                  <div className="nbt">{text}</div>
                  <div className="nba">
                    <b>الصح ({key ? LETTER[key] : ''})</b>
                    {String(key ? q[key] : q.answer || '').slice(0, 80)}
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
