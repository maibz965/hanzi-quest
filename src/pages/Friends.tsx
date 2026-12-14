import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, useSession } from '../lib/supabase'
import { timeZone } from '../lib/store'
import { sync } from '../lib/sync'
import { useT } from '../lib/i18n'
import { useOnline } from '../components/Layout'
import { Mascot } from '../components/Mascot'

interface Row { user_id: string; display_name: string; xp: number; streak: number; is_me: boolean }
interface ClassRow { id: string; name: string; code: string; owner: string }
interface Friendship { requester: string; addressee: string; status: 'pending' | 'accepted' }
interface Profile { id: string; display_name: string; friend_code: string; current_streak: number }

export function Friends() {
  const t = useT()
  const session = useSession()
  const online = useOnline()
  const [board, setBoard] = useState<Row[]>([])
  const [scope, setScope] = useState<string>('friends') // 'friends' or a class id
  const [classes, setClasses] = useState<ClassRow[]>([])
  const [friendships, setFriendships] = useState<Friendship[]>([])
  const [profiles, setProfiles] = useState<Record<string, Profile>>({})
  const [me, setMe] = useState<Profile | null>(null)
  const [className, setClassName] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [friendCode, setFriendCode] = useState('')
  const [msg, setMsg] = useState('')
  const uid = session?.user.id

  const load = useCallback(async () => {
    if (!supabase || !uid) return
    await sync()
    const [{ data: cm }, { data: fr }] = await Promise.all([
      supabase.from('classes').select('id,name,code,owner').order('created_at'),
      supabase.from('friendships').select('requester,addressee,status'),
    ])
    setClasses((cm as ClassRow[]) ?? [])
    setFriendships((fr as Friendship[]) ?? [])
    const { data: ps } = await supabase.from('profiles').select('id,display_name,friend_code,current_streak')
    const map: Record<string, Profile> = {}
    for (const p of (ps as Profile[]) ?? []) map[p.id] = p
    setProfiles(map)
    setMe(map[uid] ?? null)
  }, [uid])

  const loadBoard = useCallback(async () => {
    if (!supabase || !uid) return
    const { data, error } = await supabase.rpc('weekly_leaderboard', { p_class: scope === 'friends' ? null : scope, tz: timeZone() })
    if (!error) setBoard((data as Row[]) ?? [])
  }, [scope, uid])

  useEffect(() => { if (online) load() }, [load, online])
  useEffect(() => { if (online) loadBoard() }, [loadBoard, online])

  const run = async (fn: () => PromiseLike<{ error: { message: string } | null; data?: unknown }>, ok?: string) => {
    setMsg('')
    const { error, data } = await fn()
    if (error) setMsg(error.message)
    else { if (ok || typeof data === 'string') setMsg(ok ?? String(data)); await load(); await loadBoard() }
  }

  if (!supabase) return <Gate text={t('friends.notConfigured')} />
  if (!session) return <Gate text={t('friends.signIn')} cta />
  if (!online) return <Gate text={t('friends.offline')} />

  const incoming = friendships.filter((f) => f.status === 'pending' && f.addressee === uid)
  const outgoing = friendships.filter((f) => f.status === 'pending' && f.requester === uid)
  const friends = friendships.filter((f) => f.status === 'accepted').map((f) => (f.requester === uid ? f.addressee : f.requester))

  return (
    <div>
      <h1>{t('friends.title')}</h1>
      {msg && <div className="toast inline">{msg}</div>}

      <section className="card">
        <div className="row-between">
          <h2>🏆 {t('friends.board')}</h2>
          <span className="muted small">{t('friends.resets')}</span>
        </div>
        <div className="chips wrap">
          <button className={`chip-btn ${scope === 'friends' ? 'on' : ''}`} onClick={() => setScope('friends')}>{t('friends.boardFriends')}</button>
          {classes.map((c) => <button key={c.id} className={`chip-btn ${scope === c.id ? 'on' : ''}`} onClick={() => setScope(c.id)}>{c.name}</button>)}
        </div>
        <ol className="board">
          {board.length === 0 && <li className="muted">{t('friends.empty')}</li>}
          {board.map((r, i) => (
            <li key={r.user_id} className={r.is_me ? 'me' : ''}>
              <span className={`rank r${i + 1}`}>{i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</span>
              <span className="b-name">{r.display_name}{r.is_me && <small className="muted"> ({t('friends.you')})</small>}</span>
              <span className="b-streak">🔥 {r.streak}</span>
              <span className="b-xp">{r.xp} XP</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid-2">
        <section className="card">
          <h2>👥 {t('friends.classes')}</h2>
          {classes.map((c) => (
            <div key={c.id} className="class-row">
              <div><b>{c.name}</b><div className="muted small">{t('friends.shareCode')}: <code className="code">{c.code}</code></div></div>
              <button className="link-btn" onClick={() => run(() => supabase!.from('class_members').delete().eq('class_id', c.id).eq('user_id', uid!))}>{t('friends.leave')}</button>
            </div>
          ))}
          <form className="inline-form" onSubmit={(e) => { e.preventDefault(); if (joinCode.trim()) run(() => supabase!.rpc('join_class', { p_code: joinCode }), '✓'); setJoinCode('') }}>
            <input value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} placeholder={t('friends.code')} maxLength={8} aria-label={t('friends.joinClass')} />
            <button className="btn small">{t('friends.join')}</button>
          </form>
          <form className="inline-form" onSubmit={(e) => { e.preventDefault(); if (className.trim()) run(() => supabase!.rpc('create_class', { p_name: className }), '✓'); setClassName('') }}>
            <input value={className} onChange={(e) => setClassName(e.target.value)} placeholder={t('friends.className')} maxLength={40} aria-label={t('friends.createClass')} />
            <button className="btn small ghost">{t('friends.create')}</button>
          </form>
        </section>

        <section className="card">
          <h2>🤝 {t('friends.list')}</h2>
          {me && <div className="my-code">{t('friends.myCode')}: <code className="code big">{me.friend_code}</code></div>}
          <form className="inline-form" onSubmit={(e) => { e.preventDefault(); if (friendCode.trim()) run(() => supabase!.rpc('send_friend_request', { p_code: friendCode })); setFriendCode('') }}>
            <input value={friendCode} onChange={(e) => setFriendCode(e.target.value.toUpperCase())} placeholder={t('friends.add')} maxLength={8} aria-label={t('friends.add')} />
            <button className="btn small">{t('friends.send')}</button>
          </form>
          {incoming.length > 0 && <h3>{t('friends.requests')}</h3>}
          {incoming.map((f) => (
            <div key={f.requester} className="class-row">
              <b>{profiles[f.requester]?.display_name ?? '…'}</b>
              <span>
                <button className="btn small" onClick={() => run(() => supabase!.from('friendships').update({ status: 'accepted' }).eq('requester', f.requester).eq('addressee', uid!))}>{t('friends.accept')}</button>{' '}
                <button className="link-btn" onClick={() => run(() => supabase!.from('friendships').delete().eq('requester', f.requester).eq('addressee', uid!))}>{t('friends.decline')}</button>
              </span>
            </div>
          ))}
          {friends.map((id) => (
            <div key={id} className="class-row">
              <b>{profiles[id]?.display_name ?? '…'}</b>
              <span className="b-streak">🔥 {profiles[id]?.current_streak ?? 0}</span>
            </div>
          ))}
          {outgoing.map((f) => (
            <div key={f.addressee} className="class-row muted">
              <span>{profiles[f.addressee]?.display_name ?? '…'}</span><span className="small">{t('friends.pending')}</span>
            </div>
          ))}
          {!friends.length && !incoming.length && !outgoing.length && <p className="muted">{t('friends.empty')}</p>}
        </section>
      </div>
    </div>
  )
}

function Gate({ text, cta }: { text: string; cta?: boolean }) {
  const t = useT()
  return (
    <div className="gate card">
      <Mascot mood="wave" size={110} />
      <p>{text}</p>
      {cta && <Link className="btn" to="/login">{t('settings.signIn')}</Link>}
    </div>
  )
}
