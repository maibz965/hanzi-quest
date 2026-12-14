import { Fragment, type ReactNode } from 'react'
import { isHz, pyFor, type Dialogue } from '../lib/content'
import { useStore } from '../lib/store'
import { speak } from '../lib/audio'

/** Chinese text with optional pinyin above each character. */
export function Hz({ text, py, className = '', force }: { text: string; py?: boolean; className?: string; force?: boolean }) {
  const show = useStore((s) => s.settings.showPinyin)
  const want = force ?? (py ?? show)
  const p = want ? pyFor(text) : null
  if (!p) return <span className={`hz ${className}`} lang="zh-CN">{text}</span>
  return (
    <span className={`hz ${className}`} lang="zh-CN">
      {[...text].map((c, i) =>
        isHz(c) && p[i] ? (
          <ruby key={i}>{c}<rt>{p[i]}</rt></ruby>
        ) : (
          <Fragment key={i}>{c}</Fragment>
        ),
      )}
    </span>
  )
}

/** A line of text where "_" is the blank and "{…}" is another blank already filled in. */
export function BlankText({ text, blank, py }: { text: string; blank: ReactNode; py?: boolean }) {
  const parts: ReactNode[] = []
  const re = /(_|\{[^}]*\})/g
  let last = 0
  let m: RegExpExecArray | null
  let k = 0
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(<Hz key={k++} text={text.slice(last, m.index)} py={py} />)
    if (m[0] === '_') parts.push(<Fragment key={k++}>{blank}</Fragment>)
    else parts.push(<span key={k++} className="filled"><Hz text={m[0].slice(1, -1)} py={py} /></span>)
    last = m.index + m[0].length
  }
  if (last < text.length) parts.push(<Hz key={k++} text={text.slice(last)} py={py} />)
  return <>{parts}</>
}

export function DialogueView({ d, blank }: { d: Dialogue; blank: ReactNode }) {
  return (
    <div className="dialogue">
      {d.lines.map((ln, i) => {
        const speakable = !ln.text.includes('_')
        return (
          <div key={i} className={`bubble-row ${ln.sp.startsWith('A') ? 'left' : 'right'}`}>
            <span className="speaker">{ln.sp}</span>
            <div className={`bubble ${ln.text.includes('_') ? 'has-blank' : ''}`}>
              <BlankText text={ln.text} blank={blank} />
              {speakable && (
                <button className="mini-audio" onClick={() => speak(ln.text)} aria-label="Play">🔊</button>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function AudioButton({ text, big }: { text: string; big?: boolean }) {
  return (
    <button className={`audio-btn ${big ? 'big' : ''}`} onClick={() => speak(text)} aria-label="Play audio">
      <svg viewBox="0 0 24 24" width={big ? 34 : 20} height={big ? 34 : 20} aria-hidden>
        <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
        <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
    </button>
  )
}
