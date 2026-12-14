import { Link, useNavigate } from 'react-router-dom'
import { lessons } from '../lib/content'
import { useT } from '../lib/i18n'
import { dueCardIds, levelFromXp, mistakeIds, useStats, useStore } from '../lib/store'
import { mastery } from '../lib/mastery'
import { useSession, supabase } from '../lib/supabase'
import { Mascot } from '../components/Mascot'
import { Bar, Ring } from '../components/Layout'

export function Home() {
  const t = useT()
  const nav = useNavigate()
  const s = useStore((x) => x)
  const stats = useStats()
  const session = useSession()
  const lvl = levelFromXp(stats.xp)
  const mistakes = mistakeIds(s)
  const due = dueCardIds(s)
  const goal = s.settings.dailyGoal
  const name = session?.user.email?.split('@')[0]
  const bubble = stats.todayCount >= goal ? t('home.goalDone') : stats.streak > 0 ? t('home.mascotStreak') : t('home.mascotIdle')

  return (
    <div className="home">
      <section className="hero card">
        <Mascot mood={stats.todayCount >= goal ? 'cheer' : 'wave'} size={110} className="bounce-slow" />
        <div className="hero-text">
          <h1>{name ? t('home.hi', { name }) : t('home.hiGuest')}</h1>
          <div className="speech">{bubble}</div>
          {s.last ? (
            <button className="btn" onClick={() => nav(s.last!.path)}>▶ {t('home.continue')}: {s.last.label}</button>
          ) : (
            <button className="btn" onClick={() => nav('/lesson/l1')}>▶ {t('home.start')}</button>
          )}
        </div>
      </section>

      <div className="grid-3">
        <section className="card stat-tile">
          <div className="big-num fire">🔥 {stats.streak}</div>
          <div className="muted">{t('home.streak')}</div>
          <WeekDots days={stats.days} />
        </section>
        <section className="card stat-tile goal">
          <Ring value={stats.todayCount / goal}><b>{Math.min(stats.todayCount, goal)}</b><small>/{goal}</small></Ring>
          <div>
            <div className="tile-title">{t('home.goal')}</div>
            <div className="muted">{stats.todayCount >= goal ? t('home.goalDone') : t('home.goalLeft', { n: goal - stats.todayCount })}</div>
          </div>
        </section>
        <section className="card stat-tile">
          <div className="tile-title">⭐ {t('home.level', { n: lvl.level })}</div>
          <Bar value={lvl.into / lvl.need} />
          <div className="muted">{t('home.xpToNext', { a: lvl.into, b: lvl.need })} · {t('home.weekXp')}: {stats.weekXp}</div>
        </section>
      </div>

      <section className="card">
        <h2>{t('home.weak')}</h2>
        {mistakes.length === 0 && due.length === 0 ? (
          <p className="muted">{t('home.noWeak')}</p>
        ) : (
          <div className="weak-btns">
            {mistakes.length > 0 && <Link className="btn red" to="/play?mode=review">🔁 {t('home.reviewMistakes', { n: mistakes.length })}</Link>}
            {due.length > 0 && <Link className="btn ghost" to="/cards">🃏 {t('home.dueCards', { n: due.length })}</Link>}
          </div>
        )}
      </section>

      <section className="card">
        <div className="row-between"><h2>{t('home.progress')}</h2><Link to="/learn" className="link-btn">{t('nav.learn')} →</Link></div>
        <div className="lesson-progress">
          {lessons.map((l) => {
            const m = mastery(s, l.id)
            return (
              <Link key={l.id} to={`/lesson/${l.id}`} className="lp-row">
                <span className="lp-num">{l.num}</span>
                <span className="lp-title" lang="zh-CN">{l.title}</span>
                <Bar value={m} />
                <span className="lp-pct">{Math.round(m * 100)}%</span>
              </Link>
            )
          })}
        </div>
      </section>

      {supabase && !session && (
        <Link to="/login" className="card signin-nudge">☁️ {t('home.signInSync')} →</Link>
      )}
    </div>
  )
}

function WeekDots({ days }: { days: Set<string> }) {
  const out = []
  const d = new Date()
  for (let i = 6; i >= 0; i--) {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() - i)
    const key = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
    out.push(<span key={key} className={`wd ${days.has(key) ? 'on' : ''}`} title={key}>{'一二三四五六日'[(x.getDay() + 6) % 7]}</span>)
  }
  return <div className="week-dots">{out}</div>
}
