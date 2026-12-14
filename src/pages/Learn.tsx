import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { lessonById, lessons, topicById, topics, type Word } from '../lib/content'
import { useT } from '../lib/i18n'
import { lessonSections, skillsFor, type Skill } from '../lib/questions'
import { setLast, updateSettings, useStore } from '../lib/store'
import { mastery } from '../lib/mastery'
import { AudioButton, Hz } from '../components/Hz'
import { Bar, SizePicker } from '../components/Layout'

export function playPath(source: string, skills: Skill[], n: number, label: string) {
  return `/play?source=${source}&skills=${skills.join(',')}&n=${n}&label=${encodeURIComponent(label)}`
}

export function Learn() {
  const t = useT()
  const s = useStore((x) => x)
  return (
    <div>
      <h1>{t('learn.title')}</h1>
      <div className="lesson-grid">
        {lessons.map((l) => {
          const m = mastery(s, l.id)
          return (
            <Link key={l.id} to={`/lesson/${l.id}`} className="card lesson-card">
              <div className="lc-num">第{'一二三四五六七八九十'[l.num - 1]}课</div>
              <div className="lc-title" lang="zh-CN"><Hz text={l.title} /></div>
              <div className="muted">{l.titleEn}</div>
              <Bar value={m} />
              <div className="lc-foot muted">{t('learn.words', { n: l.words.length })} · {Math.round(m * 100)}%</div>
            </Link>
          )
        })}
      </div>
      <h2 className="section-h">{t('learn.topics')}</h2>
      <div className="lesson-grid topics">
        {topics.map((tp) => (
          <Link key={tp.id} to={`/topic/${tp.id}`} className="card lesson-card topic">
            <div className="lc-title" lang="zh-CN">{tp.title}</div>
            <div className="muted">{tp.titleEn}</div>
            <Bar value={mastery(s, tp.id)} color="red" />
            <div className="lc-foot muted">{t('learn.words', { n: tp.words.length })}</div>
          </Link>
        ))}
      </div>
    </div>
  )
}

export function LessonPage() {
  const { id = 'l1' } = useParams()
  const t = useT()
  const nav = useNavigate()
  const roundSize = useStore((s) => s.settings.roundSize)
  const [n, setN] = useState(roundSize)
  const s = useStore((x) => x)
  const l = lessonById(id)
  if (!l) return <p>Not found</p>
  const secs = lessonSections(id)
  const start = (skills: Skill[], label: string) => {
    const path = playPath(id, skills, n, `L${l.num} · ${label}`)
    setLast(path, `L${l.num} · ${label}`)
    updateSettings({ roundSize: n })
    nav(path)
  }
  return (
    <div>
      <Link to="/learn" className="link-btn">← {t('learn.title')}</Link>
      <div className="lesson-head card">
        <div className="lc-num">第{'一二三四五六七八九十'[l.num - 1]}课 · Lesson {l.num}</div>
        <h1 className="lesson-title"><Hz text={l.title} force /> <AudioButton text={l.title} /></h1>
        <div className="muted">{l.titleEn}{l.rebuilt ? ` · ${t('learn.rebuilt')}` : ''}</div>
        <ul className="goals">{l.goals.map((g, i) => <li key={i} lang="zh-CN">{g}</li>)}</ul>
      </div>

      <section className="card">
        <SizePicker value={n} onChange={setN} />
        <button className="btn wide" onClick={() => start(secs.flatMap((x) => x.skills).filter((x) => x !== 'speaking'), t('lesson.all'))}>🎲 {t('lesson.all')}</button>
      </section>

      <h2 className="section-h">{t('lesson.sections')}</h2>
      <div className="sections">
        {secs.map((sec) => {
          const m = sec.skills.reduce((a, sk) => a + mastery(s, id, sk), 0) / sec.skills.length
          return (
            <button key={sec.key} className="card section-row" onClick={() => start(sec.skills, t(sec.label))}>
              <span className="sec-key">{sec.key}</span>
              <span className="sec-label">{t(sec.label)}<small className="muted">{t('lesson.items', { n: sec.count })}</small></span>
              <Bar value={m} />
              <span className="sec-go">▶</span>
            </button>
          )
        })}
      </div>

      <WordList title={t('lesson.vocab')} words={l.words} />
      {l.supplementary.length > 0 && <WordList title={t('lesson.supp')} words={l.supplementary} />}
    </div>
  )
}

export function TopicPage() {
  const { id = '' } = useParams()
  const t = useT()
  const nav = useNavigate()
  const roundSize = useStore((s) => s.settings.roundSize)
  const [n, setN] = useState(roundSize)
  const tp = topicById(id)
  if (!tp) return <p>Not found</p>
  const skills = skillsFor(id)
  const start = (sk: Skill[], label: string) => {
    const path = playPath(id, sk, n, `${tp.titleEn} · ${label}`)
    setLast(path, `${tp.titleEn} · ${label}`)
    nav(path)
  }
  return (
    <div>
      <Link to="/learn" className="link-btn">← {t('learn.title')}</Link>
      <div className="lesson-head card">
        <h1 className="lesson-title" lang="zh-CN">{tp.title}</h1>
        <div className="muted">{tp.titleEn}</div>
      </div>
      <section className="card">
        <SizePicker value={n} onChange={setN} />
        <button className="btn wide" onClick={() => start(skills.filter((x) => x !== 'speaking'), t('lesson.all'))}>🎲 {t('lesson.all')}</button>
      </section>
      <div className="sections">
        {skills.map((sk) => (
          <button key={sk} className="card section-row" onClick={() => start([sk], t(`skill.${sk}`))}>
            <span className="sec-label">{t(`skill.${sk}`)}</span><span className="sec-go">▶</span>
          </button>
        ))}
      </div>
      <WordList title={t('lesson.vocab')} words={tp.words} />
    </div>
  )
}

function WordList({ title, words }: { title: string; words: Word[] }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      <div className="word-list">
        {words.map((w) => (
          <div key={w.hz} className="word-row">
            <span className="wl-hz" lang="zh-CN">{w.hz}</span>
            <span className="wl-py">{w.py}</span>
            <span className="wl-en">{w.en}</span>
            <AudioButton text={w.hz} />
          </div>
        ))}
      </div>
    </section>
  )
}
