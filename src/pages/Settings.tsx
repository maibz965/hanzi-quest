import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useT } from '../lib/i18n'
import { resetLocal, setState, updateSettings, useStore } from '../lib/store'
import { supabase, useSession } from '../lib/supabase'
import { getSyncStatus, onSyncStatus, sync } from '../lib/sync'
import { hasChineseVoice, speak } from '../lib/audio'
import { Mascot } from '../components/Mascot'
import { useOnline } from '../components/Layout'

export function Settings() {
  const t = useT()
  const st = useStore((s) => s.settings)
  const pending = useStore((s) => s.pending.length)
  const session = useSession()
  const [status, setStatus] = useState(getSyncStatus())
  const [name, setName] = useState('')
  const [saved, setSaved] = useState(false)
  const [resetArmed, setResetArmed] = useState(false)
  useEffect(() => onSyncStatus(setStatus), [])
  useEffect(() => {
    if (!supabase || !session) return
    supabase.from('profiles').select('display_name').eq('id', session.user.id).single().then(({ data }) => setName((data as { display_name: string } | null)?.display_name ?? ''))
  }, [session])

  const saveName = async () => {
    if (!supabase || !session || !name.trim()) return
    await supabase.from('profiles').update({ display_name: name.trim().slice(0, 30) }).eq('id', session.user.id)
    setSaved(true); setTimeout(() => setSaved(false), 1500)
  }

  return (
    <div className="settings">
      <h1>{t('settings.title')}</h1>
      <section className="card form">
        <label className="field">
          <span>{t('settings.lang')}</span>
          <div className="seg">
            <button className={st.lang === 'en' ? 'on' : ''} onClick={() => updateSettings({ lang: 'en' })}>English</button>
            <button className={st.lang === 'zh' ? 'on' : ''} onClick={() => updateSettings({ lang: 'zh' })}>中文</button>
          </div>
        </label>
        <label className="field">
          <span>{t('settings.goal')}</span>
          <div className="seg">
            {[10, 20, 30, 50].map((n) => <button key={n} className={st.dailyGoal === n ? 'on' : ''} onClick={() => updateSettings({ dailyGoal: n })}>{n}</button>)}
          </div>
        </label>
        <label className="field">
          <span>{t('settings.round')}</span>
          <div className="seg">
            {[5, 10, 15, 20].map((n) => <button key={n} className={st.roundSize === n ? 'on' : ''} onClick={() => updateSettings({ roundSize: n })}>{n}</button>)}
          </div>
        </label>
        <label className="field">
          <span>{t('settings.input')}</span>
          <div className="seg">
            {(['type', 'tiles', 'draw'] as const).map((m) => <button key={m} className={st.inputMode === m ? 'on' : ''} onClick={() => updateSettings({ inputMode: m })}>{t(`input.${m}`)}</button>)}
          </div>
        </label>
        <Toggle label={t('settings.sound')} value={st.sound} onChange={(v) => updateSettings({ sound: v })} />
        <Toggle label={t('settings.pinyin')} value={st.showPinyin} onChange={(v) => updateSettings({ showPinyin: v })} />
        <div className="field">
          <span>{t('settings.voice')}</span>
          <span>
            {hasChineseVoice() ? <span className="ok-text">✓ {t('settings.voiceOk')}</span> : null}{' '}
            <button className="btn small ghost" onClick={() => speak('你好，我是毛毛。')}>🔊 你好</button>
          </span>
        </div>
        {!hasChineseVoice() && <p className="muted small">{t('settings.noVoice')}</p>}
      </section>

      <section className="card form">
        <h2>{t('settings.account')}</h2>
        {!supabase ? (
          <p className="muted">{t('friends.notConfigured')}</p>
        ) : session ? (
          <>
            <div className="muted">{session.user.email}</div>
            <div className="inline-form">
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={30} aria-label={t('settings.name')} placeholder={t('settings.name')} />
              <button className="btn small" onClick={saveName}>{saved ? t('settings.saved') : t('settings.save')}</button>
            </div>
            <div className="field">
              <span>
                {status === 'syncing' ? t('settings.syncing') : status === 'offline' ? t('settings.offline') : status === 'error' ? t('settings.syncError') : t('settings.synced')}
                {pending > 0 && <small className="muted"> · {t('settings.pendingN', { n: pending })}</small>}
              </span>
              <button className="btn small ghost" onClick={() => sync()}>↻ {t('settings.sync')}</button>
            </div>
            <button className="btn ghost" onClick={async () => { await supabase!.auth.signOut(); setState((s) => ({ ...s, summary: null, userId: null, lastPull: null })) }}>{t('settings.signOut')}</button>
          </>
        ) : (
          <Link className="btn" to="/login">{t('settings.signIn')}</Link>
        )}
      </section>

      <section className="card form">
        <h2>📲 {t('settings.install')}</h2>
        <p className="muted">{t('settings.installHelp')}</p>
        <button className="btn small ghost danger" onClick={() => { if (resetArmed) { resetLocal(); setResetArmed(false) } else setResetArmed(true) }}>
          {resetArmed ? t('settings.resetAgain') : t('settings.reset')}
        </button>
        {resetArmed && <p className="muted small">{t('settings.resetConfirm')}</p>}
      </section>
      <Link to="/mistakes" className="card link-card mobile-only">🔁 {t('nav.mistakes')} →</Link>
    </div>
  )
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="field toggle">
      <span>{label}</span>
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch" aria-hidden />
    </label>
  )
}

export function Login() {
  const t = useT()
  const nav = useNavigate()
  const online = useOnline()
  const session = useSession()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => { if (session) nav('/') }, [session, nav])
  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase) return
    setErr('')
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: window.location.origin } })
    if (error) setErr(error.message)
    else setSent(true)
  }
  return (
    <div className="login card">
      <Mascot mood={sent ? 'cheer' : 'wave'} size={120} />
      <h1>{t('login.title')}</h1>
      {!supabase ? <p className="muted">{t('friends.notConfigured')}</p> : sent ? (
        <p>{t('login.sent')}</p>
      ) : (
        <form onSubmit={send} className="login-form">
          <p className="muted">{t('login.desc')}</p>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('login.email')} autoComplete="email" />
          {!online && <p className="warn">{t('login.needOnline')}</p>}
          {err && <p className="warn">{err}</p>}
          <button className="btn wide" disabled={!online}>✉️ {t('login.send')}</button>
        </form>
      )}
      <Link to="/" className="link-btn">{t('login.guest')}</Link>
    </div>
  )
}
