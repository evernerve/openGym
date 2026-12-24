// Which exercises of this workout are one superset (lib/superset-group.ts): tick them, wherever they
// stand. The exercise the sheet was opened from is always in it.
import { useState } from 'react'
import { useUI } from '../store/useUI.js'
import { t, exerciseNameClass, exerciseNameFor } from '../lib/i18n.js'
import { exOr } from '../lib/exercises.ts'
import { supersetOf } from '../lib/superset-group.ts'
import Icon from './Icon.jsx'
import { Button } from './ui.jsx'

export function SupersetSheet({ entries, index, onDone, close }) {
  const [picked, setPicked] = useState(() => supersetOf(entries, index))
  const wasOne = supersetOf(entries, index).length > 1
  const done = list => { close(); onDone(list) }
  return <>
    <h3 style={{ marginBottom: 2 }}>{t('Superset')}</h3>
    <div className="muted small" style={{ marginBottom: 12 }}>{t('Tick the exercises you do back to back.')}</div>
    <div className="list menu-list">
      {entries.map((e, i) => {
        const ex = exOr(e.id), on = picked.includes(i)
        return <button key={i} type="button" className="item menu-item ss-pick" role="checkbox" aria-checked={on} disabled={i === index}
          onClick={() => setPicked(on ? picked.filter(x => x !== i) : [...picked, i])}>
          <span className={'grow tt ' + exerciseNameClass(ex)}>{exerciseNameFor(ex)}</span>
          <span className={'menu-on' + (on ? ' is-on' : '')}><Icon name="check" /></span>
        </button>
      })}
    </div>
    <div style={{ height: 14 }} />
    <Button variant="primary" onClick={() => done(picked)}>{t('Done')}</Button>
    {wasOne && <><div style={{ height: 8 }} /><Button onClick={() => done([])}>{t('Unpair')}</Button></>}
  </>
}

export const supersetSheet = opts => useUI.getState().openSheet(close => <SupersetSheet {...opts} close={close} />)
