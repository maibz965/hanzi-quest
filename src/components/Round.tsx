import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import confetti from 'canvas-confetti'
import { questionFromId, shuffle, type Question } from '../lib/questions'
import { computeStats, getState, levelFromXp, recordAttempt } from '../lib/store'
import { sfx } from '../lib/audio'
import { sync } from '../lib/sync'
import { useT } from '../lib/i18n'
import { correctAnswer, describeAnswer, evaluate, QuestionView, type AnswerState } from './QuestionView'
import { Mascot, type Mood } from './Mascot'
import { Hz } from './Hz'

const MAX_HEARTS = 5
const REFILL_NEED = 3
const HINT_COST = 3

function xpFor(combo: number, hints: number) {
  const bonus = combo >= 6 ? 5 : combo >= 3 ? 2 : 0
  return Math.max(1, 10 + bonus - hints * HINT_COST)
}

interface Props { questions: Question[]; review?: boolean; title?: string; againPath?: string }

/** One practice round: one question per screen, hearts, combo, XP, mistakes come back later. */
export function Round({ questions, review, title, againPath }: Props) {
  const t = useT()
  const nav = useNavigate()
  const startXp = useRef(computeStats(getState()).xp)
  const [queue, setQueue] = useState<Question[]>(questions)
  const [idx, setIdx] = useState(0)
  const [answer, setAnswer] = useState<AnswerState | null>(null)
  const [checked, setChecked] = useState<null | { correct: boolean; self?: boolean }>(null)
  const [hints, setHints] = useState(0)
  const [hearts, setHearts] = useState(MAX_HEARTS)
  const [combo, setCombo] = useState(0)
  const [best, setBest] = useState(0)
  const [xp, setXp] = useState(0)
  const [right, setRight] = useState(0)
  const [answered, setAnswered] = useState(0)
  const [retried, setRetried] = useState<Set<string>>(new Set())
  const [wrongIds, setWrongIds] = useState<string[]>([])
  const [phase, setPhase] = useState<'play' | 'hearts' | 'refill' | 'done'>('play')
  const [refill, setRefill] = useState<{ queue: Question[]; idx: number; got: number }>({ queue: [], idx: 0, got: 0 })
  const [toast, setToast] = useState('')
  const [quitArmed, setQuitArmed] = useState(false)

  const inRefill = phase === 'refill'
  const q = inRefill ? refill.queue[refill.idx] : queue[idx]
  const total = queue.length

  const onAnswer = useCallback((a: AnswerState | null) => setAnswer(a), [])

  // reset per-question state
  useEffect(() => { setAnswer(null); setChecked(null); setHints(0) }, [q?.id, idx, refill.idx])

  const check = useCallback((selfMark = false) => {
    if (!q || checked) return
    const ok = selfMark || evaluate(q, answer)
    setChecked({ correct: ok, self: selfMark })
    if (inRefill) {
      if (ok) {
        sfx.heart()
        setHearts((h) => Math.min(MAX_HEARTS, h + 1))
        setRefill((r) => ({ ...r, got: r.got + 1 }))
      } else sfx.wrong()
      recordAttempt({ itemId: q.id, skill: q.skill, lesson: q.lesson, correct: ok, xp: ok ? 5 : 0 }, { review: true })
      return
    }
    setAnswered((n) => n + 1)
    if (ok) {
      const c = combo + 1
      const gained = xpFor(c, hints)
      setCombo(c); setBest((b) => Math.max(b, c)); setXp((x) => x + gained); setRight((r) => r + 1)
      if (c >= 3) sfx.combo(c); else sfx.correct()
      recordAttempt({ itemId: q.id, skill: q.skill, lesson: q.lesson, correct: true, xp: gained }, { review })
    } else {
      sfx.wrong()
      setCombo(0)
      setHearts((h) => h - 1)
      setWrongIds((w) => (w.includes(q.id) ? w : [...w, q.id]))
      recordAttempt({ itemId: q.id, skill: q.skill, lesson: q.lesson, correct: false, xp: 0 }, { review })
      // bring it back once, later in the round
      if (!retried.has(q.id)) {
        setRetried((s) => new Set(s).add(q.id))
        const again = questionFromId(q.id) ?? q
        setQueue((qs) => {
          const pos = Math.min(qs.length, idx + 3 + Math.floor(Math.random() * 3))
          return [...qs.slice(0, pos), again, ...qs.slice(pos)]
        })
      }
    }
  }, [q, checked, answer, inRefill, combo, hints, retried, idx, review])

  // undo a wrong verdict ("I was right") for typed answers the checker didn't recognise
  const markRight = () => {
    if (!q || !checked || checked.correct) return
    setChecked({ correct: true, self: true })
    setHearts((h) => Math.min(MAX_HEARTS, h + 1))
    const gained = xpFor(combo + 1, hints)
    setCombo((c) => c + 1); setXp((x) => x + gained); setRight((r) => r + 1)
    setWrongIds((w) => w.filter((x) => x !== q.id))
    setQueue((qs) => { const k = qs.findIndex((x, i) => i > idx && x.id === q.id); return k >= 0 ? qs.filter((_, i) => i !== k) : qs })
    recordAttempt({ itemId: q.id, skill: q.skill, lesson: q.lesson, correct: true, xp: gained }, { review: true })
    sfx.correct()
  }

  const next = useCallback(() => {
    if (!checked) return
    if (inRefill) {
      if (refill.got >= REFILL_NEED) {
        setHearts(MAX_HEARTS); setPhase('play'); setToast(t('round.refill'))
        setTimeout(() => setToast(''), 2200)
        if (idx + 1 >= queue.length) finish()
        else setIdx(idx + 1)
        return
      }
      setRefill((r) => {
        const ni = r.idx + 1
        if (ni < r.queue.length) return { ...r, idx: ni }
        return { ...r, queue: [...r.queue, ...refillQuestions(wrongIds)], idx: ni }
      })
      return
    }
    if (hearts <= 0) { setPhase('hearts'); return }
    if (idx + 1 >= queue.length) { finish(); return }
    setIdx(idx + 1)
  }, [checked, inRefill, refill, hearts, idx, queue.length, wrongIds]) // eslint-disable-line react-hooks/exhaustive-deps

  const finish = () => {
    setPhase('done')
    sfx.finish()
    confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 }, colors: ['#e5383b', '#ffc145', '#fbecd2'] })
    const endXp = computeStats(getState()).xp
    const before = levelFromXp(startXp.current).level
    const after = levelFromXp(endXp).level
    if (after > before) {
      setTimeout(() => { sfx.levelUp(); confetti({ particleCount: 200, spread: 120, origin: { y: 0.4 } }) }, 900)
      setToast(t('round.levelUp', { n: after }))
    }
    sync()
  }

  // keyboard: Enter to check / continue
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.isComposing) return
      if (phase !== 'play' && phase !== 'refill') return
      e.preventDefault()
      if (checked) next()
      else if (answer) check()
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [checked, answer, next, check, phase])

  // auto-check for answers that judge themselves (handwriting, stroke quiz, speaking)
  useEffect(() => { if (answer?.auto && !checked) check() }, [answer, checked, check])

  const mood: Mood = checked ? (checked.correct ? (combo >= 3 ? 'cheer' : 'happy') : 'sad') : 'think'
  const progress = phase === 'done' ? 1 : idx / Math.max(1, total)

  if (!questions.length) {
    return (
      <div className="round empty-round">
        <Mascot mood="sleep" size={120} />
        <p>{t('round.empty')}</p>
        <button className="btn" onClick={() => nav('/')}>{t('round.home')}</button>
      </div>
    )
  }

  if (phase === 'done') {
    return (
      <div className="round done">
        <Mascot mood="cheer" size={140} className="bounce" />
        <h1>{t('round.done')}</h1>
        {toast && <div className="toast inline">{toast}</div>}
        <div className="stat-cards">
          <div className="stat-card gold"><b>+{xp}</b><span>XP</span></div>
          <div className="stat-card"><b>{right}/{answered}</b><span>{t('mock.right')}</span></div>
          <div className="stat-card red"><b>{best}</b><span>{t('round.bestCombo')}</span></div>
        </div>
        <div className="done-btns">
          {againPath && <button className="btn" onClick={() => nav(againPath, { replace: true })}>{t('round.again')}</button>}
          <button className="btn ghost" onClick={() => nav('/')}>{t('round.home')}</button>
        </div>
      </div>
    )
  }

  if (phase === 'hearts') {
    return (
      <div className="round hearts-out">
        <Mascot mood="sad" size={130} />
        <h2>{t('round.outOfHearts')}</h2>
        <p>{t('round.earnHearts', { n: REFILL_NEED })}</p>
        <div className="done-btns">
          <button className="btn" onClick={() => {
            setRefill({ queue: refillQuestions(wrongIds), idx: 0, got: 0 })
            setPhase('refill')
          }}>❤️ {t('round.earnStart')}</button>
          <button className="btn ghost" onClick={finish}>{t('round.endRound')}</button>
        </div>
      </div>
    )
  }

  return (
    <div className={`round ${checked ? (checked.correct ? 'is-right' : 'is-wrong') : ''}`}>
      <header className="round-top">
        <button className="icon-btn" aria-label={t('round.quit')} onClick={() => {
          if (answered === 0 || quitArmed) { sync(); nav(-1); return }
          setQuitArmed(true); setToast(t('round.quitAgain'))
          setTimeout(() => { setQuitArmed(false); setToast('') }, 2500)
        }}>✕</button>
        <div className="progress"><div style={{ width: `${(inRefill ? refill.got / REFILL_NEED : progress) * 100}%` }} className={inRefill ? 'refill' : ''} /></div>
        <div className="hearts" aria-label={`${hearts} hearts`}>
          <span className={`heart ${checked && !checked.correct && !inRefill ? 'lost' : ''}`}>❤</span>{hearts}
        </div>
      </header>
      <div className="round-meta">
        {inRefill ? <span className="pill red">{t('round.reviewMode')} {refill.got}/{REFILL_NEED}</span> : title && <span className="pill">{title}</span>}
        {combo >= 2 && !inRefill && <span className="combo" key={combo}>🔥 {combo} {t('round.combo')}</span>}
        <span className="xp-pill">+{xp} XP</span>
      </div>
      {toast && <div className="toast">{toast}</div>}

      <main className="round-body">
        {q && <QuestionView q={q} locked={!!checked} hints={hints} onAnswer={onAnswer} key={`${q.id}-${inRefill ? 'r' + refill.idx : idx}`} />}
      </main>

      <footer className={`round-foot ${checked ? (checked.correct ? 'right' : 'wrong') : ''}`}>
        {checked && q ? (
          <Feedback q={q} answer={answer} correct={checked.correct} self={checked.self} onMarkRight={markRight}
            retry={!checked.correct && !inRefill} />
        ) : (
          <div className="foot-tools">
            <Mascot mood={mood} size={56} />
            {q && q.kind !== 'speak' && !(q.kind === 'stroke' && q.mode !== 'memory') && (
              <button className="btn ghost small" disabled={hints >= 3} onClick={() => setHints((h) => h + 1)}>💡 {t('round.hint')}</button>
            )}
            <button className="btn ghost small" onClick={() => check()}>{t('round.skip')}</button>
          </div>
        )}
        <button className={`btn wide ${checked ? (checked.correct ? '' : 'red') : ''}`} disabled={!checked && !answer} onClick={() => (checked ? next() : check())}>
          {checked ? t('round.continue') : t('round.check')}
        </button>
      </footer>
    </div>
  )
}

function refillQuestions(wrongIds: string[]): Question[] {
  const fromWrong = wrongIds.map((id) => questionFromId(id)).filter((x): x is Question => !!x)
  // prefer quick question types for refilling
  const quick = fromWrong.filter((q) => q.kind !== 'stroke' && q.kind !== 'speak')
  return shuffle(quick.length ? quick : fromWrong).slice(0, 6)
}

export function Feedback({ q, answer, correct, self, onMarkRight, retry }: {
  q: Question; answer: AnswerState | null; correct: boolean; self?: boolean; onMarkRight?: () => void; retry?: boolean
}) {
  const t = useT()
  const model = correctAnswer(q)
  const norm = (x: string) => x.replace(/[\s，,。.？?！!…]/g, '')
  const explain = useMemo(
    () => (q.explain ?? []).filter((e) => correct || norm(e) !== norm(model)).map((e) => (e.startsWith('tip.') ? t(e) : e)),
    [q, t, correct, model],
  )
  const canSelfMark = !correct && onMarkRight && (q.kind === 'hanzi' || q.kind === 'pinyin') && !!answer?.value
  return (
    <div className="feedback">
      <div className="fb-title">{correct ? (self ? `✓ ${t('round.selfMarked')}` : `✓ ${t('round.correct')}`) : `✗ ${t('round.wrong')}`}</div>
      {!correct && (
        <>
          {answer?.value && q.kind !== 'stroke' && q.kind !== 'speak' && (
            <div className="fb-line"><span className="muted">{t('round.yourAnswer')}:</span> <span lang="zh-CN">{describeAnswer(q, answer)}</span></div>
          )}
          <div className="fb-line"><span className="muted">{t('round.answer')}:</span> <Hz text={model} /></div>
        </>
      )}
      {explain.length > 0 && (
        <div className="fb-explain">
          {explain.map((e, i) => <div key={i}>{/[一-鿿]/.test(e) && !e.includes(' ') ? <Hz text={e} /> : e}</div>)}
        </div>
      )}
      <div className="fb-actions">
        {retry && <span className="muted small">↻ {t('round.retryLater')}</span>}
        {canSelfMark && <button className="link-btn" onClick={onMarkRight}>{t('round.markRight')}</button>}
      </div>
    </div>
  )
}
