import { useMemo, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useT } from '../lib/i18n'
import { buildRound, questionFromId, SKILLS, skillsFor, type Question, type Skill } from '../lib/questions'
import { getState, mistakeIds, setLast, updateSettings, useStore } from '../lib/store'
import { mastery, sources } from '../lib/mastery'
import { Bar, SizePicker } from '../components/Layout'
import { Round } from '../components/Round'
import { playPath } from './Learn'

const ICONS: Record<Skill, string> = {
  meaning: '💬', wordPinyin: '🔤', sentencePinyin: '📜', stroke: '✍️', numbers: '🔢', completeChar: '🧩',
  rearrange: '🔀', chooseWord: '☑️', dialogue: '🗨️', listening: '👂', speaking: '🎤',
}

export function Skills() {
  const t = useT()
  const nav = useNavigate()
  const s = useStore((x) => x)
  const [source, setSource] = useState('all')
  const [n, setN] = useState(s.settings.roundSize)
  const available = useMemo(() => new Set(source === 'all' ? SKILLS : skillsFor(source)), [source])
  const start = (sk: Skill) => {
    const label = `${t(`skill.${sk}`)}${source === 'all' ? '' : ' · ' + (sources.find((x) => x.id === source)?.short ?? '')}`
    const path = playPath(source, [sk], n, label)
    setLast(path, label)
    updateSettings({ roundSize: n })
    nav(path)
  }
  return (
    <div>
      <h1>{t('skills.title')}</h1>
      <section className="card">
        <div className="muted">{t('skills.from')}</div>
        <div className="chips wrap">
          <button className={`chip-btn ${source === 'all' ? 'on' : ''}`} onClick={() => setSource('all')}>{t('skills.allLessons')}</button>
          {sources.map((x) => (
            <button key={x.id} className={`chip-btn ${source === x.id ? 'on' : ''}`} onClick={() => setSource(x.id)}>{x.short}</button>
          ))}
        </div>
        <SizePicker value={n} onChange={setN} />
      </section>
      <div className="skill-grid">
        {SKILLS.filter((sk) => available.has(sk)).map((sk) => (
          <button key={sk} className="card skill-card" onClick={() => start(sk)}>
            <span className="skill-ico" aria-hidden>{ICONS[sk]}</span>
            <span className="skill-name">{t(`skill.${sk}`)}</span>
            {sk !== 'numbers' && <Bar value={mastery(s, source, sk)} />}
          </button>
        ))}
      </div>
    </div>
  )
}

/** /play?source=l3&skills=dialogue&n=10   or   /play?mode=review */
export function Play() {
  const [params] = useSearchParams()
  const t = useT()
  const loc = useLocation()
  const mode = params.get('mode')
  const questions = useMemo<Question[]>(() => {
    if (mode === 'review') {
      return mistakeIds(getState()).slice(0, 20).map((id) => questionFromId(id)).filter((q): q is Question => !!q)
    }
    const skills = (params.get('skills') || 'meaning').split(',') as Skill[]
    return buildRound(skills, params.get('source') || 'all', +(params.get('n') || 10))
  }, [loc.key]) // eslint-disable-line react-hooks/exhaustive-deps
  const label = mode === 'review' ? t('nav.mistakes') : params.get('label') || ''
  return <Round key={loc.key} questions={questions} review={mode === 'review'} title={label} againPath={loc.pathname + loc.search} />
}
