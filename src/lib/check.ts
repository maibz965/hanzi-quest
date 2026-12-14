/** Answer checking for Chinese text: ignores punctuation, spaces and full-width/half-width differences. */

const PUNCT = /[|\s，,。.？?！!、；;：:“”"'‘’（）()《》<>·…~—-]/g

export function normalize(s: string): string {
  return s
    .normalize('NFKC') // full-width digits/letters → half-width
    .replace(/……/g, '')
    .replace(PUNCT, '')
    .toLowerCase()
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** An answer written with …… accepts anything in that spot, e.g. 我是……人 accepts 我是马来西亚人. */
function toMatcher(answer: string): (x: string) => boolean {
  if (!answer.includes('……')) {
    const n = normalize(answer)
    return (x) => x === n
  }
  const parts = answer.split('……').map((p) => escapeRe(normalize(p)))
  const re = new RegExp('^' + parts.join('(.+)') + '$')
  return (x) => re.test(x)
}

export function matchesAny(input: string, answers: string[]): boolean {
  const x = normalize(input)
  if (!x) return false
  return answers.some((a) => toMatcher(a)(x))
}

/** A concrete answer to show (or to build tiles from): the first one with no open …… part. */
export function modelAnswer(answers: string[]): string {
  return answers.find((a) => !a.includes('……')) ?? answers[0]
}

export const isOpenAnswer = (answers: string[]) => answers.every((a) => a.includes('……'))
