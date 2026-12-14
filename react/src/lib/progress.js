import { progress } from './store'

export const GOALS = [5, 10, 20, 30]

export function getGoal() {
  const g = Number(localStorage.getItem('zk-goal'))
  return GOALS.includes(g) ? g : 10
}

export function setGoal(g) {
  localStorage.setItem('zk-goal', String(g))
  window.dispatchEvent(new Event('zk-progress'))
}

export function dayKey(d = new Date()) {
  const x = new Date(d)
  return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0')
}

// Questions answered per day, from the local progress store (and any saved day log).
export function counts() {
  const out = {}
  for (const v of Object.values(progress.all())) {
    if (!v.at) continue
    const k = dayKey(v.at)
    out[k] = (out[k] || 0) + (v.done || []).length
  }
  let saved = {}
  try { saved = JSON.parse(localStorage.getItem('zk-days') || '{}') } catch { saved = {} }
  for (const [k, n] of Object.entries(saved)) out[k] = Math.max(out[k] || 0, Number(n) || 0)
  return out
}

export function bumpDay(n = 1) {
  let saved = {}
  try { saved = JSON.parse(localStorage.getItem('zk-days') || '{}') } catch { saved = {} }
  const k = dayKey()
  saved[k] = (saved[k] || 0) + n
  localStorage.setItem('zk-days', JSON.stringify(saved))
  window.dispatchEvent(new Event('zk-progress'))
}

export function todayCount() {
  return counts()[dayKey()] || 0
}

export function heat() {
  const c = counts()
  const out = []
  for (let i = 27; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    out.push(c[dayKey(d)] || 0)
  }
  return out
}

export function heatClass(n) {
  if (!n) return ''
  if (n >= 30) return 'a4'
  if (n >= 15) return 'a3'
  if (n >= 7) return 'a2'
  return 'a1'
}

export function stats() {
  const all = progress.all()
  let answered = 0
  let correct = 0
  const bySubject = {}
  for (const [k, v] of Object.entries(all)) {
    const done = (v.done || []).length
    const ok = (v.ok || []).length
    answered += done
    correct += ok
    const subject = k.split('|')[0]
    const o = bySubject[subject] || (bySubject[subject] = { subject, answered: 0, correct: 0 })
    o.answered += done
    o.correct += ok
  }
  const c = counts()
  const dayList = Object.keys(c).filter((k) => c[k] > 0).sort()
  let streak = 0
  for (let i = 0; ; i++) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    if (c[dayKey(d)]) streak++
    else break
  }
  return {
    answered,
    correct,
    acc: answered ? Math.round((100 * correct) / answered) : 0,
    streak,
    days: dayList.length,
    subjects: Object.values(bySubject).sort((a, b) => b.answered - a.answered)
  }
}

export function nextStep(st) {
  const s = st || stats()
  const goal = getGoal()
  const today = todayCount()
  const left = Math.max(0, goal - today)
  const ready = (s.subjects || []).filter((x) => x.answered >= 5)
  const weak = ready.slice().sort((a, b) => a.correct / a.answered - b.correct / b.answered)[0]
  if (!s.answered) return { d: 'ابدأ بجولة صغيرة، ١٠ أسئلة وبس، ونشوف منين نكمّل.', b: 'ابدأ جولة', h: '/quick' }
  if (weak && weak.correct / weak.answered < 0.7) {
    return { d: 'أضعف حاجة عندك دلوقتي ' + weak.subject + '. راجع غلطاتك فيها قبل ما تكمّل جديد.', b: 'راجع غلطاتك', h: '/notebook' }
  }
  if (left) return { d: 'فاضل ' + left + (left === 1 ? ' سؤال' : ' أسئلة') + ' وتكون خلّصت هدف النهاردة.', b: 'كمّل', h: '/quick' }
  return { d: 'هدف النهاردة خلص. جولة امتحان صغيرة تثبّت اللي ذاكرته؟', b: 'امتحان سريع', h: '/quick' }
}

export function goalLine() {
  const goal = getGoal()
  const today = todayCount()
  if (!today) return 'ابدأ أول جولة، ' + goal + ' أسئلة وبس.'
  const left = goal - today
  if (left > 0) return 'فاضل ' + left + (left === 1 ? ' سؤال' : ' أسئلة') + ' على هدف النهاردة.'
  return 'هدف النهاردة خلص.'
}
