// The way back to a workout you stepped away from: a bar over the tabs with its name and running
// time. A past workout being edited or logged after the fact has no clock to run.
import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { t } from '../lib/i18n.js'
import Elapsed from './Elapsed.jsx'

export default function ResumeBar() {
  const nav = useNavigate()
  const loc = useLocation()
  const active = useStore(s => s.S.active)
  const from = useRef(null)
  const show = !!active && loc.pathname !== '/workout'
  // Everything that sits above the tabs moves up by the bar's height (index.css --resume-h).
  useEffect(() => {
    document.body.classList.toggle('has-resume', show)
    return () => document.body.classList.remove('has-resume')
  }, [show])
  if (!show) return null
  const editing = !!active.editingWorkoutId
  const clock = !editing && !active.backfill && active.start > 0
  const word = editing ? t('Edit workout') : t('Resume')
  // A swipe up opens it as a tap does.
  const start = e => { from.current = e.clientY }
  const move = e => { if (from.current != null && from.current - e.clientY > 16) { from.current = null; nav('/workout') } }
  const end = () => { from.current = null }
  return <button type="button" className="resume-bar" onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onClick={() => nav('/workout')} aria-label={active.name ? word + ', ' + active.name : word}>
    <i className="resume-grip" aria-hidden="true" />
    <span className="grow">{active.name || t('Workout')}</span>
    <span className="resume-t">{clock ? <Elapsed start={active.start} pausedAt={active.endSet || active.pausedAt} /> : word}</span>
  </button>
}
