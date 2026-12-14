import { useSyncExternalStore } from 'react'

export interface Attempt { id: string; itemId: string; skill: string; lesson?: string; correct: boolean; xp: number; at: string }
export interface Progress {
  // flashcards (spaced repetition)
  ease?: number; interval?: number; due?: string; reps?: number; lapses?: number
  // mistakes
  wrong?: number; streakRight?: number; mistake?: boolean; lastWrongAt?: string
  updatedAt: string
}
export interface Settings {
  lang: 'en' | 'zh'; dailyGoal: number; sound: boolean; showPinyin: boolean; roundSize: number
  inputMode: 'type' | 'tiles' | 'draw'
}
export interface Summary { xp: number; days: string[]; week_xp: number; today: number }
export interface LastSession { path: string; label: string; at: string }

export interface State {
  log: Attempt[] // this device's answers (most recent 3000)
  pending: string[] // attempt ids not yet uploaded
  progress: Record<string, Progress>
  dirty: string[] // progress ids not yet uploaded
  settings: Settings
  summary: Summary | null // from the server, when signed in
  last: LastSession | null
  lastPull: string | null
  userId: string | null
}

const KEY = 'hanzi-quest:v1'
const defaults: State = {
  log: [], pending: [], progress: {}, dirty: [],
  settings: { lang: 'en', dailyGoal: 20, sound: true, showPinyin: true, roundSize: 10, inputMode: 'type' },
  summary: null, last: null, lastPull: null, userId: null,
}

function load(): State {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (s) return { ...defaults, ...s, settings: { ...defaults.settings, ...s.settings } }
  } catch { /* storage unavailable or corrupt */ }
  return defaults
}

let state: State = load()
const listeners = new Set<() => void>()

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* full or blocked */ }
}

export function getState() { return state }
export function setState(fn: (s: State) => State) {
  state = fn(state)
  save()
  listeners.forEach((l) => l())
}
export function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => sel(state))
}

// ───────────────────────── dates (learner's local day) ─────────────────────────

export const dayOf = (iso: string | Date) => {
  const d = typeof iso === 'string' ? new Date(iso) : iso
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export const today = () => dayOf(new Date())
function addDays(day: string, n: number) {
  const [y, m, d] = day.split('-').map(Number)
  return dayOf(new Date(y, m - 1, d + n))
}
function weekStart(): Date {
  const d = new Date(); d.setHours(0, 0, 0, 0)
  const dow = (d.getDay() + 6) % 7 // Monday = 0
  d.setDate(d.getDate() - dow)
  return d
}
export const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kuala_Lumpur'

// ───────────────────────── recording answers ─────────────────────────

const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
  const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
}))

export function recordAttempt(a: Omit<Attempt, 'id' | 'at'>, opts: { review?: boolean } = {}) {
  const at = new Date().toISOString()
  const att: Attempt = { ...a, id: uuid(), at }
  setState((s) => {
    const p: Progress = { ...(s.progress[a.itemId] ?? {}), updatedAt: at }
    if (a.correct) {
      p.streakRight = (p.streakRight ?? 0) + 1
      // a mistake is cleared after getting it right twice in a row in review (or once later in normal play)
      if (p.mistake && (p.streakRight >= 2 || !opts.review)) p.mistake = false
    } else {
      p.wrong = (p.wrong ?? 0) + 1; p.streakRight = 0; p.mistake = true; p.lastWrongAt = at
    }
    return {
      ...s,
      log: [...s.log, att].slice(-3000),
      pending: [...s.pending, att.id],
      progress: { ...s.progress, [a.itemId]: p },
      dirty: s.dirty.includes(a.itemId) ? s.dirty : [...s.dirty, a.itemId],
    }
  })
}

export function updateProgress(id: string, patch: Partial<Progress>) {
  setState((s) => ({
    ...s,
    progress: { ...s.progress, [id]: { ...(s.progress[id] ?? {}), ...patch, updatedAt: new Date().toISOString() } },
    dirty: s.dirty.includes(id) ? s.dirty : [...s.dirty, id],
  }))
}

export function setLast(path: string, label: string) {
  setState((s) => ({ ...s, last: { path, label, at: new Date().toISOString() } }))
}

export function updateSettings(patch: Partial<Settings>) {
  setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }))
}

// ───────────────────────── stats ─────────────────────────

export const levelFromXp = (xp: number) => {
  const level = Math.floor(Math.sqrt(Math.max(0, xp) / 60)) + 1
  const base = 60 * (level - 1) ** 2
  const next = 60 * level ** 2
  return { level, into: xp - base, need: next - base }
}

export interface Stats { xp: number; weekXp: number; todayCount: number; streak: number; days: Set<string>; activeToday: boolean }

export function computeStats(s: State): Stats {
  const pendingSet = new Set(s.pending)
  const t = today()
  const ws = weekStart().getTime()
  // signed in: server totals plus answers not uploaded yet; guest: everything on this device
  const counted = s.summary ? s.log.filter((a) => pendingSet.has(a.id)) : s.log
  let xp = s.summary?.xp ?? 0
  let weekXp = s.summary?.week_xp ?? 0
  let todayCount = s.summary && s.lastPull && dayOf(s.lastPull) === t ? s.summary.today : 0
  const days = new Set<string>(s.summary?.days ?? [])
  for (const a of counted) {
    xp += a.xp
    if (new Date(a.at).getTime() >= ws) weekXp += a.xp
    const d = dayOf(a.at)
    if (d === t) todayCount++
    days.add(d)
  }
  let streak = 0
  let cur = days.has(t) ? t : addDays(t, -1)
  while (days.has(cur)) { streak++; cur = addDays(cur, -1) }
  return { xp, weekXp, todayCount, streak, days, activeToday: days.has(t) }
}

export function useStats(): Stats {
  const s = useStore((x) => x)
  return computeStats(s)
}

export function mistakeIds(s: State): string[] {
  return Object.entries(s.progress)
    .filter(([id, p]) => p.mistake && !id.startsWith('card:'))
    .sort((a, b) => (b[1].lastWrongAt ?? '').localeCompare(a[1].lastWrongAt ?? ''))
    .map(([id]) => id)
}

export function dueCardIds(s: State): string[] {
  const t = today()
  return Object.entries(s.progress)
    .filter(([id, p]) => id.startsWith('card:') && p.due && p.due <= t)
    .map(([id]) => id)
}

export function resetLocal() {
  setState(() => ({ ...defaults, settings: state.settings }))
}
