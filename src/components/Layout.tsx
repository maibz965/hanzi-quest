import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useT } from '../lib/i18n'
import { useStats } from '../lib/store'
import { Mascot } from './Mascot'

const items = [
  { to: '/', key: 'nav.home', icon: '🏠', end: true },
  { to: '/learn', key: 'nav.learn', icon: '📚' },
  { to: '/skills', key: 'nav.skills', icon: '🎯' },
  { to: '/cards', key: 'nav.cards', icon: '🃏' },
  { to: '/mock', key: 'nav.test', icon: '📝' },
  { to: '/mistakes', key: 'nav.mistakes', icon: '🔁', desktopOnly: true },
  { to: '/friends', key: 'nav.friends', icon: '🏆' },
  { to: '/settings', key: 'nav.settings', icon: '⚙️', desktopOnly: true },
]

/** Hide the navigation while a test or card session is running. */
export function useFocusMode() {
  useEffect(() => {
    document.body.classList.add('focus')
    return () => document.body.classList.remove('focus')
  }, [])
}

export function useOnline() {
  const [on, setOn] = useState(navigator.onLine)
  useEffect(() => {
    const a = () => setOn(true), b = () => setOn(false)
    window.addEventListener('online', a); window.addEventListener('offline', b)
    return () => { window.removeEventListener('online', a); window.removeEventListener('offline', b) }
  }, [])
  return on
}

export function Layout() {
  const t = useT()
  const stats = useStats()
  const online = useOnline()
  const loc = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand"><Mascot size={44} /><span>{t('app.name')}</span></div>
        <nav>
          {items.map((it) => (
            <NavLink key={it.to} to={it.to} end={it.end} className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}>
              <span className="nav-ico" aria-hidden>{it.icon}</span>{t(it.key)}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="main-col">
        <header className="topbar">
          <div className="brand mobile-only"><Mascot size={34} /><span>{t('app.name')}</span></div>
          <div className="top-stats">
            {!online && <span className="chip offline">● {t('common.offline')}</span>}
            <span className={`chip streak ${stats.activeToday ? 'lit' : ''}`} title={t('home.streak')}>🔥 {stats.streak}</span>
            <span className="chip xp">⭐ {stats.xp}</span>
            <NavLink to="/settings" className="chip mobile-only" aria-label={t('nav.settings')}>⚙️</NavLink>
          </div>
        </header>
        <main className="page"><Outlet /></main>
      </div>
      <nav className="bottomnav">
        {items.filter((i) => !i.desktopOnly).map((it) => (
          <NavLink key={it.to} to={it.to} end={it.end} className={({ isActive }) => `bot-link ${isActive ? 'active' : ''}`}>
            <span className="nav-ico" aria-hidden>{it.icon}</span><span className="bot-label">{t(it.key)}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export function SizePicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const t = useT()
  return (
    <div className="size-picker">
      <span className="muted">{t('round.size')}</span>
      <div className="chips">
        {[5, 10, 15, 20, 30].map((n) => (
          <button key={n} className={`chip-btn ${value === n ? 'on' : ''}`} onClick={() => onChange(n)}>{n}</button>
        ))}
      </div>
    </div>
  )
}

export function Ring({ value, size = 84, stroke = 10, children }: { value: number; size?: number; stroke?: number; children?: React.ReactNode }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke="url(#gold)" strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, value))} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
        <defs><linearGradient id="gold" x1="0" x2="1"><stop offset="0" stopColor="#ffc145" /><stop offset="1" stopColor="#ff7a3d" /></linearGradient></defs>
      </svg>
      <div className="ring-in">{children}</div>
    </div>
  )
}

export function Bar({ value, color = 'gold' }: { value: number; color?: 'gold' | 'red' }) {
  return <div className={`bar ${color}`}><div style={{ width: `${Math.round(Math.min(1, value) * 100)}%` }} /></div>
}
