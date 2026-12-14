import { getState } from './store'

// ───────────────────────── sound effects (made with Web Audio, no files) ─────────────────────────

let ctx: AudioContext | null = null
function ac() {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.18) {
  const c = ac()
  if (!c) return
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  o.frequency.value = freq
  g.gain.setValueAtTime(0, c.currentTime + start)
  g.gain.linearRampToValueAtTime(vol, c.currentTime + start + 0.01)
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + start + dur)
  o.connect(g).connect(c.destination)
  o.start(c.currentTime + start)
  o.stop(c.currentTime + start + dur + 0.05)
}

const on = () => getState().settings.sound

export const sfx = {
  correct() { if (!on()) return; tone(880, 0, 0.12, 'triangle'); tone(1320, 0.09, 0.22, 'triangle') },
  wrong() { if (!on()) return; tone(196, 0, 0.18, 'sawtooth', 0.08); tone(147, 0.12, 0.28, 'sawtooth', 0.08) },
  tap() { if (!on()) return; tone(660, 0, 0.05, 'sine', 0.06) },
  combo(n: number) { if (!on()) return; tone(660 + n * 40, 0, 0.1, 'triangle', 0.12) },
  heart() { if (!on()) return; tone(523, 0, 0.1); tone(784, 0.08, 0.18) },
  finish() {
    if (!on()) return
    ;[523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.15))
  },
  levelUp() {
    if (!on()) return
    ;[523, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.09, 0.35, 'square', 0.07))
  },
}

// ───────────────────────── Chinese text-to-speech (browser voice) ─────────────────────────

let voice: SpeechSynthesisVoice | null = null
function pickVoice() {
  if (!('speechSynthesis' in window)) return
  const vs = speechSynthesis.getVoices()
  voice =
    vs.find((v) => /zh[-_]CN/i.test(v.lang) && /(xiaoxiao|yunxi|google|natural|tingting)/i.test(v.name)) ??
    vs.find((v) => /zh[-_]CN/i.test(v.lang)) ??
    vs.find((v) => /^zh/i.test(v.lang)) ??
    null
}
if ('speechSynthesis' in window) {
  pickVoice()
  speechSynthesis.onvoiceschanged = pickVoice
}

export const ttsAvailable = () => 'speechSynthesis' in window
export const hasChineseVoice = () => !!voice

/**
 * Read Chinese aloud. Later this can play pre-made MP3s instead:
 * put files in /public/audio/<text>.mp3 and set USE_AUDIO_FILES = true.
 */
const USE_AUDIO_FILES = false
export function speak(text: string, rate = 0.85) {
  const clean = text.replace(/[_{}]/g, '')
  if (USE_AUDIO_FILES) {
    const a = new Audio(`/audio/${encodeURIComponent(clean)}.mp3`)
    a.play().catch(() => speakTts(clean, rate))
    return
  }
  speakTts(clean, rate)
}
function speakTts(text: string, rate: number) {
  if (!('speechSynthesis' in window)) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'zh-CN'
  if (voice) u.voice = voice
  u.rate = rate
  speechSynthesis.speak(u)
}
