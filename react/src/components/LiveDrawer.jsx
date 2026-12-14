import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import drawerHtml from './drawerHtml'
import { getGoal, todayCount, goalLine } from '../lib/progress'

function keyFor(pathname) {
  if (pathname === '/subjects' || pathname.startsWith('/s/')) return 'subjects'
  if (pathname.startsWith('/chat')) return 'chat'
  if (pathname === '/tools') return 'tools'
  if (pathname === '/me') return 'me'
  if (pathname.startsWith('/sharh')) return 'sharh'
  return 'home'
}

export function openDrawer() {
  document.documentElement.dataset.drawer = '1'
  const b = document.querySelector('.mnb')
  if (b) b.setAttribute('aria-expanded', 'true')
}

export function closeDrawer() {
  delete document.documentElement.dataset.drawer
  const b = document.querySelector('.mnb')
  if (b) b.setAttribute('aria-expanded', 'false')
}

export default function LiveDrawer() {
  const ref = useRef(null)
  const { pathname } = useLocation()

  useEffect(() => {
    const root = ref.current
    if (!root) return
    const key = keyFor(pathname)
    root.querySelectorAll('a[data-t]').forEach((a) => {
      a.classList.toggle('on', a.dataset.t === key)
    })
    closeDrawer()
  }, [pathname])

  // Live drawer paints today's goal from real progress (d#dgn / #dgp / #dgnx).
  useEffect(() => {
    const root = ref.current
    if (!root) return
    const paint = () => {
      const goal = getGoal()
      const today = todayCount()
      const n = root.querySelector('#dgn')
      const p = root.querySelector('#dgp')
      const x = root.querySelector('#dgnx')
      if (n) n.textContent = today + '/' + goal
      if (p) p.style.width = Math.min(100, Math.round((100 * today) / goal)) + '%'
      if (x) x.textContent = goalLine()
    }
    paint()
    window.addEventListener('zk-progress', paint)
    return () => window.removeEventListener('zk-progress', paint)
  }, [])

  useEffect(() => {
    const root = ref.current
    if (!root) return
    const onClick = (e) => {
      if (e.target.closest('.mnb')) { openDrawer(); return }
      if (e.target.closest('.nvd-s') || e.target.closest('#dtg') || e.target.closest('a')) closeDrawer()
    }
    const onKey = (e) => { if (e.key === 'Escape') closeDrawer() }
    document.addEventListener('click', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('click', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  return <div ref={ref} dangerouslySetInnerHTML={{ __html: drawerHtml }} />
}
