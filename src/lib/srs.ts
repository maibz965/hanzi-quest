import { today, updateProgress, type Progress } from './store'

export type Rating = 0 | 1 | 2 | 3 // again, hard, good, easy

function addDays(n: number) {
  const d = new Date(); d.setDate(d.getDate() + n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** SM-2 style scheduling. Returns the interval in days, for showing on the buttons. */
export function nextInterval(p: Progress | undefined, r: Rating): number {
  const reps = p?.reps ?? 0
  const ease = p?.ease ?? 2.5
  const interval = p?.interval ?? 0
  if (r === 0) return 0
  if (reps === 0) return r === 1 ? 1 : r === 2 ? 1 : 3
  if (reps === 1) return r === 1 ? 2 : r === 2 ? 3 : 6
  const mult = r === 1 ? 1.2 : r === 2 ? ease : ease * 1.3
  return Math.max(interval + 1, Math.round(interval * mult))
}

export function rate(id: string, p: Progress | undefined, r: Rating) {
  const ease = Math.max(1.3, (p?.ease ?? 2.5) + [-0.2, -0.15, 0, 0.15][r])
  const interval = nextInterval(p, r)
  updateProgress(id, {
    ease,
    interval,
    reps: r === 0 ? 0 : (p?.reps ?? 0) + 1,
    lapses: (p?.lapses ?? 0) + (r === 0 ? 1 : 0),
    due: r === 0 ? today() : addDays(interval),
  })
}
