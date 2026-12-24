import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { t, tn } from '../lib/i18n.js'
import { DayNoteRow, workoutDetailSheet, workoutOptionsSheet, logPastWorkoutSheet, calendarSheet, menuSheet } from '../sheets.jsx'
import { Button } from '../components/ui.jsx'
import Icon from '../components/Icon.jsx'
import EmptyState from '../components/EmptyState.jsx'
import HistoryCard, { monthName } from '../components/HistoryCard.jsx'
import { byMonth } from '../lib/history-cards.ts'
import { dayNoteOf } from '../lib/day-notes.js'
import { reportSheet } from '../components/ReportSheet.jsx'
import { recoverySessionsOf } from '../lib/recovery-sessions.js'
import { recoverySheet, RecoveryRow } from '../components/RecoverySheet.jsx'
import { activitiesOf } from '../lib/activities.js'
import { todayISO } from '../lib/format.ts'
import { ActivityRow, activitySheet } from '../components/ActivitySheet.jsx'

// Newest first: every workout, and in between them the days off you left a note on (#261) and the
// recovery sessions (sauna, ice bath, lib/recovery-sessions.js). A note on a day that has a workout
// too stays in the day sheet; the workout speaks for that day. A recovery session is always its own row,
// and so is an activity (a run, a match: lib/activities.js).
export function historyRows(S) {
  const trained = new Set((S.workouts || []).map(w => w?.d))
  const notes = Object.keys(S.dayNotes || {}).filter(d => !trained.has(d)).map(d => ({ d, note: dayNoteOf(S, d) })).filter(x => x.note)
  const rows = [...(S.workouts || []).map(w => ({ d: w.d, w })), ...notes, ...recoverySessionsOf(S).map(r => ({ d: r.d, rec: r })), ...activitiesOf(S).map(a => ({ d: a.d, act: a }))]
  // Stable, so workouts keep the order they are stored in (by day, then start) within a day.
  return rows.map((r, i) => [r, i]).sort((a, b) => (a[0].d < b[0].d ? 1 : a[0].d > b[0].d ? -1 : b[1] - a[1])).map(([r]) => r)
}

// The list grows as it is scrolled: the first PAGE rows, then PAGE more whenever its end comes
// within a screen or so. A 400-workout history rendered every row (some 1500 components) on each
// open. How far it had grown is kept for the session, so coming back (the back button, the edge
// swipe) renders the same rows and the page lands where it was scrolled to.
export const HISTORY_PAGE = 30
const openCardMenu = w => workoutOptionsSheet(w, { card: true })
let grownTo = HISTORY_PAGE

export default function History() {
  const nav = useNavigate()
  const S = useStore(s => s.S)
  const rows = useMemo(() => historyRows(S), [S.workouts, S.dayNotes, S.recoverySessions, S.activities]) // eslint-disable-line react-hooks/exhaustive-deps
  // How many workouts each month holds, over the whole log, not only the rows drawn so far.
  const perMonth = useMemo(() => new Map(byMonth(rows).map(g => [g.month, g.rows.filter(r => r.w).length])), [rows])
  const first = rows.find(r => r.w)?.w
  const [shown, setShown] = useState(() => Math.max(HISTORY_PAGE, grownTo))
  const end = useRef(null)
  const more = rows.length > shown
  useEffect(() => { grownTo = Math.max(grownTo, shown) }, [shown])
  useEffect(() => {
    if (!more) return
    const IO = typeof window !== 'undefined' ? window.IntersectionObserver : undefined
    // Without an observer (an old engine) the list is simply whole, as before.
    if (typeof IO !== 'function') { setShown(Infinity); return }
    const io = new IO(es => { if (es.some(e => e.isIntersecting)) setShown(n => n + HISTORY_PAGE) }, { rootMargin: '0px 0px 1200px 0px' })
    if (end.current) io.observe(end.current)
    return () => io.disconnect()
  }, [more, shown])
  // The calendar beside it; everything else that reads or adds to the log is one menu.
  const openMenu = () => menuSheet({
    custom: 'history', title: t('History'),
    items: [
      { id: 'activity', icon: 'figureRun', label: t('Log an activity'), sub: t('A run, a ride, a match'), onClick: () => activitySheet({ day: todayISO() }) },
      { id: 'recovery', icon: 'sparkles', label: t('Log recovery'), sub: t('Sauna, ice bath, massage, mobility'), onClick: () => recoverySheet() },
      { id: 'journal', icon: 'clipboard', label: t('Journal'), sub: t('Every note you wrote, in one place.'), onClick: () => nav('/journal') },
      { id: 'report', icon: 'note', label: t('Performance report'), disabled: !S.workouts.length, onClick: reportSheet },
    ],
  })
  return <>
    <div className="hdr tab-hdr">
      <div><h1>{t('History')}</h1><div className="sub">{tn('{0} workout', '{0} workouts', S.workouts.length)}</div></div>
      <div className="row" style={{ gap: 8 }}>
        <button className="iconbtn" onClick={() => calendarSheet()} aria-label={t('Calendar')} title={t('Calendar')}><Icon name="calendar" /></button>
        <button className="iconbtn" onClick={openMenu} aria-label={t('More')} title={t('More')}><Icon name="more" /></button>
      </div>
    </div>
    {rows.length > 0 && <Button icon="plus" data-tour="history-add" onClick={logPastWorkoutSheet} style={{ marginBottom: 12 }}>{t('Log a past workout')}</Button>}
    {rows.length ? <>{byMonth(more ? rows.slice(0, shown) : rows).map(g => <section key={g.month} className="hmonth">
      <div className="hmonth-h"><h2>{monthName(g.month)}</h2>{perMonth.get(g.month) > 0 && <span>{tn('{0} workout', '{0} workouts', perMonth.get(g.month))}</span>}</div>
      <div className="list">{g.rows.map(r => r.w
        ? <HistoryCard key={r.w.id} w={r.w} tour={r.w === first ? 'history-row' : undefined} onOpen={workoutDetailSheet} onMenu={openCardMenu} />
        : r.rec ? <RecoveryRow key={'rec-' + r.rec.id} r={r.rec} />
        : r.act ? <ActivityRow key={'act-' + r.act.id} a={r.act} />
        : <DayNoteRow key={'note-' + r.d} iso={r.d} note={r.note} />)}</div>
    </section>)}
      {more && <div ref={end} aria-hidden="true" style={{ height: 1 }} />}</>
      : <EmptyState icon="history" text={t('No workouts yet. Your first one will land here.')}>
        <Button variant="tinted" icon="plus" data-tour="history-add" onClick={logPastWorkoutSheet}>{t('Log a past workout')}</Button>
        <div style={{ height: 8 }} />
        <Button variant="ghost" icon="sparkles" onClick={() => recoverySheet()}>{t('Log recovery')}</Button>
      </EmptyState>}
  </>
}
