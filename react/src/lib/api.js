async function req(url, opts = {}) {
  const r = await fetch(url, { credentials: 'include', ...opts })
  if (!r.ok) {
    let body = null
    try { body = await r.json() } catch { /* not json */ }
    const err = new Error((body && (body.error || body.message)) || 'http_' + r.status)
    err.status = r.status
    err.body = body
    throw err
  }
  return r.json()
}
const post = (url, body) => req(url, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body || {})
})

export const api = {
  me: () => req('/api/me'),
  config: () => req('/api/config'),
  subjcounts: () => req('/api/subjcounts'),
  bankcounts: () => req('/api/bankcounts'),
  lessons: (subject) => req('/api/lessons?subject=' + encodeURIComponent(subject)),
  questions: (subject, lesson) => req('/api/questions?subject=' + encodeURIComponent(subject) + '&lesson=' + encodeURIComponent(lesson)),
  login: (b) => post('/api/auth/login', b),
  register: (b) => post('/api/auth/register', b),
  logout: () => post('/api/logout', {}),
  sync: () => req('/api/sync'),
  saveSync: (b) => post('/api/sync', b),
  grade: (b) => post('/api/grade', b),
  why: (b) => post('/api/why', b),
  q: (id) => req('/api/q/' + encodeURIComponent(id))
}
