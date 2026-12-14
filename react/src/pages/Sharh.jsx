import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import LiveHeader from '../components/LiveHeader'
import { SHARH, SHG } from '../data/sharh'

const SWK = 'zk.sharh.v1'
const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M17 7H9M17 7v8"/></svg>'
const PLAY = '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>'
const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>'
const BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>'
const EXPAND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4H4v5M15 4h5v5M15 20h5v-5M9 20H4v-5"/></svg>'
const SHNOTE = 'ملحوظة: المنهج ممكن يختلف لدفعة 2027. شوف الشرح ده كمراجعة، وطابقه مع المنهج المعلن من الوزارة.'

function swAll() {
  try { return JSON.parse(localStorage.getItem(SWK) || '{}') } catch { return {} }
}
function swGet(i) { return swAll()[i] || {} }
function swMark(i, id, title) {
  const a = swAll()
  const o = a[i] = a[i] || { ids: {}, n: 0 }
  if (id && !o.ids[id]) { o.ids[id] = 1; o.n = (o.n || 0) + 1 }
  if (title) o.last = title
  try { localStorage.setItem(SWK, JSON.stringify(a)) } catch { /* full */ }
}

function List() {
  const nav = useNavigate()
  const watched = swAll()
  let totV = 0
  let totS = 0
  SHARH.forEach((g, i) => {
    totV += g.n || 0
    totS += (watched[i] || {}).n || 0
  })
  return (
    <div className="scr">
      <LiveHeader title="شرح" back="/" />
      <div className="lead">اختار المادة، وبعدين الدرس، والفيديو بيشتغل جوه ذاكر.</div>
      <div className="shsum">شفت <b className="num">{totS}</b> من <b className="num">{totV}</b> فيديو</div>
      <div className="note shnote">{SHNOTE}</div>
      {SHG.map((gn, gi) => {
        const inG = SHARH.map((g, i) => ({ g, i })).filter((o) => o.g.g === gi)
        if (!inG.length) return null
        let gv = 0
        inG.forEach((o) => { gv += o.g.n || 0 })
        return (
          <div key={gn}>
            <div className="shgh">
              <h3>{gn}</h3>
              <span className="num">{inG.length} مادة · {gv} فيديو</span>
            </div>
            <div className="shg">
              {inG.map((o) => {
                const w = watched[o.i] || {}
                const pc = o.g.n ? Math.min(100, Math.round(((w.n || 0) / o.g.n) * 100)) : 0
                return (
                  <a key={o.i} className="shs" href={'#/sharh/' + o.i} style={{ '--sc': o.g.c }} onClick={(e) => { e.preventDefault(); nav('/sharh/' + o.i) }}>
                    <span className="shi"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M8 5v14l11-7z" fill="currentColor" /></svg></span>
                    <span className="shsb">
                      <b>{o.g.s}</b>
                      <small className="num">{o.g.n} فيديو{w.n ? ' · شفت ' + w.n : ''}</small>
                      {w.last ? <i className="shsl">كمّل: {w.last}</i> : null}
                      {pc ? <span className="shpb"><i style={{ width: pc + '%' }} /></span> : null}
                    </span>
                    <span className="shsa" dangerouslySetInnerHTML={{ __html: BACK }} />
                  </a>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default function Sharh() {
  const { si, vid } = useParams()
  const nav = useNavigate()
  const index = si == null ? null : Number(si)
  const g = index != null && SHARH[index] ? SHARH[index] : null
  const [shd, setShd] = useState(null)

  useEffect(() => {
    if (!g) return
    let alive = true
    fetch('/sharh/s' + index + '.json?v=1', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('load'))))
      .then((d) => { if (alive) setShd(d) })
      .catch(() => { if (alive) setShd({}) })
    return () => { alive = false }
  }, [index, g])

  if (!g) return <List />

  const all = []
  if (shd) {
    g.l.forEach((p) => {
      (shd[p.k || p.id] || []).forEach((v) => all.push({ id: v[0], t: v[1], p }))
    })
  }
  let cur = -1
  if (vid) all.forEach((v, k) => { if (v.id === vid) cur = k })

  if (vid && cur >= 0) {
    const v = all[cur]
    swMark(index, v.id, v.t.length > 34 ? v.t.slice(0, 34) + '…' : v.t)
  }

  const seen = all.filter((x) => swGet(index).ids && swGet(index).ids[x.id]).length

  const player = vid && cur >= 0 ? (
    <div className="shpl" style={{ '--sc': g.c }}>
      <div className="shfr">
        <iframe src={'https://www.youtube-nocookie.com/embed/' + all[cur].id + '?rel=0&playsinline=1'} title={all[cur].t} allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
      </div>
      <div className="shvm">
        <div className="shvr">
          <span className="shvi num"><b>{cur + 1}</b> من {all.length}</span>
          <button className="shfe" onClick={() => {
            const el = document.querySelector('.shfr iframe')
            if (el && el.requestFullscreen) el.requestFullscreen()
          }}><span dangerouslySetInnerHTML={{ __html: EXPAND }} />ملء الشاشة</button>
        </div>
        <h2 className="shti">{all[cur].t}</h2>
        <div className="shby">{all[cur].p.by}</div>
        <a className="shyt" href={'https://www.youtube.com/watch?v=' + all[cur].id} target="_blank" rel="noopener">افتح على يوتيوب<span dangerouslySetInnerHTML={{ __html: ARROW }} /></a>
      </div>
      <div className="shbt">
        {cur > 0 ? (
          <a className="shnv pv" href={'#/sharh/' + index + '/' + all[cur - 1].id} onClick={(e) => { e.preventDefault(); nav('/sharh/' + index + '/' + all[cur - 1].id) }}>
            <span dangerouslySetInnerHTML={{ __html: BACK }} /><span>السابق</span>
          </a>
        ) : <span className="shnv pv dis" aria-hidden="true"><span dangerouslySetInnerHTML={{ __html: BACK }} /><span>السابق</span></span>}
        {cur < all.length - 1 ? (
          <a className="shnv nx" href={'#/sharh/' + index + '/' + all[cur + 1].id} onClick={(e) => { e.preventDefault(); nav('/sharh/' + index + '/' + all[cur + 1].id) }}>
            <span className="shnl"><b>التالي</b><small>{all[cur + 1].t}</small></span><span dangerouslySetInnerHTML={{ __html: BACK }} />
          </a>
        ) : <span className="shnv nx dis" aria-hidden="true"><span className="shnl"><b>التالي</b><small>آخر درس في المادة</small></span><span dangerouslySetInnerHTML={{ __html: BACK }} /></span>}
      </div>
    </div>
  ) : null

  const rows = []
  let last = null
  let n = 0
  all.forEach((v, k) => {
    if (v.p !== last) {
      rows.push(
        <div className="shlg" key={'h' + k}>
          <h3>{v.p.t}</h3>
          <a className="shyq" href={'https://www.youtube.com/playlist?list=' + v.p.id} target="_blank" rel="noopener">القائمة<span dangerouslySetInnerHTML={{ __html: ARROW }} /></a>
        </div>
      )
      if (v.p.old) rows.push(<div className="shold" key={'o' + k}>شرح قديم، راجعه مع المنهج</div>)
      if (v.p.note) rows.push(<div className="shold" key={'n' + k}>{v.p.note}</div>)
      last = v.p
      n = 0
    }
    n++
    const wt = !!(swGet(index).ids && swGet(index).ids[v.id])
    rows.push(
      <a
        key={v.id}
        className={'shl' + (k === cur ? ' on' : '') + (wt ? ' wt' : '')}
        style={{ '--sc': g.c }}
        href={'#/sharh/' + index + '/' + v.id}
        onClick={(e) => { e.preventDefault(); nav('/sharh/' + index + '/' + v.id) }}
      >
        <span className="shk num" dangerouslySetInnerHTML={{ __html: k === cur ? PLAY : wt ? CHECK : String(n) }} />
        <span className="sht">{v.t}</span>
      </a>
    )
  })

  const prog = shd ? (
    <div className="shpg">
      <div className="shpgt"><b>دروس {g.s}</b><span className="num">{seen} من {all.length}</span></div>
      <div className="shpb"><i style={{ width: (all.length ? Math.round((seen / all.length) * 100) : 0) + '%' }} /></div>
    </div>
  ) : null

  const list = (
    <>
      {prog}
      {rows}
    </>
  )

  return (
    <div className="scr">
      <LiveHeader title={g.s} back={'/sharh'} />
      {!shd && (
        <>
          <div className="sk" style={{ height: 70 }} />
          <div className="sk" style={{ height: 70 }} />
          <div className="sk" style={{ height: 70 }} />
        </>
      )}
      {shd && cur < 0 && <div className="lead"><span className="num">{all.length}</span> فيديو. دوس على الدرس يشتغل جوه التطبيق.</div>}
      {shd && cur < 0 && <div className="note shnote">{SHNOTE}</div>}
      {shd && (cur >= 0 ? (
        <div className="shvw">
          <div className="shvc">{player}</div>
          <div className="shvp">{list}</div>
        </div>
      ) : list)}
    </div>
  )
}
