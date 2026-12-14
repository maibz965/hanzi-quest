import { Link } from 'react-router-dom'
import { useT } from '../lib/i18n'
import { questionFromId } from '../lib/questions'
import { mistakeIds, useStore } from '../lib/store'
import { correctAnswer } from '../components/QuestionView'
import { Mascot } from '../components/Mascot'
import { Hz } from '../components/Hz'

export function Mistakes() {
  const t = useT()
  const s = useStore((x) => x)
  const ids = mistakeIds(s)
  const items = ids.map((id) => ({ id, q: questionFromId(id), p: s.progress[id] })).filter((x) => x.q)
  return (
    <div>
      <h1>{t('mistakes.title')}</h1>
      <section className="card mock-intro">
        <Mascot mood={items.length ? 'think' : 'cheer'} size={80} />
        <div>
          <p>{items.length ? t('mistakes.desc') : t('mistakes.none')}</p>
          {items.length > 0 && <Link className="btn red" to="/play?mode=review">🔁 {t('mistakes.start', { n: Math.min(20, items.length) })}</Link>}
        </div>
      </section>
      {items.length > 0 && (
        <section className="card">
          {items.map(({ id, q, p }) => (
            <div key={id} className="mistake-row">
              <span className="pill small">{t(`skill.${q!.skill}`)}</span>
              <span className="mr-ans"><Hz text={correctAnswer(q!)} py={false} /></span>
              <span className="muted small">{t('mistakes.count', { n: p.wrong ?? 1 })}</span>
            </div>
          ))}
        </section>
      )}
    </div>
  )
}
