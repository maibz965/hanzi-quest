import type { Syl } from './content'

const MARKS: Record<string, [string, number]> = {
  ā: ['a', 1], á: ['a', 2], ǎ: ['a', 3], à: ['a', 4],
  ē: ['e', 1], é: ['e', 2], ě: ['e', 3], è: ['e', 4],
  ī: ['i', 1], í: ['i', 2], ǐ: ['i', 3], ì: ['i', 4],
  ō: ['o', 1], ó: ['o', 2], ǒ: ['o', 3], ò: ['o', 4],
  ū: ['u', 1], ú: ['u', 2], ǔ: ['u', 3], ù: ['u', 4],
  ǖ: ['v', 1], ǘ: ['v', 2], ǚ: ['v', 3], ǜ: ['v', 4], ü: ['v', 0],
  // breve letters are a common typo for the third tone
  ă: ['a', 3], ĕ: ['e', 3], ĭ: ['i', 3], ŏ: ['o', 3], ŭ: ['u', 3],
}

interface Letter { c: string; mark: number; after: number }

/** Parse what the learner typed: "Nǐmen hǎo", "ni3men hao3", "nv3", "nu:3" all work. */
function parse(input: string): Letter[] {
  const s = input.toLowerCase().normalize('NFC').replace(/u:/g, 'ü')
  const out: Letter[] = []
  for (const ch of s) {
    if (MARKS[ch]) out.push({ c: MARKS[ch][0], mark: MARKS[ch][1], after: 0 })
    else if (/[a-z]/.test(ch)) out.push({ c: ch, mark: 0, after: 0 })
    else if (/[0-5]/.test(ch) && out.length) out[out.length - 1].after = +ch
  }
  return out
}

export interface PinyinResult { ok: boolean; lettersOk: boolean; wrongSyllables: number[] }

/**
 * Check typed pinyin against the expected syllables.
 * Neutral-tone syllables accept any tone; 不 and 一 accept both the dictionary tone and the changed tone.
 */
export function checkPinyin(input: string, syl: Syl[]): PinyinResult {
  const letters = parse(input)
  const typed = letters.map((l) => l.c).join('')
  const expected = syl.map((s) => s.l).join('')
  if (typed !== expected) return { ok: false, lettersOk: false, wrongSyllables: [] }
  const wrong: number[] = []
  let pos = 0
  syl.forEach((s, i) => {
    const seg = letters.slice(pos, pos + s.l.length)
    pos += s.l.length
    if (!s.t.length) return
    const tone = seg.find((x) => x.mark)?.mark || seg[seg.length - 1]?.after || 5
    if (!s.t.includes(tone)) wrong.push(i)
  })
  return { ok: wrong.length === 0, lettersOk: true, wrongSyllables: wrong }
}

const VOWEL_MARK: Record<string, string[]> = {
  a: ['a', 'ā', 'á', 'ǎ', 'à'], e: ['e', 'ē', 'é', 'ě', 'è'], i: ['i', 'ī', 'í', 'ǐ', 'ì'],
  o: ['o', 'ō', 'ó', 'ǒ', 'ò'], u: ['u', 'ū', 'ú', 'ǔ', 'ù'], v: ['ü', 'ǖ', 'ǘ', 'ǚ', 'ǜ'],
}

/** Put a tone mark on a toneless syllable using the standard rules (a/e first, then ou, then the last vowel). */
export function markSyllable(letters: string, tone: number): string {
  const s = letters.replace(/v/g, 'ü')
  if (!tone || tone === 5) return s
  const plain = s.replace(/ü/g, 'v')
  let idx = plain.search(/[ae]/)
  if (idx < 0) idx = plain.indexOf('ou')
  if (idx < 0) {
    for (let i = plain.length - 1; i >= 0; i--) if ('iouv'.includes(plain[i])) { idx = i; break }
  }
  if (idx < 0) return s
  const v = plain[idx]
  return s.slice(0, idx) + VOWEL_MARK[v][tone] + s.slice(idx + 1)
}

/** Add a tone mark to the vowel before the cursor, for the on-screen tone buttons. */
export function applyToneToLastSyllable(text: string, tone: number): string {
  const m = text.match(/([a-zA-Zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]+)$/)
  if (!m) return text
  const word = m[1]
  // strip existing marks
  let plain = ''
  for (const ch of word) plain += MARKS[ch.toLowerCase()] ? (MARKS[ch.toLowerCase()][0] === 'v' ? 'ü' : MARKS[ch.toLowerCase()][0]) : ch
  return text.slice(0, text.length - word.length) + markSyllable(plain.replace(/ü/g, 'v'), tone)
}

/** Make other-tone versions of a word's pinyin for listening distractors (never an accepted tone). */
export function toneVariants(syl: Syl[], count: number): string[] {
  const base = syl.map((s) => ({ l: s.l, t: s.t[0] ?? 5 }))
  const seen = new Set<string>([render(base)])
  const out: string[] = []
  const changeable = syl.map((s, i) => (s.t.length ? i : -1)).filter((i) => i >= 0)
  for (let tries = 0; tries < 80 && out.length < count && changeable.length; tries++) {
    const v = base.map((s) => ({ ...s }))
    const k = changeable[Math.floor(Math.random() * changeable.length)]
    const nt = 1 + Math.floor(Math.random() * 4)
    if (syl[k].t.includes(nt)) continue
    v[k].t = nt
    const r = render(v)
    if (!seen.has(r)) { seen.add(r); out.push(r) }
  }
  return out
}

export function render(syl: { l: string; t: number }[]): string {
  return syl.map((s) => markSyllable(s.l, s.t)).join(' ')
}
