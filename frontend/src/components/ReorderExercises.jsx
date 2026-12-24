// Holding an exercise in a workout folds every exercise to one line, like Strong. The held one follows
// the finger at once; letting go only drops it, so others can be moved too. Done keeps the order,
// Cancel or Back leaves the workout as it was.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { t } from '../lib/i18n.js'
import { setOverlayBack } from '../lib/back.js'
import { useListReorder, moved } from '../lib/use-list-reorder.js'
import { exOr } from '../lib/exercises.ts'
import { exerciseNameFor, exerciseNameClass } from '../lib/i18n.js'
import { Button } from './ui.jsx'
import { Thumb } from './Media.jsx'
import Icon from './Icon.jsx'

const ROW = 60

/** `units`: the entry indexes of each exercise or superset. `start`: { unit, pointerId, y } of the hold. */
export default function ReorderExercises({ entries, units, start, onDone, onCancel }) {
  const [order, setOrder] = useState(() => units.map((_, i) => i))
  const r = useListReorder(order.length, (from, to) => setOrder(o => moved(o, from, to)))
  const box = useRef(null)
  // The list opens with the held row under the finger, and settles to the top once it is let go.
  const [lead, setLead] = useState(0)
  useLayoutEffect(() => {
    if (!start) return
    const below = start.y - box.current.firstElementChild.offsetHeight - (start.unit + .5) * ROW
    // Set on the element as well: the drag measures the rows now, before the next render.
    const list = box.current.lastElementChild
    list.style.transition = 'none'
    list.style.marginTop = Math.max(0, below) + 'px'
    setLead(Math.max(0, below))
    box.current.scrollTop = Math.max(0, -below)
    requestAnimationFrame(() => { list.style.transition = '' })
    r.lift(start.unit, start.pointerId, start.y, () => setLead(0))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const cancel = useRef(onCancel)
  cancel.current = onCancel
  useEffect(() => {
    setOverlayBack(() => { cancel.current(); return true })
    return () => setOverlayBack(null)
  }, [])
  return createPortal(<div className="wk-order" role="dialog" aria-modal="true" aria-label={t('Reorder exercises')} ref={box}>
    <div className="wk-order-h">
      <Button size="sm" variant="ghost" onClick={onCancel}>{t('Cancel')}</Button>
      <b>{t('Reorder exercises')}</b>
      <Button size="sm" variant="primary" onClick={() => onDone(order)}>{t('Done')}</Button>
    </div>
    <div className="wk-order-l" style={{ marginTop: lead }}>
      <div ref={r.listRef}>
        {order.map((u, i) => {
          const exs = units[u].map(x => exOr(entries[x].id))
          return <div key={u} className="wk-order-r" data-reorder-row data-reorder-key={u} style={r.rowStyle(i)} {...r.press(i)}>
            <Thumb ex={exs[0]} />
            <span className="wk-order-n">{exs.map((ex, k) => <span key={k} className={exerciseNameClass(ex)}>{k > 0 && ' + '}{exerciseNameFor(ex)}</span>)}</span>
            <button type="button" className="lay-grip" aria-label={t('Move {0}', exs.map(exerciseNameFor).join(' + '))} {...r.handle(i)}><Icon name="grip" /></button>
          </div>
        })}
      </div>
    </div>
  </div>, document.body)
}
