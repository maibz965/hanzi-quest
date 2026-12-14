import { lessons, topics } from './content'
import { questionsFor, SKILLS, type Skill } from './questions'
import type { State } from './store'

// Stable question ids per source and skill (numbers are random, so they are left out).
const idCache = new Map<string, string[]>()
export function idsFor(source: string, skill?: Skill): string[] {
  const key = `${source}|${skill ?? '*'}`
  if (!idCache.has(key)) {
    const skills = skill ? [skill] : SKILLS.filter((s) => s !== 'numbers')
    idCache.set(key, [...new Set(skills.flatMap((s) => questionsFor(s, source).map((q) => q.id)))])
  }
  return idCache.get(key)!
}

/** Share of a source's questions answered right at least once and not currently a mistake. */
export function mastery(s: State, source: string, skill?: Skill): number {
  const ids = idsFor(source, skill)
  if (!ids.length) return 0
  let done = 0
  for (const id of ids) {
    const p = s.progress[id]
    if (p && (p.streakRight ?? 0) > 0 && !p.mistake) done++
  }
  return done / ids.length
}

export const sources = [
  ...lessons.map((l) => ({ id: l.id, label: `L${l.num} ${l.title}`, short: `L${l.num}` })),
  ...topics.map((t) => ({ id: t.id, label: `${t.title} ${t.titleEn}`, short: t.titleEn })),
]
