/** Speech recognition (Chrome / Edge). Checks the words you said; it can't grade tones. */

interface RecResult { transcript: string; confidence: number }
interface SR {
  lang: string; interimResults: boolean; maxAlternatives: number; continuous: boolean
  start(): void; stop(): void; abort(): void
  onresult: ((e: { results: ArrayLike<ArrayLike<RecResult>> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}

const Ctor = (window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR })
const SRClass = Ctor.SpeechRecognition ?? Ctor.webkitSpeechRecognition

export const speechSupported = () => !!SRClass

export function listen(onDone: (alternatives: string[], error?: string) => void): () => void {
  if (!SRClass) { onDone([], 'unsupported'); return () => {} }
  const r = new SRClass()
  r.lang = 'zh-CN'
  r.interimResults = false
  r.maxAlternatives = 5
  r.continuous = false
  let finished = false
  r.onresult = (e) => {
    finished = true
    const alts: string[] = []
    const first = e.results[0]
    for (let i = 0; i < first.length; i++) alts.push(first[i].transcript)
    onDone(alts)
  }
  r.onerror = (e) => { if (!finished) { finished = true; onDone([], e.error) } }
  r.onend = () => { if (!finished) { finished = true; onDone([], 'no-speech') } }
  r.start()
  return () => r.abort()
}

type PinyinFn = (s: string, o: object) => string[]
let pinyinFn: PinyinFn | null = null
async function toneless(s: string): Promise<string[]> {
  if (!pinyinFn) pinyinFn = (await import('pinyin-pro')).pinyin as unknown as PinyinFn
  return pinyinFn(s.replace(/[^一-鿿0-9]/g, ''), { type: 'array', toneType: 'none' })
}

/**
 * Score what was heard against the target, by sound (toneless pinyin), so that homophones
 * the recogniser picks (他/她, 在/再) still count. Returns 0–1 and which target syllables matched.
 */
export async function scoreSpeech(target: string, heard: string[]): Promise<{ score: number; matched: boolean[]; best: string }> {
  const t = await toneless(target)
  let best = { score: 0, matched: t.map(() => false), best: heard[0] ?? '' }
  for (const h of heard) {
    const hs = await toneless(h)
    // longest common subsequence alignment
    const dp = Array.from({ length: t.length + 1 }, () => Array(hs.length + 1).fill(0))
    for (let i = 1; i <= t.length; i++) for (let j = 1; j <= hs.length; j++)
      dp[i][j] = t[i - 1] === hs[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1])
    const matched = t.map(() => false)
    let i = t.length, j = hs.length
    while (i > 0 && j > 0) {
      if (t[i - 1] === hs[j - 1]) { matched[i - 1] = true; i--; j-- }
      else if (dp[i - 1][j] >= dp[i][j - 1]) i--
      else j--
    }
    const lcs = dp[t.length][hs.length]
    const score = t.length ? lcs / Math.max(t.length, hs.length) : 0
    if (score > best.score) best = { score, matched, best: h }
  }
  return best
}
