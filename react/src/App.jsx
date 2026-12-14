import { Suspense, useEffect } from 'react'
import { Routes, Route, Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import Home from './pages/Home'
import Subjects from './pages/Subjects'
import Subject from './pages/Subject'
import Practice from './pages/Practice'
import Tools from './pages/Tools'
import Quick from './pages/Quick'
import Chat from './pages/Chat'
import ChatThread from './pages/ChatThread'
import Notebook from './pages/Notebook'
import Account from './pages/Account'
import About from './pages/About'
import Sharh from './pages/Sharh'
import { useTheme, useSession } from './lib/store'
import { Icon } from './components/icons'
import LiveNav from './components/LiveNav'
import LiveDrawer from './components/LiveDrawer'

const tabs = [
  { to: '/', label: 'الرئيسية', icon: 'home' },
  { to: '/subjects', label: 'المواد', icon: 'books' },
  { to: '/chat', label: 'الشات', icon: 'chat' },
  { to: '/tools', label: 'أدوات', icon: 'grid' },
  { to: '/me', label: 'حسابك', icon: 'user' }
]

function ThemeToggle() {
  const [theme, setTheme] = useTheme()
  const dark = theme === 'dark'
  return (
    <button
      onClick={() => setTheme(dark ? 'light' : 'dark')}
      aria-label={dark ? 'الوضع النهاري' : 'الوضع الليلي'}
      className="grid h-10 w-10 place-items-center rounded-full border border-line bg-card text-ink shadow-soft"
    >
      <Icon name={dark ? 'sun' : 'moon'} className="h-5 w-5" />
    </button>
  )
}

function Header() {
  const [session] = useSession()
  const streak = Number(localStorage.getItem('zk-streak') || 0)
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[560px] items-center justify-between gap-3 px-4">
        <Link to="/" className="flex items-center gap-2" aria-label="ذاكر">
          <img src="/logo/brand-emblem-light.svg" alt="" className="h-8 w-8 dark-emblem" />
          <img src="/logo/brand-wordmark-light.svg" alt="ذاكر" className="h-7 w-auto dark-wordmark" />
        </Link>
        <div className="flex items-center gap-2">
          <span className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-card px-3 text-sm font-bold shadow-soft">
            <Icon name="flame" className="h-4 w-4 text-gold" />
            <span className="num">{streak}</span>
          </span>
          <ThemeToggle />
          <Link
            to="/me"
            className="grid h-10 w-10 place-items-center rounded-full border border-line bg-card shadow-soft"
            aria-label="حسابك"
          >
            <Icon name="user" className="h-5 w-5" />
          </Link>
        </div>
      </div>
    </header>
  )
}

function BottomBar() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
      <div className="mx-auto flex max-w-[560px] items-stretch justify-around px-2">
        {tabs.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.to === '/'}
            className={({ isActive }) =>
              'flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 pt-2 pb-1.5 text-[11px] font-semibold ' +
              (isActive ? 'text-nile' : 'text-soft')
            }
          >
            {({ isActive }) => (
              <>
                <span className="relative grid h-7 w-7 place-items-center">
                  {isActive && (
                    <motion.span
                      layoutId="tabdot"
                      className="absolute inset-0 rounded-xl bg-nile/10"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  )}
                  <Icon name={t.icon} className="relative h-5 w-5" />
                </span>
                {t.label}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

export default function App() {
  const location = useLocation()
  useEffect(() => { window.scrollTo({ top: 0 }) }, [location.pathname])
  const bare =
    location.pathname === '/' ||
    location.pathname === '/subjects' ||
    location.pathname === '/tools' ||
    location.pathname === '/me' ||
    location.pathname === '/about' ||
    location.pathname.startsWith('/sharh') ||
    location.pathname.startsWith('/s/')
  const full = location.pathname.startsWith('/practice') || location.pathname === '/notebook'
  return (
    <div id="app" className="min-h-screen">
      {!bare && !full && !location.pathname.startsWith('/chat/t/') && <Header />}
      <main className={bare || full || location.pathname.startsWith('/chat/t/') ? '' : 'mx-auto max-w-[560px] px-4 pb-28 pt-4'}>
        <AnimatePresence initial={false}>
          <motion.div
            key={location.pathname + location.search}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.22, 0.9, 0.24, 1] }}
          >
            <Suspense fallback={null}>
              <Routes location={location}>
                <Route path="/" element={<Home />} />
                <Route path="/subjects" element={<Subjects />} />
                <Route path="/s/:subject" element={<Subject />} />
                <Route path="/practice" element={<Practice />} />
                <Route path="/quick" element={<Quick />} />
                <Route path="/chat" element={<Chat />} />
                <Route path="/chat/t/:id" element={<ChatThread />} />
                <Route path="/notebook" element={<Notebook />} />
                <Route path="/tools" element={<Tools />} />
                <Route path="/me" element={<Account />} />
                <Route path="/about" element={<About />} />
                <Route path="/sharh" element={<Sharh />} />
                <Route path="/sharh/:si" element={<Sharh />} />
                <Route path="/sharh/:si/:vid" element={<Sharh />} />
                <Route path="*" element={<Home />} />
              </Routes>
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </main>
      {!full && <LiveNav />}
      <LiveDrawer />
    </div>
  )
}
