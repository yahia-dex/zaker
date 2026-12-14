import katex from 'katex'
import 'katex/dist/katex.min.css'

// Renders inline $...$ LaTeX inside Arabic exam text, the way the exam papers show it.
export default function MathText({ text, className = '' }) {
  const src = String(text || '')
  if (!src.includes('$')) return <span className={className}>{src}</span>
  const parts = src.split(/(\$[^$]{1,200}\$)/g)
  return (
    <span className={className}>
      {parts.map((p, i) => {
        if (p.length > 2 && p.startsWith('$') && p.endsWith('$')) {
          let html = ''
          try {
            html = katex.renderToString(p.slice(1, -1), { throwOnError: false, strict: false, output: 'html' })
          } catch {
            html = ''
          }
          if (!html) return <span key={i}>{p}</span>
          return (
            <span
              key={i}
              dir="ltr"
              style={{ unicodeBidi: 'isolate', display: 'inline-block' }}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          )
        }
        return <span key={i}>{p}</span>
      })}
    </span>
  )
}
