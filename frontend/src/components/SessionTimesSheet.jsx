// The day, start and end of the workout in progress (lib/session-times.ts), from its ⋯ menu or a tap on
// its clock.
import { useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { deviceZone } from '../lib/finish-workout.ts'
import { todayISO } from '../lib/format.ts'
import { t } from '../lib/i18n.js'
import { putTimes, readTimes, timesOf } from '../lib/session-times.ts'
import DateField from './DateField.jsx'
import { Button, Row, Section, Switch } from './ui.jsx'

const WHY = {
  date: () => t('Pick a day up to today'),
  future: () => t('That’s still in the future. Try an earlier start.'),
  long: () => t('That’s more than a day. Keep it to 24 hours or less.'),
}

export function SessionTimes({ close }) {
  const A = useStore(s => s.S.active)
  const update = useStore(s => s.update)
  const [v, setV] = useState(() => timesOf(A))
  if (!A) return null
  const set = k => x => setV(old => ({ ...old, [k]: x }))
  // A workout of another day is not still going on.
  const setDate = date => setV(old => ({ ...old, date, running: old.running && date === todayISO() }))
  const save = () => {
    const read = readTimes(A, v)
    if (read.problem) { useUI.getState().toast(WHY[read.problem]()); return }
    update(s => { if (s.active?.id === A.id) putTimes(s.active, read, deviceZone()) })
    close()
  }
  return <>
    <h3>{t('Date and times')}</h3>
    <Section>
      <Row icon="calendar" iconTint="var(--red)" title={t('Date')}><DateField compact value={v.date} max={todayISO()} onChange={setDate} label={t('Date')} /></Row>
      <Row icon="clock" iconTint="var(--blue)" title={t('Start time')}><input type="time" className="timef" aria-label={t('Start time')} value={v.start} onChange={e => set('start')(e.target.value)} /></Row>
      {!A.backfill && <Row icon="play" iconTint="var(--green)" title={t('Still running')}><Switch checked={v.running} onChange={set('running')} /></Row>}
      {!v.running && <Row icon="flag" iconTint="var(--orange)" title={t('End time')}><input type="time" className="timef" aria-label={t('End time')} value={v.end} onChange={e => set('end')(e.target.value)} /></Row>}
    </Section>
    {!A.backfill && !v.running && <div className="muted small" style={{ margin: '-6px 0 14px' }}>{t('You can keep logging sets. Finish saves the workout with this end.')}</div>}
    <Button variant="primary" onClick={save}>{t('Save')}</Button>
  </>
}

export const sessionTimesSheet = () => useUI.getState().openSheet(close => <SessionTimes close={close} />)
