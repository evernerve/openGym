// The rest between the sets (Compact layout), the way Strong draws it. Under every set there is a
// thin line with the rest that follows it, also while nothing runs; a tap changes it for that set.
// While it runs the line is a full bar that empties with the time, and a tap sets the time left.
// The controls (−15 s, +15 s, pause, Skip) stay on the docked bar at the bottom (RestTimer.jsx).
import { useUI } from '../store/useUI.js'
import { useStore } from '../store/useStore.js'
import { lookOf } from '../lib/look.ts'
import { t } from '../lib/i18n.js'
import { adjustRestSheet } from './RestTimer.jsx'

const clock = sec => Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0')

/** Whether the running rest belongs under set `set` of exercise `idx`. A switch-sides pause does too. */
export const restIsAt = (timer, idx, set) => !!timer && timer.forIdx === idx && timer.forSet === set

/** `sec`: the rest planned after this set (0 = none, null = no line), `onEdit`: opens the choice of it, `done`: the set is ticked. */
export default function SetRestBar({ idx, set, sec = null, onEdit, done, name }) {
  const line = useStore(s => lookOf(s.S).rest)
  const timer = useUI(s => (restIsAt(s.timer, idx, set) && !s.timer.ready && !s.work && !s.countIn ? s.timer : null))
  if (!timer) return sec == null || !line ? null : <button type="button" className={'setrest-idle' + (done ? ' done' : '') + (sec > 0 ? '' : ' off')} onClick={onEdit}
    aria-label={[name, t('Rest after this set'), sec > 0 ? clock(sec) : t('No timer')].filter(Boolean).join(', ')}>
    <span>{sec > 0 ? clock(sec) : t('No timer')}</span>
  </button>
  const pct = Math.max(0, Math.min(1, (timer.left ?? timer.total) / timer.total))
  const word = timer.kind === 'switch' ? t('Switch sides') : timer.paused ? t('Paused') : null
  const text = (word ? word + ' ' : '') + clock(timer.left)
  // The words twice: dark on the empty part, white on the full one, cut where the bar ends.
  return <button type="button" className={'setrest' + (timer.paused ? ' paused' : '')} onClick={adjustRestSheet}
    aria-label={t('Rest') + ' ' + text + '. ' + t('Change the time left')}>
    <span className="setrest-t">{text}</span>
    <i className="setrest-fill" aria-hidden="true" style={{ '--left': pct }}><span className="setrest-t">{text}</span></i>
  </button>
}
