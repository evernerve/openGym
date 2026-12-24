// A workout in History: its name and day, how long, how much and how many records, then every
// exercise with its sets and the best one.
import { memo, useMemo } from 'react'
import { useStore } from '../store/useStore.js'
import { cardLines } from '../lib/history-cards.ts'
import { recordsOf } from '../lib/imported-records.ts'
import { setLabel, sessionVolume, workoutDuration } from '../lib/history.ts'
import { viewEntry, exUnitOf } from '../lib/ex-unit.js'
import { speedUnitOf } from '../lib/speed.js'
import { EXIDX } from '../lib/exercises.ts'
import { exerciseNameFor, exerciseNameClass, dateLocale, t, tn } from '../lib/i18n.js'
import { fmtDate, fmtDur, fmtVol } from '../lib/format.ts'
import { workoutMediaCount } from './WorkoutMedia.jsx'
import { workoutGymLabel } from '../lib/gym-inventory.ts'
import { lookOf } from '../lib/look.ts'
import { useHold } from '../lib/use-hold.js'
import Icon from './Icon.jsx'

function HistoryCard({ w, onOpen, onMenu, tour }) {
  // Held anywhere, the card opens its options, the same ones as its ⋯.
  const hold = useHold(onMenu && (() => onMenu(w)), '.iconbtn')
  const S = useStore(s => s.S)
  const look = lookOf(S)
  const records = recordsOf(S, w)
  const lines = useMemo(() => cardLines(w, records), [w, records])
  const ms = workoutDuration(w), vol = sessionVolume(w, S)
  const prs = records.length
  const media = workoutMediaCount(w), gym = workoutGymLabel(S, w)
  // The set as its exercise shows it: a lift kept in lb reads in lb (lib/ex-unit.js).
  const best = l => {
    if (!l.best) return ''
    const e = viewEntry(S, { ...l.entry, sets: [l.best] })
    return setLabel(l.id, { ...e.sets[0], rir: undefined, rpe: undefined }, e.target, speedUnitOf(S), exUnitOf(S, l.id))
  }
  return <div className="card tap-host hcard" data-tour={tour} {...hold}>
    <div className="hcard-top">
      {/* The name opens the workout, stretched over the whole card (.tap-main); the menu sits above it. */}
      <button type="button" className="tap-main" aria-haspopup="dialog" onClick={() => onOpen(w)}>
        <span className="hcard-t">{w.name || t('Workout')}</span>
        <span className="hcard-d">{fmtDate(w.d, true)}{gym && <> · {gym}</>}</span>
      </button>
      {onMenu && <button type="button" className="iconbtn" aria-haspopup="dialog" aria-label={t('Workout options')} title={t('Workout options')}
        onClick={() => onMenu(w)}><Icon name="more" /></button>}
    </div>
    {look.histStats && <div className="hcard-n">
      {ms >= 60000 && <span><Icon name="clock" />{fmtDur(ms)}</span>}
      {vol > 0 && <span><Icon name="barbell" />{fmtVol(vol, S.unit)}</span>}
      <span className={prs ? 'on' : ''}><Icon name="trophy" />{prs} PR</span>
      {media > 0 && <span aria-label={tn('{0} photo or video', '{0} photos or videos', media)}><Icon name="image" />{media}</span>}
    </div>}
    {look.histEx && lines.length > 0 && <div className="hcard-x">
      <span className="hcard-h">{t('Exercise')}</span><span className="hcard-h end">{t('Best set')}</span>
      {lines.map((l, i) => <HistoryLine key={i} l={l} ex={EXIDX[l.id]} best={best(l)} />)}
    </div>}
  </div>
}

// An exercise of your own that was deleted since keeps the name its sets were left with.
const HistoryLine = ({ l, ex, best }) => <>
  <span className="hcard-e">{l.sets} × {ex ? <span className={exerciseNameClass(ex)}>{exerciseNameFor(ex)}</span> : (l.entry.n || t('Unknown exercise'))}</span>
  <span className="hcard-b end">{l.pr && <Icon name="trophy" />}{best}</span>
</>

export default memo(HistoryCard)

/** "December 2026" */
export const monthName = month => {
  const s = new Date(month + '-15T12:00:00').toLocaleDateString(dateLocale(), { month: 'long', year: 'numeric' })
  return s.charAt(0).toLocaleUpperCase() + s.slice(1)
}
