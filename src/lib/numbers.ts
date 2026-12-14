const DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九']
const DIGITS_PY = ['líng', 'yī', 'èr', 'sān', 'sì', 'wǔ', 'liù', 'qī', 'bā', 'jiǔ']

/** 0–99 in Chinese characters: 7 → 七, 10 → 十, 14 → 十四, 40 → 四十, 47 → 四十七. */
export function numberToChinese(n: number): string {
  if (n < 10) return DIGITS[n]
  const tens = Math.floor(n / 10)
  const ones = n % 10
  return (tens === 1 ? '' : DIGITS[tens]) + '十' + (ones ? DIGITS[ones] : '')
}

export function numberToPinyin(n: number): string {
  if (n < 10) return DIGITS_PY[n]
  const tens = Math.floor(n / 10)
  const ones = n % 10
  return [tens === 1 ? '' : DIGITS_PY[tens], 'shí', ones ? DIGITS_PY[ones] : ''].filter(Boolean).join(' ')
}

/** Room and phone numbers are read digit by digit; 1 is often read 幺 (yāo). */
export function digitsToChinese(digits: string, useYao = true): string {
  return [...digits].map((d) => (d === '1' && useYao ? '幺' : DIGITS[+d])).join('')
}

export function digitsToPinyin(digits: string): string {
  return [...digits].map((d) => (d === '1' ? 'yāo' : DIGITS_PY[+d])).join(' ')
}

/** Accept 一 or 幺 for each 1, and 〇 or 零 for 0. */
export function digitAnswers(digits: string): string[] {
  const a = digitsToChinese(digits, true)
  const b = digitsToChinese(digits, false)
  const c = b.replace(/零/g, '〇')
  return [...new Set([a, b, c])]
}

export function explainNumber(n: number): string {
  if (n < 10) return `${n} = ${numberToChinese(n)} (${numberToPinyin(n)})`
  if (n < 20) return `${n} = ${numberToChinese(n)}: 十 + ${n % 10 ? DIGITS[n % 10] : 'nothing'} (${numberToPinyin(n)})`
  return `${n} = ${numberToChinese(n)}: ${DIGITS[Math.floor(n / 10)]} × 十${n % 10 ? ' + ' + DIGITS[n % 10] : ''} (${numberToPinyin(n)})`
}

export const randInt = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1))
