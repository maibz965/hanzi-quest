import raw from '../generated/content.json'

export interface Syl { l: string; t: number[] }
export interface Word { hz: string; py: string; en: string; syl: Syl[] }
export interface PinyinSentence { hz: string; py: string; syl: Syl[] }
export interface FillChar { before: string; after: string; py: string; options: string[]; answer: string }
export interface PinyinOrder { py: string; chars: string; end: string; answers: string[] }
export interface Rearrange { parts: string[]; end: string; answers: string[] }
export interface ChooseWord { bank: string[]; items: { text: string; answer: string }[] }
export interface DialogueLine { sp: string; text: string }
export interface Dialogue { lines: DialogueLine[]; answers: string[]; note?: string }
export interface Lesson {
  id: string; num: number; title: string; titlePy: string; titleEn: string; goals: string[]; rebuilt?: boolean
  words: Word[]; supplementary: Word[]; pinyinSentences: PinyinSentence[]; strokeChars: string[]
  fillChar: FillChar[]; pinyinOrder: PinyinOrder[]; rearrange: Rearrange[]; chooseWord: ChooseWord | null
  dialogues: Dialogue[]
}
export interface Topic { id: string; title: string; titleEn: string; words: Word[] }

const data = raw as unknown as { lessons: Lesson[]; topics: Topic[]; py: Record<string, string>; strokeChars: string[] }

export const lessons = data.lessons
export const topics = data.topics
export const hasStrokes = new Set(data.strokeChars)
export const lessonById = (id: string) => lessons.find((l) => l.id === id)
export const topicById = (id: string) => topics.find((t) => t.id === id)

/** Per-character pinyin for a piece of text, if it was precomputed. */
export function pyFor(text: string): string[] | null {
  const s = data.py[text]
  return s === undefined ? null : s.split(' ')
}

export interface DeckWord extends Word { id: string; source: string; sourceLabel: string }

/** Every word in the course (lesson words, supplementary words, topic words), de-duplicated per source. */
export const allWords: DeckWord[] = [
  ...lessons.flatMap((l) => [
    ...l.words.map((w) => ({ ...w, id: `w:${l.id}:${w.hz}`, source: l.id, sourceLabel: `L${l.num}` })),
    ...l.supplementary.map((w) => ({ ...w, id: `w:${l.id}s:${w.hz}`, source: `${l.id}s`, sourceLabel: `L${l.num}+` })),
  ]),
  ...topics.map((t) => t.words.map((w) => ({ ...w, id: `w:${t.id}:${w.hz}`, source: t.id, sourceLabel: t.titleEn }))).flat(),
]
export const wordById = new Map(allWords.map((w) => [w.id, w]))

export function wordsForSource(source: string): DeckWord[] {
  return allWords.filter((w) => w.source === source)
}

export const HZ_RE = /[一-鿿]/
export const isHz = (c: string) => HZ_RE.test(c)
