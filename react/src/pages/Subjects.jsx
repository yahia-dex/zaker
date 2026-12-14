import { useNavigate } from 'react-router-dom'
import { useSubjects, progress } from '../lib/store'
import LiveHeader from '../components/LiveHeader'
import { subjectGroups, subjectIcons } from '../data/subjects'

export default function Subjects() {
  const { list } = useSubjects()
  const nav = useNavigate()
  const byName = new Map(list.map((s) => [s.subject, s]))

  function row(s) {
    const found = byName.get(s)
    const done = Object.entries(progress.all())
      .filter(([k]) => k.startsWith(s + '|'))
      .reduce((n, [, v]) => n + (v.done || []).length, 0)
    const icon = subjectIcons[s]
    return (
      <button key={s} className="brow" onClick={() => nav('/s/' + encodeURIComponent(s))}>
        <span className="n ic" dangerouslySetInnerHTML={icon ? { __html: icon } : undefined} />
        <span className="b">
          <b>{s}</b>
          <small className="num">
            <span className="cnt num">{found ? found.n : 0} سؤال</span>
            {done > 0 && <span className="dn num"> · حليت {done}</span>}
          </small>
        </span>
        <span className="hg">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5l7 7-7 7" /></svg>
        </span>
      </button>
    )
  }

  return (
    <div className="scr">
      <LiveHeader />
      <div className="hello">
        <h1>المواد</h1>
        <small>اختار المادة وبعدها الدرس</small>
      </div>
      {subjectGroups.map((g) => (
        <div key={g.t}>
          <div className="btrackhead"><h2>{g.t}</h2></div>
          <div className="brows">{g.list.map(row)}</div>
        </div>
      ))}
    </div>
  )
}
