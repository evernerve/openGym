// The cards at the top of Profile: what you have done so far, this week of it, and a line and a tip
// for the day. The numbers come from lib/, the cards only draw them.
import { useMemo } from 'react'
import { t, tn } from '../lib/i18n.js'
import { fmtDate, fmtNum, fmtVol, todayISO } from '../lib/format.ts'
import { lifetimeVolume } from '../lib/history.ts'
import { lifetimeTotals } from '../lib/lifetime.js'
import { weekBars, weekMuscles } from '../lib/profile-summary.ts'
import { MUSCLE_NAME } from '../lib/muscles.ts'
import { QUOTES, TIPS, ofDay } from '../lib/daily-lines.ts'
import { calendarSheet } from '../sheets.jsx'
import { tappable } from '../lib/use-sheet-keyboard.js'
import { BarRow } from './StatBars.jsx'
import { BodyPicture } from './MiniBodyMap.jsx'
import CardHead from './CardHead.jsx'

export function NumbersCard({ S, streak, tally }) {
  const totals = useMemo(() => lifetimeTotals(S), [S.workouts]) // eslint-disable-line react-hooks/exhaustive-deps
  const lifted = useMemo(() => lifetimeVolume(S), [S.workouts, S.unit]) // eslint-disable-line react-hooks/exhaustive-deps
  const { done, planned } = tally
  return <div className="kpis" data-profile-numbers>
    <div className="tile"><div className="l">{t('Workouts')}</div><div className="v">{fmtNum(totals.workouts)}</div></div>
    <div className="tile tap" {...tappable(() => calendarSheet())}><div className="l">{t('Week streak')}</div><div className="v">{streak.current}</div></div>
    <div className="tile"><div className="l">{t('This week')}</div><div className="v">{done}{planned > 0 && <span className="muted"> / {planned}</span>}</div></div>
    {lifted > 0 && <div className="tile wide"><div className="l">{t('Lifted in total')}</div><div className="v">{fmtVol(Math.round(lifted), S.unit)}</div>
      <div className="small muted">{[tn('{0} set', '{0} sets', totals.sets), ...(totals.hours >= 1 ? [t('{0} h', fmtNum(Math.round(totals.hours)))] : [])].join(' · ')}</div>
    </div>}
  </div>
}

/** The last eight weeks as bars, each with its count; the dashed line is this week's plan. */
export function WeeksCard({ S, planned = 0 }) {
  const today = todayISO()
  const bars = useMemo(() => weekBars(S, today), [S.workouts, S.weekStart, today]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!bars.some(b => b.n)) return null
  const top = Math.max(planned, ...bars.map(b => b.n), 1)
  return <div className="card weeks-card">
    <h2>{t('Workouts per week')}</h2>
    <div className="wbars" role="img" aria-label={t('Workouts per week') + ': ' + bars.map(b => fmtDate(b.key) + ' ' + b.n).join(', ')}>
      {planned > 0 && <span className="wbars-plan" style={{ '--h': planned / top }} />}
      {bars.map(b => <span key={b.key} className={'wbar' + (b.current ? ' now' : '')}>
        <span className="wbar-n">{b.n || ''}</span><span className="wbar-f" style={{ '--h': b.n / top }} />
      </span>)}
    </div>
    <div className="wbars-x" aria-hidden="true">{bars.map((b, i) => <span key={b.key}>{(bars.length - 1 - i) % 2 ? '' : fmtDate(b.key)}</span>)}</div>
  </div>
}

const TOP = 5
export function WeekMusclesCard({ S, onOpen }) {
  const today = todayISO()
  const { load, top } = useMemo(() => weekMuscles(S, today), [S.workouts, S.weekStart, today]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!S.workouts.length) return null
  return <div className="card tap-host week-muscles">
    <CardHead title={t('Muscles this week')} open={{ onClick: onOpen }} />
    {top.length ? <div className="week-muscles-b">
      <span aria-hidden="true"><BodyPicture load={load} body={S.body} height={132} /></span>
      <div className="sbar-list">{top.slice(0, TOP).map(m => <BarRow key={m.slug} label={t(MUSCLE_NAME[m.slug])} tone="acc" fill={m.n / top[0].n} value={tn('{0} set', '{0} sets', Math.round(m.n * 10) / 10)} />)}</div>
    </div> : <div className="muted small">{t('Nothing trained yet this week.')}</div>}
  </div>
}

export function QuoteCard() {
  const q = ofDay(QUOTES, todayISO())
  return <figure className="card day-quote"><blockquote>{q.text}</blockquote>{q.by && <figcaption>{q.by}</figcaption>}</figure>
}

export function TipCard() {
  const x = ofDay(TIPS, todayISO())
  return <div className="card day-tip">
    <CardHead icon="lightbulb" tint="var(--yellow)" title={t('Tip of the day')} />
    <p>{x.text}</p>
    <a className="small" href={x.url} target="_blank" rel="noopener noreferrer">{x.source}</a>
  </div>
}
