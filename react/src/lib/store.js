import { useEffect, useState } from 'react'
import { api } from './api'

let subjectCache = null

export function useSubjects() {
  const [state, setState] = useState(subjectCache || { loading: true, list: [] })
  useEffect(() => {
    if (subjectCache) return
    let alive = true
    api.subjcounts().then((d) => {
      const by = new Map()
      for (const r of d.rows || []) {
        const cur = by.get(r.subject) || { subject: r.subject, n: 0, ai: 0 }
        cur.n += Number(r.n) || 0
        cur.ai += Number(r.ai) || 0
        by.set(r.subject, cur)
      }
      const list = [...by.values()].sort((a, b) => b.n - a.n)
      subjectCache = { loading: false, list }
      if (alive) setState(subjectCache)
    }).catch(() => { subjectCache = null; if (alive) setState({ loading: false, list: [], error: true }) })
    return () => { alive = false }
  }, [])
  return state
}

export function useSession() {
  const [s, setS] = useState({ loading: true, user: null, stats: null, username: '' })
  useEffect(() => {
    api.me().then((d) => setS({ loading: false, user: d.user || null, stats: d.stats || null, username: d.username || '' }))
      .catch(() => setS({ loading: false, user: null, stats: null, username: '' }))
  }, [])
  return [s, setS]
}

export function useTheme() {
  const [theme, setTheme] = useState(() => localStorage.getItem('zk-theme') || 'light')
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('zk-theme', theme)
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#12171a' : '#f5f0e6')
  }, [theme])
  return [theme, setTheme]
}

// Local progress: { "subject|lesson": { done: [ids], ok: [ids], at: ts } }
export const progress = {
  all() { try { return JSON.parse(localStorage.getItem('zk-prog') || '{}') } catch { return {} } },
  of(subject, lesson) { return this.all()[subject + '|' + lesson] || { done: [], ok: [] } },
  mark(subject, lesson, id, correct) {
    const all = this.all()
    const k = subject + '|' + lesson
    const cur = all[k] || { done: [], ok: [], wrong: [] }
    if (!cur.wrong) cur.wrong = []
    if (!cur.done.includes(id)) cur.done.push(id)
    if (correct) {
      if (!cur.ok.includes(id)) cur.ok.push(id)
      cur.wrong = cur.wrong.filter((x) => x !== id)
    } else if (!cur.wrong.includes(id)) {
      cur.wrong.push(id)
    }
    cur.at = Date.now()
    all[k] = cur
    localStorage.setItem('zk-prog', JSON.stringify(all))
    window.dispatchEvent(new Event('zk-progress'))
  },
  last() {
    const all = this.all()
    let best = null
    for (const [k, v] of Object.entries(all)) {
      if (!best || (v.at || 0) > (best.v.at || 0)) best = { k, v }
    }
    if (!best) return null
    const [subject, lesson] = best.k.split('|')
    return { subject, lesson, ...best.v }
  },
  wrongCount() {
    return Object.values(this.all()).reduce((n, v) => n + ((v.wrong || []).length), 0)
  },
  allWrong() {
    const out = []
    for (const [k, v] of Object.entries(this.all())) {
      const [subject, lesson] = k.split('|')
      for (const id of v.wrong || []) out.push({ subject, lesson, id })
    }
    return out
  },
  totalDone() {
    return Object.values(this.all()).reduce((n, v) => n + (v.done || []).length, 0)
  }
}
