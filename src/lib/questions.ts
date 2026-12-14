import {
  allWords, hasStrokes, isHz, lessonById, lessons, pyFor, wordById, wordsForSource,
  type DeckWord, type Dialogue, type Syl,
} from './content'
import { isOpenAnswer, modelAnswer } from './check'
import {
  digitAnswers, digitsToChinese, digitsToPinyin, explainNumber, numberToChinese, randInt,
} from './numbers'
import { render, toneVariants } from './pinyin'

export type Skill =
  | 'meaning' | 'wordPinyin' | 'sentencePinyin' | 'stroke' | 'numbers' | 'completeChar'
  | 'rearrange' | 'chooseWord' | 'dialogue' | 'listening' | 'speaking'

export const SKILLS: Skill[] = [
  'meaning', 'wordPinyin', 'sentencePinyin', 'stroke', 'numbers', 'completeChar',
  'rearrange', 'chooseWord', 'dialogue', 'listening', 'speaking',
]

export type InputMode = 'type' | 'tiles' | 'draw'
export type StrokeMode = 'watch' | 'trace' | 'memory' | 'sequence'

export interface Prompt {
  instr: string // i18n key
  hz?: string // big Chinese text (pinyin can be shown above)
  sub?: string // smaller line under it (English, pinyin hint…)
  dialogue?: Dialogue
  audio?: string // text to read aloud
  hideHz?: boolean // listening: don't show the characters until answered
}

interface Base { id: string; skill: Skill; lesson?: string; prompt: Prompt; explain?: string[] }
export interface McqQ extends Base { kind: 'mcq'; options: string[]; optionsAreHz?: boolean; answer: number }
export interface HanziQ extends Base { kind: 'hanzi'; answers: string[]; model: string; modes: InputMode[]; tiles: string[]; open?: boolean }
export interface PinyinQ extends Base { kind: 'pinyin'; hz: string; syl: Syl[]; model: string }
export interface OrderQ extends Base { kind: 'order'; parts: string[]; end: string; answers: string[]; numbered?: boolean }
export interface StrokeQ extends Base { kind: 'stroke'; char: string; mode: StrokeMode; options?: string[]; answer?: number }
export interface DigitsQ extends Base { kind: 'digits'; answer: string }
export interface SpeakQ extends Base { kind: 'speak'; hz: string; py?: string; en?: string }
export type Question = McqQ | HanziQ | PinyinQ | OrderQ | StrokeQ | DigitsQ | SpeakQ

// ───────────────────────── helpers ─────────────────────────

export function shuffle<T>(a: T[]): T[] {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}
export const sample = <T,>(a: T[], n: number) => shuffle(a).slice(0, n)
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]

const allChars = [...new Set(allWords.flatMap((w) => [...w.hz].filter(isHz)))]

function distractorChars(exclude: string, n: number): string[] {
  return sample(allChars.filter((c) => !exclude.includes(c)), n)
}

function wordPy(w: { syl: Syl[]; py: string }) { return w.py }

function charsFrom(text: string) { return [...text].filter(isHz) }

function canDraw(text: string) {
  const cs = charsFrom(text)
  return cs.length > 0 && cs.length <= 6 && cs.every((c) => hasStrokes.has(c))
}

function lessonOfWord(w: DeckWord) {
  return lessons.some((l) => l.id === w.source || `${l.id}s` === w.source) ? w.source.replace(/s$/, '') : undefined
}

/** Short grammar tips shown after a sentence-order question. */
export function orderTips(sentence: string): string[] {
  const tips: string[] = []
  if (/也都/.test(sentence)) tips.push('tip.yeDou')
  else if (/也|都/.test(sentence)) tips.push('tip.yeDouBeforeVerb')
  if (/吗/.test(sentence)) tips.push('tip.ma')
  if (/不/.test(sentence)) tips.push('tip.bu')
  if (/在.+(工作|学习)/.test(sentence)) tips.push('tip.zai')
  if (/(什么|哪|谁|几|多少|哪儿)/.test(sentence)) tips.push('tip.questionWord')
  if (/的/.test(sentence)) tips.push('tip.de')
  if (/[一两三四五六七八九十几][个口]/.test(sentence)) tips.push('tip.measure')
  return tips.slice(0, 2)
}

// ───────────────────────── generators ─────────────────────────

export function meaningQ(w: DeckWord, pool?: DeckWord[]): McqQ {
  const others = (pool ?? wordsForSource(w.source)).filter((x) => x.en !== w.en && x.hz !== w.hz)
  const fill = others.length >= 3 ? others : allWords.filter((x) => x.en !== w.en && x.hz !== w.hz)
  const wrong = sample(fill, 3)
  const reverse = Math.random() < 0.35
  const opts = shuffle([w, ...wrong])
  return {
    kind: 'mcq', id: `meaning:${w.id}`, skill: 'meaning', lesson: lessonOfWord(w),
    prompt: reverse ? { instr: 'q.pickHanzi', sub: w.en } : { instr: 'q.meaning', hz: w.hz, audio: w.hz },
    options: opts.map((o) => (reverse ? o.hz : o.en)), optionsAreHz: reverse,
    answer: opts.indexOf(w),
    explain: [`${w.hz} · ${wordPy(w)} · ${w.en}`],
  }
}

export function wordPinyinQ(w: DeckWord): PinyinQ {
  return {
    kind: 'pinyin', id: `wpy:${w.id}`, skill: 'wordPinyin', lesson: lessonOfWord(w),
    prompt: { instr: 'q.writePinyin', hz: w.hz, sub: w.en }, hz: w.hz, syl: w.syl, model: w.py,
    explain: [`${w.hz} · ${w.py} · ${w.en}`],
  }
}

export function sentencePinyinQ(lessonId: string, i: number): PinyinQ | null {
  const s = lessonById(lessonId)?.pinyinSentences[i]
  if (!s) return null
  return {
    kind: 'pinyin', id: `spy:${lessonId}:${i}`, skill: 'sentencePinyin', lesson: lessonId,
    prompt: { instr: 'q.writePinyinSentence', hz: s.hz }, hz: s.hz, syl: s.syl, model: s.py,
    explain: [s.py],
  }
}

export function strokeQ(char: string, mode: StrokeMode, lesson?: string): StrokeQ {
  const q: StrokeQ = {
    kind: 'stroke', id: `stroke:${char}:${mode}`, skill: 'stroke', lesson, char, mode,
    prompt: { instr: `q.stroke.${mode}`, audio: char },
  }
  return q
}

export function fillCharQ(lessonId: string, i: number): HanziQ | null {
  const f = lessonById(lessonId)?.fillChar[i]
  if (!f) return null
  const word = f.before + f.answer + f.after
  const w = allWords.find((x) => x.hz === word)
  const wrong = f.options.find((o) => o !== f.answer)
  const wrongPy = wrong ? pyFor(wrong)?.[0] : ''
  return {
    kind: 'hanzi', id: `fill:${lessonId}:${i}`, skill: 'completeChar', lesson: lessonId,
    prompt: { instr: 'q.completeChar', hz: `${f.before}_${f.after}`, sub: `(${f.py})` },
    answers: [f.answer], model: f.answer, tiles: f.options, modes: ['tiles', 'type', 'draw'],
    explain: [
      w ? `${word} · ${w.py} · ${w.en}` : word,
      ...(wrong ? [`${wrong}${wrongPy ? ` (${wrongPy})` : ''} ≠ ${f.answer} (${f.py})`] : []),
    ],
  }
}

/** Exam B2 style: a vocab word with one character missing; write it back. */
export function blankCharQ(w: DeckWord, pos?: number): HanziQ | null {
  const cs = [...w.hz]
  const idxs = cs.map((c, i) => (isHz(c) ? i : -1)).filter((i) => i >= 0)
  if (idxs.length < 2) return null
  const p = pos ?? pick(idxs)
  const ans = cs[p]
  const shown = cs.map((c, i) => (i === p ? '_' : c)).join('')
  const sylIdx = idxs.indexOf(p)
  const s = w.syl[sylIdx]
  const hint = s ? render([{ l: s.l, t: s.t[0] ?? 5 }]) : ''
  return {
    kind: 'hanzi', id: `b2:${w.id}:${p}`, skill: 'completeChar', lesson: lessonOfWord(w),
    prompt: { instr: 'q.completeWord', hz: shown, sub: `(${hint}) · ${w.en}` },
    answers: [ans], model: ans, tiles: shuffle([ans, ...distractorChars(w.hz, 3)]), modes: ['type', 'tiles', 'draw'],
    explain: [`${w.hz} · ${w.py} · ${w.en}`],
  }
}

export function pinyinOrderQ(lessonId: string, i: number): OrderQ | null {
  const p = lessonById(lessonId)?.pinyinOrder[i]
  if (!p) return null
  const parts = charsFrom(p.chars)
  const ans = p.answers[0]
  return {
    kind: 'order', id: `porder:${lessonId}:${i}`, skill: 'rearrange', lesson: lessonId,
    prompt: { instr: 'q.pinyinOrder', sub: p.py }, parts, end: p.end, answers: p.answers,
    explain: [ans + p.end, ...orderTips(ans)],
  }
}

export function rearrangeQ(lessonId: string, i: number, numbered = false): OrderQ | null {
  const r = lessonById(lessonId)?.rearrange[i]
  if (!r) return null
  const parts = r.parts.filter((x) => !/^[，,。？！]$/.test(x))
  return {
    kind: 'order', id: `${numbered ? 'norder' : 'order'}:${lessonId}:${i}`, skill: 'rearrange', lesson: lessonId,
    prompt: { instr: numbered ? 'q.rearrangeNumbered' : 'q.rearrange' }, parts, end: r.end, answers: r.answers, numbered,
    explain: [r.answers[0] + r.end, ...orderTips(r.answers[0])],
  }
}

export function chooseWordQ(lessonId: string, i: number): McqQ | null {
  const cw = lessonById(lessonId)?.chooseWord
  const it = cw?.items[i]
  if (!cw || !it) return null
  const opts = shuffle(cw.bank)
  return {
    kind: 'mcq', id: `choose:${lessonId}:${i}`, skill: 'chooseWord', lesson: lessonId,
    prompt: { instr: 'q.chooseWord', hz: it.text }, options: opts, optionsAreHz: true, answer: opts.indexOf(it.answer),
    explain: [it.text.replace('_', it.answer)],
  }
}

export function dialogueQ(lessonId: string, i: number): HanziQ | null {
  const d = lessonById(lessonId)?.dialogues[i]
  if (!d) return null
  const model = modelAnswer(d.answers)
  const open = isOpenAnswer(d.answers)
  const chars = charsFrom(model)
  const modes: InputMode[] = open ? ['type'] : ['type', 'tiles', ...(canDraw(model) ? (['draw'] as InputMode[]) : [])]
  const others = d.answers.filter((a) => a !== model).map((a) => a.replace(/……/g, '…'))
  return {
    kind: 'hanzi', id: `dlg:${lessonId}:${i}`, skill: 'dialogue', lesson: lessonId,
    prompt: { instr: 'q.dialogue', dialogue: d }, answers: d.answers, model: model.replace(/……/g, '…'), open,
    modes, tiles: shuffle([...chars, ...distractorChars(model, Math.min(3, Math.max(2, Math.round(chars.length / 3))))]),
    explain: [model.replace(/……/g, '…'), ...(others.length ? [`also: ${others.join(' / ')}`] : [])],
  }
}

export function numberQ(type: 'n2c' | 'c2n' | 'room' | 'phone', value?: string): Question {
  if (type === 'n2c' || type === 'c2n') {
    const n = value !== undefined ? +value : randInt(0, 99)
    const zh = numberToChinese(n)
    if (type === 'n2c') {
      const chars = charsFrom(zh)
      return {
        kind: 'hanzi', id: `num:n2c:${n}`, skill: 'numbers', prompt: { instr: 'q.numToChinese', hz: String(n) },
        answers: [zh], model: zh, modes: ['type', 'tiles', 'draw'],
        tiles: shuffle([...chars, ...sample('一二三四五六七八九十'.split('').filter((c) => !chars.includes(c)), 3)]),
        explain: [explainNumber(n)],
      }
    }
    return {
      kind: 'digits', id: `num:c2n:${n}`, skill: 'numbers', prompt: { instr: 'q.chineseToNum', hz: zh, audio: zh },
      answer: String(n), explain: [explainNumber(n)],
    }
  }
  const digits = value ?? (type === 'room' ? `${randInt(1, 9)}${randInt(0, 2)}${randInt(0, 9)}` : `${randInt(6, 9)}${Array.from({ length: 7 }, () => randInt(0, 9)).join('')}`)
  if (type === 'room') {
    const answers = digitAnswers(digits)
    return {
      kind: 'hanzi', id: `num:room:${digits}`, skill: 'numbers',
      prompt: { instr: 'q.roomNumber', hz: digits, sub: '房间号' },
      answers, model: answers[0], modes: ['type', 'tiles'],
      tiles: shuffle([...charsFrom(answers[0]), ...sample('零二三四五六七八九幺'.split('').filter((c) => !answers[0].includes(c)), 2)]),
      explain: [`${digits} → ${digitsToChinese(digits)} (${digitsToPinyin(digits)})`, 'tip.yao'],
    }
  }
  return {
    kind: 'digits', id: `num:phone:${digits}`, skill: 'numbers',
    prompt: { instr: 'q.phoneNumber', hz: digitsToChinese(digits), audio: digitsToChinese(digits) },
    answer: digits, explain: [`${digitsToChinese(digits)} → ${digits}`, 'tip.yao'],
  }
}

export function listeningQ(w: DeckWord): McqQ {
  const fmt = (x: string) => x.toLowerCase().replace(/[\s']/g, '')
  const correct = fmt(w.py)
  const variants = toneVariants(w.syl, 2).map(fmt)
  const other = sample(allWords.filter((x) => x.hz.length === w.hz.length && x.hz !== w.hz), 3).map((x) => fmt(x.py))
  const opts = shuffle([...new Set([correct, ...variants, ...other])].slice(0, 4))
  return {
    kind: 'mcq', id: `listen:${w.id}`, skill: 'listening', lesson: lessonOfWord(w),
    prompt: { instr: 'q.listen', hz: w.hz, audio: w.hz, hideHz: true }, options: opts, answer: opts.indexOf(correct),
    explain: [`${w.hz} · ${w.py} · ${w.en}`],
  }
}

export function speakWordQ(w: DeckWord): SpeakQ {
  return { kind: 'speak', id: `speak:w:${w.id}`, skill: 'speaking', lesson: lessonOfWord(w), prompt: { instr: 'q.speak', audio: w.hz }, hz: w.hz, py: w.py, en: w.en }
}

export function speakSentenceQ(lessonId: string, i: number): SpeakQ | null {
  const l = lessonById(lessonId)
  const s = l?.pinyinSentences[i]
  if (s) return { kind: 'speak', id: `speak:s:${lessonId}:${i}`, skill: 'speaking', lesson: lessonId, prompt: { instr: 'q.speak', audio: s.hz }, hz: s.hz, py: s.py }
  // fall back to dialogue model answers / rearrange sentences
  const extra = l ? [...l.rearrange.map((r) => r.answers[0] + r.end), ...l.pinyinOrder.map((p) => p.answers[0] + p.end)] : []
  const k = i - (l?.pinyinSentences.length ?? 0)
  const hz = extra[k]
  if (!hz) return null
  const po = l?.pinyinOrder.find((p) => p.answers[0] + p.end === hz)
  return { kind: 'speak', id: `speak:s:${lessonId}:${i}`, skill: 'speaking', lesson: lessonId, prompt: { instr: 'q.speak', audio: hz }, hz, py: po?.py }
}

// ───────────────────────── rebuilding a question from its id (for mistakes review) ─────────────────────────

export function questionFromId(id: string): Question | null {
  const [type, ...rest] = id.split(':')
  const word = () => wordById.get(rest.slice(0, 3).join(':'))
  switch (type) {
    case 'meaning': { const w = word(); return w ? meaningQ(w) : null }
    case 'wpy': { const w = word(); return w ? wordPinyinQ(w) : null }
    case 'listen': { const w = word(); return w ? listeningQ(w) : null }
    case 'b2': { const w = word(); return w ? blankCharQ(w, +rest[3]) : null }
    case 'spy': return sentencePinyinQ(rest[0], +rest[1])
    case 'stroke': return strokeQ(rest[0], rest[1] as StrokeMode)
    case 'fill': return fillCharQ(rest[0], +rest[1])
    case 'porder': return pinyinOrderQ(rest[0], +rest[1])
    case 'order': return rearrangeQ(rest[0], +rest[1])
    case 'norder': return rearrangeQ(rest[0], +rest[1], true)
    case 'choose': return chooseWordQ(rest[0], +rest[1])
    case 'dlg': return dialogueQ(rest[0], +rest[1])
    case 'num': return numberQ(rest[0] as 'n2c', rest[1])
    case 'speak': {
      if (rest[0] === 'w') { const w = wordById.get(rest.slice(1, 4).join(':')); return w ? speakWordQ(w) : null }
      return speakSentenceQ(rest[1], +rest[2])
    }
  }
  return null
}

// ───────────────────────── building rounds ─────────────────────────

/** Words for a source: a lesson id (l1…l6, with its supplementary words), a topic id, or "all". */
function sourceWords(source: string): DeckWord[] {
  if (source === 'all') return allWords
  if (lessonById(source)) return [...wordsForSource(source), ...wordsForSource(`${source}s`)]
  return wordsForSource(source)
}

function strokeCharsFor(source: string): string[] {
  const l = lessonById(source)
  const base = l ? l.strokeChars : source === 'all' ? lessons.flatMap((x) => x.strokeChars) : []
  const fromWords = sourceWords(source).flatMap((w) => charsFrom(w.hz))
  return [...new Set([...base, ...fromWords])].filter((c) => hasStrokes.has(c))
}

const lessonIds = (source: string) => (source === 'all' ? lessons.map((l) => l.id) : lessonById(source) ? [source] : [])

/** All candidate questions for one skill from one source. */
export function questionsFor(skill: Skill, source: string): Question[] {
  const words = sourceWords(source)
  const L = lessonIds(source)
  const out: (Question | null)[] = []
  switch (skill) {
    case 'meaning': out.push(...words.map((w) => meaningQ(w, words))); break
    case 'wordPinyin': out.push(...words.map(wordPinyinQ)); break
    case 'listening': out.push(...words.map(listeningQ)); break
    case 'sentencePinyin': for (const id of L) lessonById(id)!.pinyinSentences.forEach((_, i) => out.push(sentencePinyinQ(id, i))); break
    case 'stroke': {
      const base = lessonById(source)?.strokeChars ?? []
      const chars = strokeCharsFor(source)
      const prio = [...base.filter((c) => hasStrokes.has(c)), ...shuffle(chars.filter((c) => !base.includes(c)))]
      const modes: StrokeMode[] = ['trace', 'memory', 'sequence', 'watch']
      out.push(...prio.slice(0, 30).map((c, i) => strokeQ(c, modes[i % modes.length], L[0])))
      break
    }
    case 'completeChar':
      for (const id of L) lessonById(id)!.fillChar.forEach((_, i) => out.push(fillCharQ(id, i)))
      out.push(...words.filter((w) => charsFrom(w.hz).length >= 2).map((w) => blankCharQ(w)))
      break
    case 'rearrange':
      for (const id of L) {
        lessonById(id)!.rearrange.forEach((_, i) => out.push(rearrangeQ(id, i)))
        lessonById(id)!.pinyinOrder.forEach((_, i) => out.push(pinyinOrderQ(id, i)))
      }
      break
    case 'chooseWord': for (const id of L) lessonById(id)!.chooseWord?.items.forEach((_, i) => out.push(chooseWordQ(id, i))); break
    case 'dialogue': for (const id of L) lessonById(id)!.dialogues.forEach((_, i) => out.push(dialogueQ(id, i))); break
    case 'numbers':
      for (let i = 0; i < 12; i++) out.push(numberQ(pick(['n2c', 'n2c', 'c2n', 'c2n', 'room', 'phone'] as const)))
      break
    case 'speaking': {
      out.push(...words.map(speakWordQ))
      for (const id of L) {
        const l = lessonById(id)!
        const n = l.pinyinSentences.length + l.rearrange.length + l.pinyinOrder.length
        for (let i = 0; i < n; i++) out.push(speakSentenceQ(id, i))
      }
      break
    }
  }
  return out.filter((q): q is Question => !!q)
}

/** Which skills have content for a source. */
export function skillsFor(source: string): Skill[] {
  return SKILLS.filter((s) => questionsFor(s, source).length > 0)
}

export function buildRound(skills: Skill[], source: string, size: number): Question[] {
  const pools = skills.map((s) => shuffle(questionsFor(s, source))).filter((p) => p.length)
  const out: Question[] = []
  let i = 0
  while (out.length < size && pools.some((p) => p.length)) {
    const p = pools[i % pools.length]
    const q = p.pop()
    if (q && !out.some((x) => x.id === q.id)) out.push(q)
    i++
  }
  return out
}

/** Workbook-style sections for a lesson page. */
export interface Section { key: string; label: string; skills: Skill[]; source: string; count: number }
export function lessonSections(lessonId: string): Section[] {
  const l = lessonById(lessonId)
  if (!l) return []
  const secs: Section[] = [
    { key: 'A', label: 'sec.words', skills: ['meaning', 'wordPinyin'], source: lessonId, count: l.words.length },
    { key: 'B', label: 'sec.pinyin', skills: ['sentencePinyin'], source: lessonId, count: l.pinyinSentences.length },
    { key: 'C', label: 'sec.stroke', skills: ['stroke'], source: lessonId, count: l.strokeChars.length },
    { key: 'D', label: 'sec.completeChar', skills: ['completeChar'], source: lessonId, count: l.fillChar.length + l.words.filter((w) => w.hz.length > 1).length },
    { key: 'E', label: 'sec.rearrange', skills: ['rearrange'], source: lessonId, count: l.rearrange.length + l.pinyinOrder.length },
    { key: 'F', label: 'sec.chooseWord', skills: ['chooseWord'], source: lessonId, count: l.chooseWord?.items.length ?? 0 },
    { key: 'G', label: 'sec.dialogue', skills: ['dialogue'], source: lessonId, count: l.dialogues.length },
    { key: 'H', label: 'sec.listening', skills: ['listening'], source: lessonId, count: l.words.length },
    { key: 'I', label: 'sec.speaking', skills: ['speaking'], source: lessonId, count: l.words.length },
  ]
  return secs.filter((s) => s.count > 0)
}

/** Mock test in the exam's order: A strokes, B1 numbers, B2 missing character, C sentence order, D dialogues. */
export interface MockSection { key: 'A' | 'B1' | 'B2' | 'C' | 'D'; questions: Question[] }
export function buildMock(lessonList: string[]): MockSection[] {
  const ls = lessonList.length ? lessonList : lessons.map((l) => l.id)
  const words = ls.flatMap((id) => wordsForSource(id))
  // section A uses the workbook's stroke-order characters first, then other characters from the lesson words
  const workbookChars = shuffle([...new Set(ls.flatMap((id) => lessonById(id)!.strokeChars))].filter((c) => hasStrokes.has(c)))
  const wordChars = shuffle([...new Set(words.flatMap((w) => charsFrom(w.hz)))].filter((c) => hasStrokes.has(c) && !workbookChars.includes(c)))
  const strokeChars = [...workbookChars, ...wordChars].slice(0, 4)
  const b2 = sample(words.filter((w) => charsFrom(w.hz).length >= 2), 6).map((w) => blankCharQ(w)).filter(Boolean) as Question[]
  const orders = shuffle(ls.flatMap((id) => lessonById(id)!.rearrange.map((_, i) => rearrangeQ(id, i, true)))).slice(0, 5).filter(Boolean) as Question[]
  const dlg = shuffle(ls.flatMap((id) => lessonById(id)!.dialogues.map((_, i) => dialogueQ(id, i)))).slice(0, 6).filter(Boolean) as Question[]
  const nums: Question[] = [numberQ('n2c'), numberQ('n2c'), numberQ('n2c'), numberQ('c2n'), numberQ('c2n'), numberQ('room')]
  return [
    { key: 'A', questions: strokeChars.map((c) => strokeQ(c, 'memory')) },
    { key: 'B1', questions: nums },
    { key: 'B2', questions: b2 },
    { key: 'C', questions: orders },
    { key: 'D', questions: dlg },
  ]
}
