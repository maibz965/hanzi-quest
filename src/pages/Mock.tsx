import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import confetti from 'canvas-confetti'
import { lessons } from '../lib/content'
import { useT } from '../lib/i18n'
import { buildMock, type MockSection, type Question } from '../lib/questions'
import { mistakeIds, recordAttempt, setLast, useStore } from '../lib/store'
import { sfx } from '../lib/audio'
import { sync } from '../lib/sync'
import { correctAnswer, describeAnswer, evaluate, QuestionView, type AnswerState } from '../components/QuestionView'
import { Mascot } from '../components/Mascot'
import { Hz } from '../components/Hz'
import { useFocusMode } from '../components/Layout'

interface Result { q: Question; a: AnswerState | null; ok: boolean; section: string }

export function Mock() {
  const t = useT()
  const [chosen, setChosen] = useState<string[]>(lessons.map((l) => l.id))
  const [test, setTest] = useState<MockSection[] | null>(null)
  if (test) return <MockRun sections={test} onExit={() => setTest(null)} />
  const toggle = (id: string) => setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]))
  return (
    <div>
      <h1>{t('mock.title')}</h1>
      <section className="card mock-intro">
        <Mascot mood="think" size={90} />
        <p>{t('mock.desc')}</p>
      </section>
      <section className="card">
        <div className="muted">{t('mock.lessons')}</div>
        <div className="chips wrap">
          {lessons.map((l) => (
            <button key={l.id} className={`chip-btn ${chosen.includes(l.id) ? 'on' : ''}`} onClick={() => toggle(l.id)}>L{l.num} {l.title}</button>
          ))}
        </div>
        <div className="mock-secs">
          {(['A', 'B1', 'B2', 'C', 'D'] as const).map((k) => <span key={k} className="pill">{t(`mock.sec${k}`)}</span>)}
        </div>
        <button className="btn wide" disabled={!chosen.length} onClick={() => { setLast('/mock', t('mock.title')); setTest(buildMock(chosen)) }}>
          📝 {t('mock.start')}
        </button>
      </section>
    </div>
  )
}

function MockRun({ sections, onExit }: { sections: MockSection[]; onExit: () => void }) {
  const t = useT()
  useFocusMode()
  const flat = sections.flatMap((s) => s.questions.map((q) => ({ q, section: s.key })))
  const [i, setI] = useState(0)
  const [answer, setAnswer] = useState<AnswerState | null>(null)
  const [results, setResults] = useState<Result[]>([])
  const [done, setDone] = useState(false)
  const [quitArmed, setQuitArmed] = useState(false)
  const onAnswer = useCallback((a: AnswerState | null) => setAnswer(a), [])
  const cur = flat[i]

  const nextQ = () => {
    const ok = evaluate(cur.q, answer)
    recordAttempt({ itemId: cur.q.id, skill: cur.q.skill, lesson: cur.q.lesson, correct: ok, xp: ok ? 10 : 0 })
    const r = [...results, { q: cur.q, a: answer, ok, section: cur.section }]
    setResults(r)
    setAnswer(null)
    if (i + 1 >= flat.length) {
      setDone(true); sfx.finish(); sync()
      confetti({ particleCount: 140, spread: 90, origin: { y: 0.5 }, colors: ['#e5383b', '#ffc145'] })
    } else { sfx.tap(); setI(i + 1) }
  }

  if (done) return <MockReview results={results} onExit={onExit} />
  if (!cur) return null
  const secIndex = sections.findIndex((s) => s.key === cur.section)
  const inSec = sections[secIndex].questions.indexOf(cur.q)
  return (
    <div className="round mock-run">
      <header className="round-top">
        <button className="icon-btn" onClick={() => { if (quitArmed) onExit(); else { setQuitArmed(true); setTimeout(() => setQuitArmed(false), 2500) } }} aria-label={t('round.quit')}>✕</button>
        {quitArmed && <div className="toast">{t('round.quitAgainMock')}</div>}
        <div className="progress"><div style={{ width: `${(i / flat.length) * 100}%` }} /></div>
        <span className="muted">{i + 1}/{flat.length}</span>
      </header>
      <div className="mock-tabs">
        {sections.map((s, k) => <span key={s.key} className={`mock-tab ${k === secIndex ? 'on' : k < secIndex ? 'past' : ''}`}>{s.key}</span>)}
      </div>
      <div className="round-meta"><span className="pill">{t(`mock.sec${cur.section}`)} · {inSec + 1}/{sections[secIndex].questions.length}</span></div>
      <main className="round-body">
        <QuestionView q={cur.q} locked={false} hints={0} onAnswer={onAnswer} mock key={cur.q.id + i} />
      </main>
      <footer className="round-foot">
        <button className="btn ghost small" onClick={nextQ}>{t('round.skip')}</button>
        <button className="btn wide" disabled={!answer} onClick={nextQ}>{i + 1 >= flat.length ? t('mock.finish') : t('mock.next')}</button>
      </footer>
    </div>
  )
}

function MockReview({ results, onExit }: { results: Result[]; onExit: () => void }) {
  const t = useT()
  const mistakes = useStore((s) => mistakeIds(s).length)
  const right = results.filter((r) => r.ok).length
  return (
    <div className="mock-review">
      <div className="round done compact">
        <Mascot mood={right / results.length > 0.7 ? 'cheer' : 'happy'} size={110} />
        <h1>{t('round.done')}</h1>
        <p className="muted">{t('round.score', { a: right, b: results.length })}</p>
      </div>
      <h2>{t('mock.review')}</h2>
      {(['A', 'B1', 'B2', 'C', 'D'] as const).map((sec) => {
        const rs = results.filter((r) => r.section === sec)
        if (!rs.length) return null
        return (
          <section key={sec} className="card">
            <h3>{t(`mock.sec${sec}`)}</h3>
            {rs.map((r, k) => (
              <div key={k} className={`review-row ${r.ok ? 'ok' : 'bad'}`}>
                <span className="rv-tag">{r.ok ? '✓' : '✗'}</span>
                <div className="rv-body">
                  <div className="rv-q">{promptText(r.q)}</div>
                  {r.q.kind !== 'stroke' && <div className="rv-a"><span className="muted">{t('round.yourAnswer')}:</span> <span lang="zh-CN">{describeAnswer(r.q, r.a)}</span></div>}
                  {!r.ok && <div className="rv-a"><span className="muted">{t('round.answer')}:</span> <Hz text={correctAnswer(r.q)} /></div>}
                </div>
              </div>
            ))}
          </section>
        )
      })}
      <div className="done-btns">
        {mistakes > 0 && <Link className="btn red" to="/play?mode=review">🔁 {t('home.reviewMistakes', { n: mistakes })}</Link>}
        <button className="btn ghost" onClick={onExit}>{t('common.back')}</button>
      </div>
    </div>
  )
}

function promptText(q: Question): string {
  if (q.kind === 'stroke') return q.char
  if (q.prompt.dialogue) return q.prompt.dialogue.lines.map((l) => `${l.sp}: ${l.text.replace(/_/g, '＿＿').replace(/[{}]/g, '')}`).join('  ')
  if (q.kind === 'order') return q.parts.map((p, i) => `${i + 1}.${p}`).join(' / ')
  return [q.prompt.hz?.replace('_', '＿'), q.prompt.sub].filter(Boolean).join(' ')
}
