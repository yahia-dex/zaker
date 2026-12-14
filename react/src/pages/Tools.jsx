import { useNavigate } from 'react-router-dom'
import LiveHeader from '../components/LiveHeader'
import { toolGroups, toolsHello } from '../data/tools'

const LIVE = 'https://zaker-eg.pages.dev'

export default function Tools() {
  const nav = useNavigate()

  function open(it) {
    if (it.off || !it.go) return
    if (it.to) nav(it.to)
    else window.location.href = LIVE + '/' + it.go
  }

  return (
    <div className="scr">
      <LiveHeader />
      <div className="hello">
        <h1>{toolsHello.h}</h1>
        <small>{toolsHello.s}</small>
      </div>
      {toolGroups.map((g) => (
        <div key={g.t}>
          <div className="sec">
            <h3>{g.t}</h3>
          </div>
          <div className="tools">
            {g.items.map((it) => (
              <button
                key={it.t}
                className={'tool' + (it.off ? ' off' : '')}
                data-go={it.off ? '' : it.go}
                aria-disabled={it.off ? 'true' : undefined}
                style={{ '--tc': it.c }}
                onClick={() => open(it)}
              >
                <span className="ti" dangerouslySetInnerHTML={{ __html: it.svg }} />
                <span className="tx">
                  <b>
                    {it.t}
                    {it.st && <em className={'tst ' + it.st.cls}>{it.st.t}</em>}
                  </b>
                  <small>{it.d}</small>
                </span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
