// The rest as a bar between the sets (Compact layout): it sits under the set it follows, fills in
// blue as the time runs down and carries the same controls as the docked bar (RestTimer.jsx):
// tap the clock to set it, −15 s, +15 s, pause, Skip. The docked bar steps aside while this one is
// on screen and comes back when it is scrolled away, so the clock is never out of sight.
import { useEffect, useRef, useState } from 'react'
import { useUI } from '../store/useUI.js'
import { t } from '../lib/i18n.js'
import { REST_MAX } from '../lib/duration.js'
import { adjustRestSheet } from './RestTimer.jsx'
import Icon from './Icon.jsx'

const clock = sec => Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0')

/** Whether the running rest belongs under set `set` of exercise `idx`. A switch-sides pause does too. */
export const restIsAt = (timer, idx, set) => !!timer && timer.forIdx === idx && timer.forSet === set

export default function SetRestBar({ idx, set }) {
  const timer = useUI(s => (restIsAt(s.timer, idx, set) ? s.timer : null))
  const busy = useUI(s => !!(s.work || s.countIn))
  const on = !!timer && !busy
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!on || !el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => document.body.classList.toggle('rest-inline', e.isIntersecting && e.intersectionRatio > .6), { threshold: [0, .6, 1] })
    io.observe(el)
    return () => { io.disconnect(); document.body.classList.remove('rest-inline') }
  }, [on])
  // Ready counts on from the end of the rest, as the docked bar does (#1979).
  const readyAt = on && timer.ready ? timer.endsAt : null
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (readyAt == null) return
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [readyAt])
  if (!on) return null
  const { addRest, skipRest, pauseRest, resumeRest } = useUI.getState()
  const pct = Math.max(0, Math.min(1, (timer.left ?? timer.total) / timer.total))
  const time = timer.ready ? '+' + clock(Math.max(0, Math.floor((now - (timer.endsAt || now)) / 1000))) : clock(timer.left)
  const word = timer.kind === 'switch' ? t('Switch sides') : timer.ready ? t('Ready') : timer.paused ? t('Paused') : null
  return <div ref={ref} className={'setrest' + (timer.ready ? ' ready' : '') + (timer.paused ? ' paused' : '')} role="group" aria-label={t('Rest')}>
    <i className="setrest-fill" aria-hidden="true" style={{ transform: `scaleX(${timer.ready ? 0 : pct})` }} />
    <button type="button" aria-label={t('Less time') + ', ' + t('{0} seconds', 15)} onClick={() => addRest(-15)}>−15</button>
    <button type="button" className="setrest-t" onClick={adjustRestSheet} aria-label={(timer.ready ? t('Ready') : time) + '. ' + t('Change the time left')}>
      {word && <span className="setrest-w">{word}</span>}{time}
    </button>
    <button type="button" aria-label={t('More time') + ', ' + t('{0} seconds', 15)} disabled={!timer.ready && timer.left >= REST_MAX} onClick={() => addRest(15)}>+15</button>
    {!timer.ready && <button type="button" aria-label={t(timer.paused ? 'Resume' : 'Pause')} aria-pressed={!!timer.paused} onClick={timer.paused ? resumeRest : pauseRest}><Icon name={timer.paused ? 'play' : 'pause'} /></button>}
    <button type="button" aria-label={t(timer.ready ? 'Dismiss' : 'Skip')} onClick={() => skipRest()}><Icon name={timer.ready ? 'xmark' : 'skipForward'} /></button>
  </div>
}
