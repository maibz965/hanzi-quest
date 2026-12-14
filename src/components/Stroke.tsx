import { useEffect, useRef, useState } from 'react'
import HanziWriter from 'hanzi-writer'

export interface CharData { strokes: string[]; medians: number[][][] }
const cache = new Map<string, Promise<CharData>>()

let bundle: Promise<Record<string, CharData>> | null = null
export function loadChar(c: string): Promise<CharData> {
  if (import.meta.env.MODE === 'artifact') {
    bundle ??= fetch('strokes-all.json').then((r) => r.json())
    return bundle.then((b) => { if (!b[c]) throw new Error('no stroke data'); return b[c] })
  }
  if (!cache.has(c)) {
    cache.set(c, fetch(`/strokes/${encodeURIComponent(c)}.json`).then((r) => {
      if (!r.ok) throw new Error('no stroke data')
      return r.json()
    }))
  }
  return cache.get(c)!
}

const COLORS = {
  strokeColor: '#fbecd2',
  outlineColor: 'rgba(255, 236, 210, 0.16)',
  drawingColor: '#ffc145',
  highlightColor: '#ff6b4a',
  radicalColor: '#fbecd2',
}

/** 田字格 practice grid drawn behind the character. */
export function Grid({ size }: { size: number }) {
  return (
    <svg className="tianzige" width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      <rect x="1" y="1" width="98" height="98" rx="4" fill="none" stroke="#e5383b" strokeWidth="1.6" />
      <line x1="50" y1="2" x2="50" y2="98" stroke="#e5383b" strokeWidth="0.8" strokeDasharray="3 3" opacity="0.7" />
      <line x1="2" y1="50" x2="98" y2="50" stroke="#e5383b" strokeWidth="0.8" strokeDasharray="3 3" opacity="0.7" />
    </svg>
  )
}

export type WriterMode = 'animate' | 'trace' | 'memory' | 'static'

/**
 * One character in a 田字格 grid. "trace" shows a faded outline to draw over, "memory" a blank box
 * (hint after 2 wrong strokes), "animate" plays the stroke order on a loop.
 */
export function StrokeWriter({
  char, mode, size = 260, onDone, replayKey = 0,
}: {
  char: string; mode: WriterMode; size?: number; replayKey?: number
  onDone?: (r: { mistakes: number; strokes: number }) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const writerRef = useRef<HanziWriter | null>(null)
  const [failed, setFailed] = useState(false)
  const doneRef = useRef(onDone)
  doneRef.current = onDone

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.innerHTML = ''
    setFailed(false)
    const w = HanziWriter.create(el, char, {
      width: size, height: size, padding: size * 0.06,
      showCharacter: mode === 'static',
      showOutline: mode === 'trace' || mode === 'animate',
      strokeAnimationSpeed: 1.1, delayBetweenStrokes: 220, delayBetweenLoops: 1400,
      drawingWidth: Math.max(14, size / 14), showHintAfterMisses: mode === 'trace' ? 1 : 2,
      highlightOnComplete: true, leniency: 1.1,
      charDataLoader: (c, onLoad, onError) => { loadChar(c).then(onLoad).catch((e) => { setFailed(true); onError(e) }) },
      ...COLORS,
    })
    writerRef.current = w
    let cancelled = false
    if (mode === 'animate') w.loopCharacterAnimation()
    if (mode === 'trace' || mode === 'memory') {
      loadChar(char).then((d) => {
        if (cancelled) return
        w.quiz({
          onComplete: (s) => doneRef.current?.({ mistakes: s.totalMistakes, strokes: d.strokes.length }),
        })
      }).catch(() => {})
    }
    return () => {
      cancelled = true
      try { w.cancelQuiz(); w.pauseAnimation() } catch { /* already gone */ }
      el.innerHTML = ''
    }
  }, [char, mode, size, replayKey])

  return (
    <div className="writer" style={{ width: size, height: size }}>
      <Grid size={size} />
      <div ref={ref} className="writer-canvas" />
      {failed && <div className="writer-fail">{char}</div>}
    </div>
  )
}

/** The character after its first `n` strokes, drawn from the stroke data. */
export function StageSvg({ data, n, size = 72, highlightLast = true }: { data: CharData; n: number; size?: number; highlightLast?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 1024 1024" className="stage">
      <rect x="8" y="8" width="1008" height="1008" rx="40" fill="none" stroke="#e5383b" strokeWidth="14" opacity="0.7" />
      <line x1="512" y1="16" x2="512" y2="1008" stroke="#e5383b" strokeWidth="6" strokeDasharray="30 30" opacity="0.4" />
      <line x1="16" y1="512" x2="1008" y2="512" stroke="#e5383b" strokeWidth="6" strokeDasharray="30 30" opacity="0.4" />
      <g transform="translate(0, 900) scale(1, -1)">
        {data.strokes.slice(0, n).map((d, i) => (
          <path key={i} d={d} fill={highlightLast && i === n - 1 ? '#ffc145' : '#fbecd2'} />
        ))}
      </g>
    </svg>
  )
}

export function useCharData(char: string) {
  const [data, setData] = useState<CharData | null>(null)
  useEffect(() => {
    let alive = true
    setData(null)
    loadChar(char).then((d) => alive && setData(d)).catch(() => {})
    return () => { alive = false }
  }, [char])
  return data
}
