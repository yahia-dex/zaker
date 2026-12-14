import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useSubjects } from '../lib/store'
import { Monogram, Skeleton } from '../components/ui'
import { Icon } from '../components/icons'

export default function Quick() {
  const { list, loading } = useSubjects()
  const [q, setQ] = useState('')
  const nav = useNavigate()
  const shown = q.trim() ? list.filter((s) => s.subject.includes(q.trim())) : list

  return (
    <div>
      <h1 className="text-[26px]">امتحان سريع</h1>
      <p className="mt-1 text-[13.5px] text-soft">اختار مادة، وهنجهزلك 10 أسئلة عشوائية من بنكها.</p>

      <label className="mt-4 flex h-12 items-center gap-2 rounded-2xl border border-line bg-card px-3 shadow-soft">
        <Icon name="search" className="h-5 w-5 text-soft" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="دوّر على مادة"
          aria-label="بحث في المواد"
          className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-soft"
        />
      </label>

      <div className="mt-4 space-y-2.5">
        {loading && <Skeleton rows={4} />}
        {shown.map((s, i) => (
          <motion.button
            key={s.subject}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(i * 0.03, 0.24), duration: 0.26 }}
            onClick={() => nav('/practice?subject=' + encodeURIComponent(s.subject) + '&lesson=' + encodeURIComponent('كل الأسئلة') + '&n=10&shuffle=1')}
            className="flex w-full items-center gap-3 rounded-xl2 border border-line bg-card p-3 text-right shadow-soft active:scale-[.99]"
          >
            <Monogram name={s.subject} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15.5px] font-bold">{s.subject}</span>
              <span className="num block text-[12.5px] text-soft">{s.n} سؤال</span>
            </span>
            <Icon name="chevron" className="h-5 w-5 shrink-0 text-soft" />
          </motion.button>
        ))}
      </div>
    </div>
  )
}
