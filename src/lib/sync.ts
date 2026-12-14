import { getSession, onSession, supabase } from './supabase'
import { computeStats, getState, setState, timeZone, type Progress, type Summary } from './store'

let running: Promise<void> | null = null
let status: 'idle' | 'syncing' | 'offline' | 'error' = 'idle'
const statusSubs = new Set<(s: typeof status) => void>()
const setStatus = (s: typeof status) => { status = s; statusSubs.forEach((f) => f(s)) }
export const getSyncStatus = () => status
export const onSyncStatus = (f: (s: typeof status) => void) => { statusSubs.add(f); return () => { statusSubs.delete(f) } }

/**
 * Upload answers made on this device (including offline ones), upload changed progress,
 * then download progress from other devices and the server's XP/streak summary.
 */
export function sync(): Promise<void> {
  if (running) return running
  running = doSync().finally(() => { running = null })
  return running
}

async function doSync() {
  const session = getSession()
  if (!supabase || !session) return
  if (!navigator.onLine) { setStatus('offline'); return }
  setStatus('syncing')
  try {
    const uid = session.user.id
    // a different account signed in on this device: keep the local answers, they get uploaded to this account
    if (getState().userId !== uid) setState((s) => ({ ...s, userId: uid, summary: null, lastPull: null }))

    // 1. answers
    const s1 = getState()
    const pendingSet = new Set(s1.pending)
    const rows = s1.log.filter((a) => pendingSet.has(a.id)).map((a) => ({
      id: a.id, item_id: a.itemId, skill: a.skill, lesson: a.lesson ?? null, correct: a.correct, xp: a.xp, answered_at: a.at,
    }))
    for (let i = 0; i < rows.length; i += 500) {
      const chunk = rows.slice(i, i + 500)
      const { error } = await supabase.from('attempts').upsert(chunk, { onConflict: 'id', ignoreDuplicates: true })
      if (error) throw error
      const done = new Set(chunk.map((r) => r.id))
      setState((s) => ({ ...s, pending: s.pending.filter((id) => !done.has(id)) }))
    }
    // ids that no longer exist in the log (trimmed) can't be uploaded
    setState((s) => { const ids = new Set(s.log.map((a) => a.id)); return { ...s, pending: s.pending.filter((id) => ids.has(id)) } })

    // 2. progress up
    const s2 = getState()
    const up = s2.dirty.filter((id) => s2.progress[id]).map((id) => ({
      item_id: id, data: s2.progress[id], updated_at: s2.progress[id].updatedAt,
    }))
    for (let i = 0; i < up.length; i += 500) {
      const { error } = await supabase.from('item_progress').upsert(up.slice(i, i + 500), { onConflict: 'user_id,item_id' })
      if (error) throw error
    }
    const sent = new Set(up.map((u) => u.item_id))
    setState((s) => ({ ...s, dirty: s.dirty.filter((id) => !sent.has(id) || s.progress[id]?.updatedAt !== s2.progress[id]?.updatedAt) }))

    // 3. progress down (changes since last pull)
    let q = supabase.from('item_progress').select('item_id,data,updated_at').limit(5000)
    const lastPull = getState().lastPull
    if (lastPull) q = q.gt('updated_at', lastPull)
    const { data: remote, error: e3 } = await q
    if (e3) throw e3
    const pulledAt = new Date().toISOString()
    if (remote?.length) {
      setState((s) => {
        const progress = { ...s.progress }
        for (const r of remote as { item_id: string; data: Progress; updated_at: string }[]) {
          const local = progress[r.item_id]
          if (!local || local.updatedAt < r.updated_at) progress[r.item_id] = { ...r.data, updatedAt: r.updated_at }
        }
        return { ...s, progress }
      })
    }

    // 4. summary
    const { data: sum, error: e4 } = await supabase.rpc('my_summary', { tz: timeZone() })
    if (e4) throw e4
    setState((s) => ({ ...s, summary: sum as Summary, lastPull: pulledAt }))

    // 5. share the streak with friends
    const streak = computeStats(getState()).streak
    await supabase.from('profiles').update({ current_streak: streak }).eq('id', uid)
    setStatus('idle')
  } catch (e) {
    console.warn('sync failed', e)
    setStatus(navigator.onLine ? 'error' : 'offline')
  }
}

export function startAutoSync() {
  onSession((s) => { if (s) sync() })
  window.addEventListener('online', () => sync())
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sync() })
  setInterval(() => { if (document.visibilityState === 'visible') sync() }, 120_000)
}
