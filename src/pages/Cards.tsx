import { useEffect, useMemo, useState } from 'react'
import { allWords, type DeckWord } from '../lib/content'
import { useT } from '../lib/i18n'
import { getState, recordAttempt, today, useStore } from '../lib/store'
import { nextInterval, rate, type Rating } from '../lib/srs'
import { sources } from '../lib/mastery'
import { speak, sfx } from '../lib/audio'
import { AudioButton, Hz } from '../components/Hz'
import { Mascot } from '../components/Mascot'
import { StrokeWriter } from '../components/Stroke'
import confetti from 'canvas-confetti'
import { useFocusMode } from '../components/Layout'

const NEW_PER_SESSION = 10

function deckWords(deck: string): DeckWord[] {
  if (deck === 'all') return allWords
  return allWords.filter((w) => w.source === deck || w.source === `${deck}s`)
}

export function Cards() {
  const t = useT()
  const progress = useStore((s) => s.progress)
  const [deck, setDeck] = useState('all')
  const [session, setSession] = useState<DeckWord[] | null>(null)
  const words = useMemo(() => deckWords(deck), [deck])
  const td = today()
  const due = words.filter((w) => { const p = progress[`card:${w.id}`]; return p?.due && p.due <= td })
  const fresh = words.filter((w) => !progress[`card:${w.id}`]?.due)

  if (session) return <CardSession cards={session} onEnd={() => setSession(null)} />

  return (
    <div>
      <h1>{t('cards.title')}</h1>
      <section className="card">
        <div className="muted">{t('cards.deck')}</div>
        <div className="chips wrap">
          <button className={`chip-btn ${deck === 'all' ? 'on' : ''}`} onClick={() => setDeck('all')}>{t('cards.allDecks')}</button>
          {sources.map((x) => (
            <button key={x.id} className={`chip-btn ${deck === x.id ? 'on' : ''}`} onClick={() => setDeck(x.id)}>{x.short}</button>
          ))}
        </div>
      </section>
      <section className="card cards-start">
        <Mascot mood={due.length ? 'think' : 'happy'} size={90} />
        <div>
          <div className="big-num">{due.length}</div>
          <div className="muted">{t('cards.due', { n: due.length })} · {t('cards.new', { n: fresh.length })}</div>
        </div>
        <div className="col-btns">
          {due.length > 0 && <button className="btn" onClick={() => setSession(due.slice(0, 50))}>{t('cards.start')}</button>}
          {fresh.length > 0 && (
            <button className={`btn ${due.length ? 'ghost' : ''}`} onClick={() => setSession(fresh.slice(0, NEW_PER_SESSION))}>
              {t('cards.studyNew', { n: Math.min(NEW_PER_SESSION, fresh.length) })}
            </button>
          )}
          {!due.length && !fresh.length && <p className="muted">{t('cards.done')}</p>}
        </div>
      </section>
    </div>
  )
}

function CardSession({ cards, onEnd }: { cards: DeckWord[]; onEnd: () => void }) {
  const t = useT()
  useFocusMode()
  const [queue, setQueue] = useState(cards)
  const [i, setI] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [showStrokes, setShowStrokes] = useState(false)
  const w = queue[i]
  const p = w ? getState().progress[`card:${w.id}`] : undefined

  useEffect(() => { setFlipped(false); setShowStrokes(false) }, [i])
  useEffect(() => { if (flipped && w) speak(w.hz) }, [flipped, w])

  const answer = (r: Rating) => {
    if (!w) return
    rate(`card:${w.id}`, p, r)
    recordAttempt({ itemId: `card:${w.id}`, skill: 'flashcard', lesson: w.source.replace(/s$/, ''), correct: r > 0, xp: r > 0 ? 3 : 1 })
    if (r === 0) setQueue((q) => [...q, w]) // see it again this session
    if (i + 1 >= queue.length + (r === 0 ? 1 : 0)) {
      sfx.finish(); confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } })
    } else sfx.tap()
    setI(i + 1)
  }

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setFlipped(true) }
      if (flipped && ['1', '2', '3', '4'].includes(e.key)) answer((+e.key - 1) as Rating)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })

  if (!w) {
    return (
      <div className="round done">
        <Mascot mood="cheer" size={130} className="bounce" />
        <h1>{t('cards.done')}</h1>
        <button className="btn" onClick={onEnd}>{t('common.back')}</button>
      </div>
    )
  }
  const fmt = (d: number) => (d === 0 ? t('cards.now') : t('cards.days', { n: d }))
  return (
    <div className="card-session">
      <header className="round-top">
        <button className="icon-btn" onClick={onEnd} aria-label={t('common.close')}>✕</button>
        <div className="progress"><div style={{ width: `${(i / queue.length) * 100}%` }} /></div>
        <span className="muted">{i + 1}/{queue.length}</span>
      </header>
      <button className={`flashcard ${flipped ? 'flipped' : ''}`} onClick={() => setFlipped(true)}>
        <div className="fc-front">
          <span className="fc-src">{w.sourceLabel}</span>
          <div className="fc-hz" lang="zh-CN">{w.hz}</div>
          {!flipped && <div className="muted">{t('cards.flip')}</div>}
        </div>
        {flipped && (
          <div className="fc-back">
            <div className="fc-py">{w.py}</div>
            <div className="fc-en">{w.en}</div>
          </div>
        )}
      </button>
      {flipped && (
        <div className="fc-tools">
          <AudioButton text={w.hz} />
          <button className="btn ghost small" onClick={() => setShowStrokes(!showStrokes)}>✍️ {t('stroke.watch')}</button>
        </div>
      )}
      {showStrokes && (
        <div className="fc-strokes">
          {[...w.hz].filter((c) => /[一-鿿]/.test(c)).slice(0, 4).map((c) => <StrokeWriter key={c} char={c} mode="animate" size={110} />)}
        </div>
      )}
      {flipped ? (
        <div className="rate-btns">
          {(['again', 'hard', 'good', 'easy'] as const).map((k, r) => (
            <button key={k} className={`rate ${k}`} onClick={() => answer(r as Rating)}>
              <b>{t(`cards.${k}`)}</b><small>{fmt(nextInterval(p, r as Rating))}</small>
            </button>
          ))}
        </div>
      ) : (
        <button className="btn wide" onClick={() => setFlipped(true)}>{t('cards.flip')}</button>
      )}
      <div className="hidden-hz"><Hz text={w.hz} py={false} /></div>
    </div>
  )
}
