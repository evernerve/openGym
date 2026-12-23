// The cards at the top of Profile: what you have done so far, this week or month of it, and a line and a tip
// for the day. The numbers come from lib/, the cards only draw them.
import { useMemo } from 'react'
import { dateLocale, t, tn } from '../lib/i18n.js'
import { fmtDate, fmtNum, fmtVol, todayISO } from '../lib/format.ts'
import { lifetimeVolume } from '../lib/history.ts'
import { lifetimeTotals } from '../lib/lifetime.js'
import { periodBars, periodMuscles } from '../lib/profile-summary.ts'
import { MUSCLE_NAME } from '../lib/muscles.ts'
import { QUOTES, TIPS, ofDay } from '../lib/daily-lines.ts'
import { calendarSheet } from '../sheets.jsx'
import { tappable } from '../lib/use-sheet-keyboard.js'
import { BarRow } from './StatBars.jsx'
import { BodyPicture } from './MiniBodyMap.jsx'
import CardHead from './CardHead.jsx'
import { Segmented } from './ui.jsx'

/** Week or month, for every card below that looks at one. */
export const PeriodToggle = ({ period, onChange }) => <Segmented className="profile-period" value={period} onChange={onChange}
  options={[{ value: 'week', label: t('Week') }, { value: 'month', label: t('Month') }]} />

export function NumbersCard({ S, streak, tally, period = 'week' }) {
  const totals = useMemo(() => lifetimeTotals(S), [S.workouts]) // eslint-disable-line react-hooks/exhaustive-deps
  const lifted = useMemo(() => lifetimeVolume(S), [S.workouts, S.unit]) // eslint-disable-line react-hooks/exhaustive-deps
  const today = todayISO()
  // The plan is a weekly one, so a month has its count alone.
  const { done, planned } = period === 'month' ? { done: periodBars(S, period, today, 1)[0].n, planned: 0 } : tally
  return <div className="kpis" data-profile-numbers>
    <div className="tile"><div className="l">{t('Workouts')}</div><div className="v">{fmtNum(totals.workouts)}</div></div>
    <div className="tile tap" {...tappable(() => calendarSheet())}><div className="l">{t('Week streak')}</div><div className="v">{streak.current}</div></div>
    <div className="tile"><div className="l">{period === 'month' ? t('This month') : t('This week')}</div><div className="v">{done}{planned > 0 && <span className="muted"> / {planned}</span>}</div></div>
    {lifted > 0 && <div className="tile wide"><div className="l">{t('Lifted in total')}</div><div className="v">{fmtVol(Math.round(lifted), S.unit)}</div>
      <div className="small muted">{[tn('{0} set', '{0} sets', totals.sets), ...(totals.hours >= 1 ? [t('{0} h', fmtNum(Math.round(totals.hours)))] : [])].join(' · ')}</div>
    </div>}
  </div>
}

const barLabel = (key, period) => (period === 'month' ? new Date(key + 'T12:00:00').toLocaleDateString(dateLocale(), { month: 'short' }) : fmtDate(key))

/** The last eight weeks or months as bars, each with its count; the dashed line is this week's plan. */
export function WorkoutBarsCard({ S, period = 'week', planned: perWeek = 0 }) {
  const today = todayISO()
  const bars = useMemo(() => periodBars(S, period, today), [S.workouts, S.weekStart, period, today]) // eslint-disable-line react-hooks/exhaustive-deps
  const planned = period === 'month' ? 0 : perWeek
  const title = period === 'month' ? t('Workouts per month') : t('Workouts per week')
  if (!bars.some(b => b.n)) return null
  const top = Math.max(planned, ...bars.map(b => b.n), 1)
  return <div className="card weeks-card">
    <h2>{title}</h2>
    <div className="wbars" role="img" aria-label={title + ': ' + bars.map(b => barLabel(b.key, period) + ' ' + b.n).join(', ')}>
      {planned > 0 && <span className="wbars-plan" style={{ '--h': planned / top }} />}
      {bars.map(b => <span key={b.key} className={'wbar' + (b.current ? ' now' : '')}>
        <span className="wbar-n">{b.n || ''}</span><span className="wbar-f" style={{ '--h': b.n / top }} />
      </span>)}
    </div>
    <div className="wbars-x" aria-hidden="true">{bars.map((b, i) => <span key={b.key}>{(bars.length - 1 - i) % 2 ? '' : barLabel(b.key, period)}</span>)}</div>
  </div>
}

const TOP = 5
export function MusclesCard({ S, period = 'week', onOpen }) {
  const today = todayISO()
  const { load, top } = useMemo(() => periodMuscles(S, period, today), [S.workouts, S.weekStart, period, today]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!S.workouts.length) return null
  return <div className="card tap-host week-muscles">
    <CardHead title={period === 'month' ? t('Muscles this month') : t('Muscles this week')} open={{ onClick: onOpen }} />
    {top.length ? <div className="week-muscles-b">
      <span aria-hidden="true"><BodyPicture load={load} body={S.body} height={132} /></span>
      <div className="sbar-list">{top.slice(0, TOP).map(m => <BarRow key={m.slug} label={t(MUSCLE_NAME[m.slug])} tone="acc" fill={m.n / top[0].n} value={tn('{0} set', '{0} sets', Math.round(m.n * 10) / 10)} />)}</div>
    </div> : <div className="muted small">{period === 'month' ? t('Nothing trained yet this month.') : t('Nothing trained yet this week.')}</div>}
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
