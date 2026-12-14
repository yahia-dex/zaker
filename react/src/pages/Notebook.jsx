import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { api } from '../lib/api'
import { progress } from '../lib/store'
import { Empty, Skeleton } from '../components/ui'
import { Icon } from '../components/icons'

export default function Notebook() {
  const [state, setState] = useState({ loading: true, groups: [] })

  useEffect(() => {
    const rows = progress.allWrong()
    if (!rows.length) { setState({ loading: false, groups: [] }); return }
    const ids = [...new Set(rows.map((r) => r.id))].slice(0, 40)
    Promise.all(ids.map((id) => api.q(id).then((d) => d.question).catch(() => null)))
      .then((list) => {
        const byId = new Map()
        for (const q of list) if (q) byId.set(q.id, q)
        const groups = new Map()
        for (const r of rows) {
          const q = byId.get(r.id)
          if (!q) continue
          const key = r.subject + '|' + r.lesson
          if (!groups.has(key)) groups.set(key, { subject: r.subject, lesson: r.lesson, items: [] })
          groups.get(key).items.push(q)
        }
        setState({ loading: false, groups: [...groups.values()] })
      })
      .catch(() => setState({ loading: false, groups: [] }))
  }, [])

  if (state.loading) return <div className="mt-4"><Skeleton rows={3} /></div>

  const total = state.groups.reduce((n, g) => n + g.items.length, 0)

  return (
    <div>
      <h1 className="text-[26px]">دفتر الأخطاء</h1>
      <p className="num mt-1 text-[13.5px] text-soft">{total} سؤال غلط فيهم، مرتبين بالمادة والدرس.</p>

      {total === 0 && (
        <div className="mt-4">
          <Empty title="مفيش أخطاء متسجلة" note="أي سؤال تغلط فيه هنا يتحفظ لوحده ويرجعلك تاني." action={
            <Link to="/subjects" className="mt-4 inline-flex min-h-[46px] items-center rounded-2xl bg-nile px-5 font-bold text-white">ابدأ تحل</Link>
          } />
        </div>
      )}

      <div className="mt-4 space-y-4">
        {state.groups.map((g, i) => (
          <motion.section
            key={g.subject + g.lesson}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(i * 0.04, 0.24), duration: 0.28 }}
            className="rounded-xl2 border border-line bg-card p-3 shadow-soft"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-[15px] font-bold">{g.lesson}</p>
                <p className="truncate text-[12px] text-soft">{g.subject}</p>
              </div>
              <Link
                to={'/practice?subject=' + encodeURIComponent(g.subject) + '&lesson=' + encodeURIComponent(g.lesson) + '&ids=' + g.items.map((q) => q.id).join(',')}
                className="shrink-0 rounded-xl bg-ink px-3 py-2 text-[12.5px] font-bold text-paper"
              >
                راجع {g.items.length}
              </Link>
            </div>
            <ul className="mt-2 space-y-1.5">
              {g.items.slice(0, 3).map((q) => (
                <li key={q.id} className="flex items-start gap-2 rounded-xl bg-paper p-2">
                  <Icon name="x" className="mt-0.5 h-4 w-4 shrink-0 text-pen" />
                  <span className="line-clamp-2 text-[13px] leading-relaxed">{q.body}</span>
                </li>
              ))}
              {g.items.length > 3 && <li className="num pl-1 text-[12px] text-soft">+{g.items.length - 3} كمان</li>}
            </ul>
          </motion.section>
        ))}
      </div>
    </div>
  )
}
