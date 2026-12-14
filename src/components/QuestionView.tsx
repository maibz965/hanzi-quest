import { useEffect, useMemo, useRef, useState } from 'react'
import type { DigitsQ, HanziQ, InputMode, McqQ, OrderQ, PinyinQ, Question, SpeakQ, StrokeQ } from '../lib/questions'
import { shuffle } from '../lib/questions'
import { hasStrokes, isHz } from '../lib/content'
import { applyToneToLastSyllable, checkPinyin } from '../lib/pinyin'
import { matchesAny } from '../lib/check'
import { speak } from '../lib/audio'
import { listen, scoreSpeech, speechSupported } from '../lib/speech'
import { updateSettings, useStore } from '../lib/store'
import { useT } from '../lib/i18n'
import { AudioButton, DialogueView, Hz } from './Hz'
import { StageSvg, StrokeWriter, useCharData } from './Stroke'
import { sfx } from '../lib/audio'

export interface AnswerState { value: string; correct?: boolean; auto?: boolean }

export function evaluate(q: Question, a: AnswerState | null): boolean {
  if (!a) return false
  if (a.correct !== undefined) return a.correct
  switch (q.kind) {
    case 'mcq': return +a.value === q.answer
    case 'hanzi': return matchesAny(a.value, q.answers)
    case 'pinyin': return checkPinyin(a.value, q.syl).ok
    case 'order': return matchesAny(a.value, q.answers)
    case 'digits': return a.value.replace(/\D/g, '') === q.answer
    default: return false
  }
}

/** Text to show as "your answer" in feedback and mock review. */
export function describeAnswer(q: Question, a: AnswerState | null): string {
  if (!a || !a.value) return '—'
  if (q.kind === 'mcq') return q.options[+a.value] ?? '—'
  if (q.kind === 'order' && q.numbered) {
    return a.value.split('|').map((p) => q.parts.indexOf(p) + 1).join(' – ')
  }
  if (q.kind === 'order') return a.value.split('|').join('')
  return a.value
}

/** The correct answer, as shown after checking. */
export function correctAnswer(q: Question): string {
  switch (q.kind) {
    case 'mcq': return q.options[q.answer]
    case 'hanzi': return q.model
    case 'pinyin': return q.model
    case 'order': {
      const ans = q.answers[0]
      if (!q.numbered) return ans + q.end
      // the order of numbers that builds the sentence
      const nums: number[] = []
      let rest = ans
      const used = new Set<number>()
      while (rest.length) {
        const i = q.parts.findIndex((p, k) => !used.has(k) && rest.startsWith(p))
        if (i < 0) break
        used.add(i); nums.push(i + 1); rest = rest.slice(q.parts[i].length)
      }
      return `${nums.join(' – ')}  (${ans}${q.end})`
    }
    case 'digits': return q.answer
    case 'stroke': return q.char
    case 'speak': return q.hz
  }
}

interface Props {
  q: Question
  locked: boolean // after checking
  hints: number
  onAnswer: (a: AnswerState | null) => void
  mock?: boolean
}

export function QuestionView(props: Props) {
  const { q } = props
  const t = useT()
  return (
    <div className="question" key={q.id}>
      <div className="instr">{t(q.prompt.instr)}</div>
      {q.kind === 'mcq' && <McqView {...props} q={q} />}
      {q.kind === 'hanzi' && <HanziView {...props} q={q} />}
      {q.kind === 'pinyin' && <PinyinView {...props} q={q} />}
      {q.kind === 'order' && <OrderView {...props} q={q} />}
      {q.kind === 'stroke' && <StrokeView {...props} q={q} />}
      {q.kind === 'digits' && <DigitsView {...props} q={q} />}
      {q.kind === 'speak' && <SpeakView {...props} q={q} />}
    </div>
  )
}

function PromptHz({ q, revealed }: { q: Question; revealed?: boolean }) {
  const p = q.prompt
  if (!p.hz && !p.sub && !p.audio) return null
  return (
    <div className="prompt">
      {p.audio && (p.hideHz || !p.hz) && !revealed && <AudioButton text={p.audio} big />}
      {p.hz && (!p.hideHz || revealed) && (
        <div className="prompt-hz">
          <Hz text={p.hz.replace('_', '＿')} py={p.hideHz ? true : undefined} />
          {p.audio && <AudioButton text={p.audio} />}
        </div>
      )}
      {p.sub && <div className="prompt-sub">{p.sub}</div>}
    </div>
  )
}

// ───────────────────────── multiple choice ─────────────────────────

function McqView({ q, locked, hints, onAnswer }: Props & { q: McqQ }) {
  const [sel, setSel] = useState<number | null>(null)
  const hidden = useMemo(() => {
    const wrong = shuffle(q.options.map((_, i) => i).filter((i) => i !== q.answer))
    return new Set(wrong.slice(0, Math.min(hints, wrong.length - 1)))
  }, [hints, q])
  useEffect(() => {
    if (q.prompt.audio && q.prompt.hideHz) setTimeout(() => speak(q.prompt.audio!), 250)
  }, [q])
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (locked || (e.target as HTMLElement)?.tagName === 'INPUT') return
      const n = +e.key
      if (n >= 1 && n <= q.options.length && !hidden.has(n - 1)) { setSel(n - 1); onAnswer({ value: String(n - 1) }) }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [q, locked, hidden, onAnswer])
  return (
    <>
      <PromptHz q={q} revealed={locked} />
      <div className={`options ${q.optionsAreHz ? 'hz-options' : ''}`}>
        {q.options.map((o, i) => (
          <button
            key={i}
            className={`option ${sel === i ? 'selected' : ''} ${locked && i === q.answer ? 'right' : ''} ${locked && sel === i && i !== q.answer ? 'wrong' : ''}`}
            disabled={locked || hidden.has(i)}
            style={hidden.has(i) ? { visibility: 'hidden' } : undefined}
            onClick={() => { sfx.tap(); setSel(i); onAnswer({ value: String(i) }) }}
          >
            <span className="kbd">{i + 1}</span>
            {q.optionsAreHz ? <Hz text={o} py={false} /> : <span>{o}</span>}
          </button>
        ))}
      </div>
    </>
  )
}

// ───────────────────────── Chinese answers: type / tap / write ─────────────────────────

function ModeTabs({ modes, mode, setMode }: { modes: InputMode[]; mode: InputMode; setMode: (m: InputMode) => void }) {
  const t = useT()
  if (modes.length < 2) return null
  const icon = { type: '⌨️', tiles: '👆', draw: '✍️' }
  return (
    <div className="mode-tabs" role="tablist">
      {modes.map((m) => (
        <button key={m} role="tab" aria-selected={m === mode} className={m === mode ? 'on' : ''}
          onClick={() => { setMode(m); updateSettings({ inputMode: m }) }}>
          <span aria-hidden>{icon[m]}</span> {t(`input.${m}`)}
        </button>
      ))}
    </div>
  )
}

function HanziView({ q, locked, hints, onAnswer }: Props & { q: HanziQ }) {
  const t = useT()
  const pref = useStore((s) => s.settings.inputMode)
  const [mode, setMode] = useState<InputMode>(q.modes.includes(pref) ? pref : q.modes[0])
  const [text, setText] = useState('')
  const [built, setBuilt] = useState<number[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  const single = [...q.model].filter(isHz).length === 1 && q.tiles.every((x) => x.length === 1) && q.tiles.length <= 4

  useEffect(() => { setText(''); setBuilt([]); onAnswer(null) }, [mode]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (mode === 'type' && !locked) inputRef.current?.focus() }, [mode, locked])

  // hint: reveal the start of the model answer
  const hintText = hints > 0 ? [...q.model].slice(0, hints).join('') : ''
  useEffect(() => {
    if (!hints) return
    if (mode === 'type') { setText(hintText); onAnswer({ value: hintText }) }
    if (mode === 'tiles' && !single) {
      const next: number[] = []
      const used = new Set<number>()
      for (const ch of [...q.model].filter(isHz).slice(0, hints)) {
        const i = q.tiles.findIndex((x, k) => x === ch && !used.has(k))
        if (i >= 0) { used.add(i); next.push(i) }
      }
      setBuilt(next); onAnswer({ value: next.map((i) => q.tiles[i]).join('') })
    }
  }, [hints]) // eslint-disable-line react-hooks/exhaustive-deps

  const blankPreview = mode === 'tiles' ? built.map((i) => q.tiles[i]).join('') : mode === 'type' ? text : ''
  const blank = <span className={`blank ${blankPreview ? 'has' : ''}`}>{blankPreview || ' '}</span>

  return (
    <>
      {q.prompt.dialogue ? <DialogueView d={q.prompt.dialogue} blank={blank} /> : <PromptHz q={q} />}
      <ModeTabs modes={q.modes} mode={mode} setMode={setMode} />
      {mode === 'type' && (
        <div className="type-wrap">
          <input
            ref={inputRef} className="answer-input hz-input" lang="zh-CN" value={text} disabled={locked}
            placeholder={t('input.typeHanzi')} autoComplete="off" autoCorrect="off" spellCheck={false}
            onChange={(e) => { setText(e.target.value); onAnswer(e.target.value ? { value: e.target.value } : null) }}
          />
          <div className="hint-line">{t('input.imeTip')}</div>
        </div>
      )}
      {mode === 'tiles' && single && (
        <div className="options hz-options big-choice">
          {q.tiles.map((c, i) => (
            <button key={i} disabled={locked}
              className={`option ${built[0] === i ? 'selected' : ''} ${locked && c === q.model ? 'right' : ''}`}
              onClick={() => { sfx.tap(); setBuilt([i]); onAnswer({ value: c }) }}>
              <Hz text={c} py={false} />
            </button>
          ))}
        </div>
      )}
      {mode === 'tiles' && !single && (
        <TileBuilder tiles={q.tiles} built={built} locked={locked}
          onChange={(b) => { setBuilt(b); const v = b.map((i) => q.tiles[i]).join(''); onAnswer(v ? { value: v } : null) }} />
      )}
      {mode === 'draw' && (
        <DrawSequence text={q.model} locked={locked}
          onDone={(ok) => onAnswer({ value: q.model, correct: ok, auto: true })} />
      )}
    </>
  )
}

function TileBuilder({ tiles, built, locked, onChange, numbered }: {
  tiles: string[]; built: number[]; locked: boolean; onChange: (b: number[]) => void; numbered?: boolean
}) {
  return (
    <div className="tiles-wrap">
      <div className="built" aria-live="polite">
        {built.length === 0 && <span className="built-empty">　</span>}
        {built.map((i) => (
          <button key={i} className="tile in" disabled={locked} onClick={() => { sfx.tap(); onChange(built.filter((x) => x !== i)) }}>
            {numbered && <span className="tile-num">{i + 1}</span>}
            <Hz text={tiles[i]} py={false} />
          </button>
        ))}
      </div>
      <div className="bank">
        {tiles.map((c, i) => (
          <button key={i} className={`tile ${built.includes(i) ? 'used' : ''}`} disabled={locked || built.includes(i)}
            onClick={() => { sfx.tap(); onChange([...built, i]) }}>
            {numbered && <span className="tile-num">{i + 1}</span>}
            <Hz text={c} py={false} />
          </button>
        ))}
      </div>
    </div>
  )
}

/** Handwrite each character of the answer in turn, with stroke checking. */
function DrawSequence({ text, locked, onDone }: { text: string; locked: boolean; onDone: (ok: boolean) => void }) {
  const t = useT()
  const chars = [...text].filter((c) => isHz(c) && hasStrokes.has(c))
  const [idx, setIdx] = useState(0)
  const [mistakes, setMistakes] = useState(0)
  const [strokes, setStrokes] = useState(0)
  const size = Math.min(260, typeof window !== 'undefined' ? window.innerWidth - 80 : 260)
  if (!chars.length) return null
  return (
    <div className="draw-seq">
      <div className="hint-line">{chars.length > 1 ? t('input.drawChar', { a: Math.min(idx + 1, chars.length), b: chars.length }) + ' · ' : ''}{t('input.drawHint')}</div>
      <div className="draw-row">
        {chars.map((c, i) => (
          <span key={i} className={`draw-dot ${i < idx ? 'done' : i === idx ? 'cur' : ''}`}>{i < idx ? c : '·'}</span>
        ))}
      </div>
      {idx < chars.length && !locked ? (
        <StrokeWriter key={idx} char={chars[idx]} mode="memory" size={size} onDone={(r) => {
          const m = mistakes + r.mistakes
          const s = strokes + r.strokes
          setMistakes(m); setStrokes(s)
          if (idx + 1 >= chars.length) { setIdx(idx + 1); onDone(m <= Math.max(2, Math.round(s * 0.35))) }
          else setIdx(idx + 1)
        }} />
      ) : (
        <div className="draw-result">{t('stroke.mistakes', { n: mistakes })}</div>
      )}
    </div>
  )
}

// ───────────────────────── pinyin ─────────────────────────

function PinyinView({ q, locked, hints, onAnswer }: Props & { q: PinyinQ }) {
  const t = useT()
  const [text, setText] = useState('')
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { ref.current?.focus() }, [])
  useEffect(() => {
    if (hints) { const v = q.syl.map((s) => s.l.replace('v', 'ü')).join(' '); setText(v); onAnswer({ value: v }) }
  }, [hints]) // eslint-disable-line react-hooks/exhaustive-deps
  const set = (v: string) => { setText(v); onAnswer(v.trim() ? { value: v } : null) }
  const res = locked ? checkPinyin(text, q.syl) : null
  return (
    <>
      <div className="prompt">
        <div className="prompt-hz"><Hz text={q.hz} py={false} /><AudioButton text={q.hz} /></div>
        {q.prompt.sub && <div className="prompt-sub">{q.prompt.sub}</div>}
      </div>
      <input ref={ref} className="answer-input" value={text} disabled={locked} placeholder={t('input.typePinyin')}
        autoCapitalize="off" autoComplete="off" autoCorrect="off" spellCheck={false}
        onChange={(e) => set(e.target.value)} />
      <div className="tone-pad" aria-label={t('input.tones')}>
        {[1, 2, 3, 4].map((n) => (
          <button key={n} disabled={locked} onClick={() => { set(applyToneToLastSyllable(text, n)); ref.current?.focus() }}>
            {['ā', 'á', 'ǎ', 'à'][n - 1]}<small>{n}</small>
          </button>
        ))}
        <button disabled={locked} onClick={() => { set(text + 'ü'); ref.current?.focus() }}>ü</button>
        <button disabled={locked} onClick={() => { set(text + ' '); ref.current?.focus() }}>␣</button>
      </div>
      {res && !res.ok && res.lettersOk && (
        <div className="hint-line warn">
          {q.syl.map((s, i) => (
            <span key={i} className={res.wrongSyllables.includes(i) ? 'bad-syl' : ''}>{s.l.replace('v', 'ü')} </span>
          ))}
        </div>
      )}
    </>
  )
}

// ───────────────────────── sentence order ─────────────────────────

function OrderView({ q, locked, hints, onAnswer }: Props & { q: OrderQ }) {
  const [built, setBuilt] = useState<number[]>([])
  useEffect(() => {
    if (!hints) return
    // place the first parts of a correct answer
    const ans = q.answers[0]
    const next: number[] = []
    let rest = ans
    while (next.length < hints && rest) {
      const i = q.parts.findIndex((p, k) => !next.includes(k) && rest.startsWith(p))
      if (i < 0) break
      next.push(i); rest = rest.slice(q.parts[i].length)
    }
    setBuilt(next); onAnswer({ value: next.map((i) => q.parts[i]).join('|') })
  }, [hints]) // eslint-disable-line react-hooks/exhaustive-deps
  const sentence = built.map((i) => q.parts[i]).join('')
  return (
    <>
      {q.prompt.sub && <div className="prompt"><div className="prompt-sub big-py">{q.prompt.sub}</div></div>}
      {q.numbered && (
        <div className="numbered-parts">
          {q.parts.map((p, i) => (<span key={i} className="np"><b>{i + 1}</b> <Hz text={p} py={false} /></span>))}
        </div>
      )}
      <TileBuilder tiles={q.parts} built={built} locked={locked} numbered={q.numbered}
        onChange={(b) => { setBuilt(b); onAnswer(b.length ? { value: b.map((i) => q.parts[i]).join('|') } : null) }} />
      {q.numbered && built.length > 0 && (
        <div className="order-preview"><Hz text={sentence + (built.length === q.parts.length ? q.end : '')} py={false} /></div>
      )}
    </>
  )
}

// ───────────────────────── digits ─────────────────────────

function DigitsView({ q, locked, hints, onAnswer }: Props & { q: DigitsQ }) {
  const t = useT()
  const [v, setV] = useState('')
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { ref.current?.focus() }, [])
  useEffect(() => { if (hints) { const x = q.answer.slice(0, hints); setV(x); onAnswer({ value: x }) } }, [hints]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <PromptHz q={q} />
      <input ref={ref} className="answer-input digits" inputMode="numeric" value={v} disabled={locked}
        placeholder={t('input.typeDigits')}
        onChange={(e) => { const x = e.target.value.replace(/[^\d]/g, ''); setV(x); onAnswer(x ? { value: x } : null) }} />
    </>
  )
}

// ───────────────────────── stroke order ─────────────────────────

function StrokeView({ q, locked, hints, onAnswer, mock }: Props & { q: StrokeQ }) {
  const t = useT()
  const data = useCharData(q.char)
  const [replay, setReplay] = useState(0)
  const [watching, setWatching] = useState(false)
  const size = Math.min(280, typeof window !== 'undefined' ? window.innerWidth - 64 : 280)
  const mode = q.mode === 'memory' && hints > 0 ? 'trace' : q.mode

  if (mode === 'trace' || mode === 'memory') {
    return (
      <div className="stroke-q">
        <div className="prompt-hz small"><span className="muted">{q.char}</span>{!mock && <AudioButton text={q.char} />}</div>
        {watching ? (
          <StrokeWriter key={`a${replay}`} char={q.char} mode="animate" size={size} />
        ) : (
          <StrokeWriter key={`q${replay}`} char={q.char} mode={locked ? 'static' : mode} size={size}
            onDone={(r) => onAnswer({ value: q.char, correct: r.mistakes <= Math.max(1, Math.round(r.strokes * 0.3)), auto: !mock })} />
        )}
        <div className="row-btns">
          {!mock && (
            <button className="btn ghost small" onClick={() => setWatching(!watching)}>
              {watching ? '✍️ ' + t('stroke.redo') : '▶ ' + t('stroke.watch')}
            </button>
          )}
          {!watching && !locked && <button className="btn ghost small" onClick={() => setReplay(replay + 1)}>↺ {t('stroke.redo')}</button>}
          {data && <span className="muted">{t('stroke.strokes', { n: data.strokes.length })}</span>}
        </div>
      </div>
    )
  }
  if (mode === 'watch') return <WatchCount q={q} locked={locked} onAnswer={onAnswer} size={size} />
  return <StageOrder q={q} locked={locked} onAnswer={onAnswer} />
}

function WatchCount({ q, locked, onAnswer, size }: { q: StrokeQ; locked: boolean; onAnswer: (a: AnswerState | null) => void; size: number }) {
  const data = useCharData(q.char)
  const [sel, setSel] = useState<number | null>(null)
  const opts = useMemo(() => {
    if (!data) return []
    const n = data.strokes.length
    return shuffle([...new Set([n, n + 1, Math.max(1, n - 1), n + 2])]).sort((a, b) => a - b)
  }, [data])
  return (
    <div className="stroke-q">
      <StrokeWriter char={q.char} mode={locked ? 'static' : 'animate'} size={Math.min(220, size)} />
      <div className="options count-options">
        {opts.map((n) => (
          <button key={n} disabled={locked}
            className={`option ${sel === n ? 'selected' : ''} ${locked && data && n === data.strokes.length ? 'right' : ''}`}
            onClick={() => { sfx.tap(); setSel(n); onAnswer({ value: String(n), correct: !!data && n === data.strokes.length }) }}>
            {n}
          </button>
        ))}
      </div>
    </div>
  )
}

function StageOrder({ q, locked, onAnswer }: { q: StrokeQ; locked: boolean; onAnswer: (a: AnswerState | null) => void }) {
  const t = useT()
  const data = useCharData(q.char)
  const stages = useMemo(() => {
    if (!data) return []
    // one stage per stroke, however many strokes the character has
    return Array.from({ length: data.strokes.length }, (_, i) => i + 1)
  }, [data])
  // shrink tiles for long sequences so they still fit on a phone screen
  const tile = stages.length > 12 ? 46 : stages.length > 8 ? 54 : 64
  const shuffled = useMemo(() => shuffle(stages), [stages])
  const [picked, setPicked] = useState<number[]>([])
  if (!data) return <div className="muted">{t('common.loading')}</div>
  const tap = (s: number) => {
    if (locked) return
    sfx.tap()
    const next = picked.includes(s) ? picked.filter((x) => x !== s) : [...picked, s]
    setPicked(next)
    if (next.length === stages.length) {
      onAnswer({ value: next.join(','), correct: next.every((x, i) => x === stages[i]) })
    } else onAnswer(null)
  }
  return (
    <div className="stroke-q">
      <div className="prompt-hz small"><Hz text={q.char} py={false} /><AudioButton text={q.char} /></div>
      <div className="hint-line">{t('stroke.tapStages')}</div>
      <div className="stages">
        {shuffled.map((s) => {
          const pos = picked.indexOf(s)
          return (
            <button key={s} className={`stage-btn ${pos >= 0 ? 'picked' : ''} ${locked ? (stages[pos] === s ? 'right' : 'wrong') : ''}`} onClick={() => tap(s)}>
              <StageSvg data={data} n={s} size={tile} />
              {pos >= 0 && <span className="stage-num">{pos + 1}</span>}
            </button>
          )
        })}
      </div>
      {locked && (
        <div className="stages correct-stages">
          {stages.map((s) => <StageSvg key={s} data={data} n={s} size={44} />)}
        </div>
      )}
    </div>
  )
}

// ───────────────────────── speaking ─────────────────────────

function SpeakView({ q, locked, onAnswer }: Props & { q: SpeakQ }) {
  const t = useT()
  const [state, setState] = useState<'idle' | 'listening' | 'scored' | 'error'>('idle')
  const [heard, setHeard] = useState('')
  const [matched, setMatched] = useState<boolean[]>([])
  const [err, setErr] = useState('')
  const supported = speechSupported()
  const stopRef = useRef<() => void>(() => {})
  useEffect(() => () => stopRef.current(), [])
  const chars = [...q.hz].filter((c) => isHz(c))

  const start = () => {
    setState('listening'); setErr('')
    stopRef.current = listen(async (alts, error) => {
      if (error || !alts.length) {
        setState('error')
        setErr(error === 'not-allowed' ? t('speak.denied') : t('speak.noSpeech'))
        return
      }
      const r = await scoreSpeech(q.hz, alts)
      setHeard(r.best); setMatched(r.matched); setState('scored')
      onAnswer({ value: r.best, correct: r.score >= 0.75, auto: true })
    })
  }

  return (
    <div className="speak-q">
      <div className="prompt">
        <div className="prompt-hz">
          {state === 'scored'
            ? <span className="hz" lang="zh-CN">{chars.map((c, i) => <span key={i} className={matched[i] ? 'ok-char' : 'bad-char'}>{c}</span>)}</span>
            : <Hz text={q.hz} />}
          <AudioButton text={q.hz} />
        </div>
        {q.py && <div className="prompt-sub">{q.py}</div>}
        {q.en && <div className="prompt-sub">{q.en}</div>}
      </div>
      {supported ? (
        <>
          <button className={`mic ${state === 'listening' ? 'on' : ''}`} disabled={locked || state === 'listening'} onClick={start} aria-label="Record">
            <svg viewBox="0 0 24 24" width="40" height="40" aria-hidden>
              <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
              <path d="M5 11a7 7 0 0 0 14 0M12 18v3" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
            </svg>
          </button>
          <div className="hint-line">
            {state === 'idle' && t('speak.tap')}
            {state === 'listening' && t('speak.listening')}
            {state === 'scored' && <>{t('speak.heard')}: <b lang="zh-CN">{heard}</b></>}
            {state === 'error' && err}
          </div>
        </>
      ) : (
        <div className="hint-line">{t('speak.unsupported')}</div>
      )}
      {!locked && (state !== 'scored' || !supported) && (
        <button className="btn ghost small" onClick={() => onAnswer({ value: q.hz, correct: true, auto: true })}>✓ {t('speak.iSaidIt')}</button>
      )}
    </div>
  )
}
