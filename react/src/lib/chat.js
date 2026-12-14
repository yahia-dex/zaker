import { api } from './api'

async function req(url, opts = {}) {
  const r = await fetch(url, { credentials: 'include', ...opts })
  const body = await r.json().catch(() => ({}))
  if (!r.ok) {
    const e = new Error(body.error || 'http_' + r.status)
    e.status = r.status
    e.body = body
    throw e
  }
  return body
}

export const chat = {
  list: () => req('/api/chat/list'),
  msgs: (thread, after) => req('/api/chat/msgs?thread=' + encodeURIComponent(thread) + (after ? '&after=' + after : '')),
  poll: (thread, after) => req('/api/chat/poll?thread=' + encodeURIComponent(thread) + '&after=' + after + '&wait=0'),
  send: (thread, body) => req('/api/chat/send', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ thread, body })
  }),
  read: (thread, upto) => req('/api/chat/read', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ thread, upto })
  }),
  openDm: (code) => req('/api/chat/thread', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ kind: 'dm', code })
  }),
  me: () => api.me()
}

export function timeOf(ts) {
  const d = new Date((ts || 0) * 1000)
  const now = new Date()
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  if (d.toDateString() === now.toDateString()) return hh + ':' + mm
  return d.getDate() + '/' + (d.getMonth() + 1) + ' ' + hh + ':' + mm
}
