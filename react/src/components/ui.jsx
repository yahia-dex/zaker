import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Icon } from './icons'

const palettes = [
  { bg: 'rgba(14,74,90,.10)', fg: 'var(--nile)' },
  { bg: 'rgba(200,150,42,.14)', fg: 'var(--gold)' },
  { bg: 'rgba(43,122,88,.12)', fg: 'var(--ok)' },
  { bg: 'rgba(210,69,47,.12)', fg: 'var(--pen)' },
  { bg: 'rgba(97,72,140,.12)', fg: '#61488c' },
  { bg: 'rgba(47,109,143,.12)', fg: '#2f6d8f' }
]

export function tint(name = '') {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0
  return palettes[h % palettes.length]
}

const ICONS = [
  [/فيزياء|كيمياء|أحياء|احياء|علوم|جيولوجيا|علم النفس/, 'atom'],
  [/رياض|إحصاء|احصاء|اقتصاد|محاسب/, 'sigma'],
  [/إنجليزي|انجليزي|فرنساوي|فرنسي|ألماني|الماني|إيطالي|ايطالي|إسباني|اسباني|عربي|لغة/, 'globe'],
  [/دين|تربية|قرآن|قران/, 'book'],
  [/تاريخ|جغرافيا|فلسفة|فلسفه|اجتماع/, 'scroll'],
  [/وطني/, 'compass']
]

export function iconFor(name = '') {
  for (const [re, icon] of ICONS) if (re.test(name)) return icon
  return 'bulb'
}

export function Monogram({ name, size = 'md' }) {
  const t = tint(name)
  const cls = size === 'lg' ? 'h-14 w-14' : 'h-11 w-11'
  const ic = size === 'lg' ? 'h-7 w-7' : 'h-[22px] w-[22px]'
  return (
    <span
      className={'grid shrink-0 place-items-center rounded-2xl ' + cls}
      style={{ background: t.bg, color: t.fg }}
      aria-hidden="true"
    >
      <Icon name={iconFor(name)} className={ic} />
    </span>
  )
}

export function Bar({ value, max, tone = 'nile', className = '' }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0
  const color = tone === 'gold' ? 'var(--gold)' : tone === 'ok' ? 'var(--ok)' : 'var(--nile)'
  return (
    <span className={'block h-1.5 overflow-hidden rounded-full bg-line/70 ' + className}>
      <motion.span
        className="block h-full rounded-full"
        style={{ background: color }}
        initial={{ width: 0 }}
        animate={{ width: pct + '%' }}
        transition={{ duration: 0.5, ease: [0.22, 0.9, 0.24, 1] }}
      />
    </span>
  )
}

export function SectionHead({ title, action }) {
  return (
    <div className="mb-3 mt-7 flex items-baseline justify-between gap-3">
      <h3 className="text-[19px]">{title}</h3>
      {action}
    </div>
  )
}

export function SubjectCard({ subject, count, index = 0, to }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: Math.min(index * 0.03, 0.24), ease: [0.22, 0.9, 0.24, 1] }}
    >
      <Link
        to={to}
        className="flex min-h-[84px] items-center gap-3 rounded-xl2 border border-line bg-card p-3 shadow-soft active:scale-[.985] transition-transform"
      >
        <Monogram name={subject} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[16px] font-bold">{subject}</span>
          <span className="num block text-[12.5px] text-soft">{count} سؤال</span>
        </span>
        <Icon name="chevron" className="h-5 w-5 shrink-0 text-soft" />
      </Link>
    </motion.div>
  )
}

export function Empty({ title, note, action }) {
  return (
    <div className="rounded-xl2 border border-dashed border-line bg-card/60 p-7 text-center">
      <p className="text-[16px] font-bold">{title}</p>
      {note && <p className="mt-1 text-[13.5px] text-soft">{note}</p>}
      {action}
    </div>
  )
}

export function Skeleton({ rows = 3 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-[84px] animate-pulse rounded-xl2 border border-line bg-card/70" />
      ))}
    </div>
  )
}
