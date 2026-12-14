import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { api } from '../lib/api'
import { progress } from '../lib/store'
import { Bar, Empty, Monogram, Skeleton } from '../components/ui'
import { Icon } from '../components/icons'

export default function Subject() {
  const { subject = '' } = useParams()
  const [state, setState] = useState({ loading: true, lessons: [] })

  useEffect(() => {
    let alive = true
    setState({ loading: true, lessons: [] })
    api.lessons(subject)
      .then((d) => { if (alive) setState({ loading: false, lessons: d.lessons || [] }) })
      .catch(() => { if (alive) setState({ loading: false, lessons: [], error: true }) })
    return () => { alive = false }
  }, [subject])

  const lessons = state.lessons.filter((l) => l.lesson !== 'كل الأسئلة')
  const total = lessons.reduce((n, l) => n + l.count, 0)

  return (
    <div>
      <Link to="/subjects" className="inline-flex min-h-[40px] items-center gap-1 text-[13.5px] font-semibold text-soft">
        <Icon name="chevron" className="h-4 w-4 rotate-180" />
        المواد
      </Link>

      <div className="mt-1 flex items-center gap-3">
        <Monogram name={subject} size="lg" />
        <div className="min-w-0">
          <h1 className="truncate text-[24px]">{subject}</h1>
          <p className="num text-[13px] text-soft">{lessons.length} درس · {total} سؤال</p>
        </div>
      </div>

      <div className="mt-5 space-y-2.5">
        {state.loading && <Skeleton rows={4} />}
        {state.error && <Empty title="مش قادر أجيب الدروس" note="جرّب تحديث الصفحة." />}
        {!state.loading && !state.error && lessons.length === 0 && <Empty title="مفيش دروس للمادة دي" />}
        {lessons.map((l, i) => {
          const p = progress.of(subject, l.lesson)
          return (
            <motion.div
              key={l.lesson}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.03, 0.24), duration: 0.28 }}
            >
              <Link
                to={'/practice?subject=' + encodeURIComponent(subject) + '&lesson=' + encodeURIComponent(l.lesson)}
                className="block rounded-xl2 border border-line bg-card p-4 shadow-soft active:scale-[.99] transition-transform"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="min-w-0 flex-1 truncate text-[15.5px] font-bold">{l.lesson}</span>
                  <span className="num shrink-0 text-[12.5px] text-soft">{l.count} سؤال</span>
                </div>
                <Bar value={p.done.length} max={l.count} className="mt-2.5" />
                <div className="num mt-1.5 flex items-center justify-between text-[11.5px] text-soft">
                  <span>{p.done.length} محلول</span>
                  {p.ok.length > 0 && <span className="text-ok">{p.ok.length} صح</span>}
                </div>
              </Link>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
