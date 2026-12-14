import { useMemo, useState } from 'react'
import { useSubjects } from '../lib/store'
import { SubjectCard, Skeleton, Empty } from '../components/ui'
import { Icon } from '../components/icons'

export default function Subjects() {
  const { list, loading, error } = useSubjects()
  const [q, setQ] = useState('')
  const shown = useMemo(() => {
    const t = q.trim()
    return t ? list.filter((s) => s.subject.includes(t)) : list
  }, [q, list])
  const total = list.reduce((n, s) => n + s.n, 0)

  return (
    <div>
      <h1 className="text-[26px]">المواد</h1>
      <p className="num mt-1 text-[13.5px] text-soft">{list.length} مادة · {total} سؤال</p>

      <label className="mt-4 flex h-12 items-center gap-2 rounded-2xl border border-line bg-card px-3 shadow-soft">
        <Icon name="search" className="h-5 w-5 text-soft" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="دوّر على مادة"
          className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-soft"
          aria-label="بحث في المواد"
        />
        {q && (
          <button onClick={() => setQ('')} aria-label="مسح" className="grid h-8 w-8 place-items-center text-soft">
            <Icon name="x" className="h-4 w-4" />
          </button>
        )}
      </label>

      <div className="mt-4">
        {loading && <Skeleton rows={5} />}
        {error && <Empty title="مش قادر أجيب المواد" note="جرّب تعمل تحديث للصفحة." />}
        {!loading && !error && shown.length === 0 && <Empty title="مفيش مادة بالاسم ده" note="جرّب كلمة تانية." />}
        <div className="grid grid-cols-1 gap-2.5">
          {shown.map((s, i) => (
            <SubjectCard key={s.subject} subject={s.subject} count={s.n} index={i} to={'/s/' + encodeURIComponent(s.subject)} />
          ))}
        </div>
      </div>
    </div>
  )
}
