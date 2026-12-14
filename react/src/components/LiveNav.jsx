import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import navHtml from './navHtml'

export default function LiveNav() {
  const ref = useRef(null)
  const { pathname } = useLocation()

  useEffect(() => {
    const root = ref.current
    if (!root) return
    let key = 'home'
    if (pathname === '/subjects' || pathname.startsWith('/s/')) key = 'subjects'
    else if (pathname.startsWith('/chat')) key = 'chat'
    else if (pathname === '/tools') key = 'tools'
    else if (pathname === '/me') key = 'me'
    else if (pathname.startsWith('/sharh')) key = 'sharh'
    root.querySelectorAll('a[data-t]').forEach((a) => {
      a.classList.toggle('on', a.dataset.t === key)
    })
  }, [pathname])

  return <div ref={ref} dangerouslySetInnerHTML={{ __html: navHtml }} />
}
