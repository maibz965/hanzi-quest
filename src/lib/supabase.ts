import { createClient, type Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** null when the env vars aren't set: the app then works fully offline, without accounts. */
export const supabase = url && key ? createClient(url, key, { auth: { persistSession: true, detectSessionInUrl: true } }) : null

let current: Session | null = null
const subs = new Set<(s: Session | null) => void>()
if (supabase) {
  supabase.auth.getSession().then(({ data }) => { current = data.session; subs.forEach((f) => f(current)) })
  supabase.auth.onAuthStateChange((_e, s) => { current = s; subs.forEach((f) => f(current)) })
}

export function useSession() {
  const [s, setS] = useState<Session | null>(current)
  useEffect(() => {
    subs.add(setS)
    setS(current)
    return () => { subs.delete(setS) }
  }, [])
  return s
}
export const getSession = () => current
export const onSession = (f: (s: Session | null) => void) => { subs.add(f); return () => { subs.delete(f) } }
