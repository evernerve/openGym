// The number pad of the Compact workout layout: digits, − and + in the exercise's own steps, and
// Next. It takes the place of the phone's keyboard for the fields of a set (they ask for none,
// inputMode="none") and of the − and + on every row. A hardware keyboard still types as always.
//
// It edits the focused field the way a keyboard would, an input event on the field itself, so
// NumberField's own reading of what is typed decides everything. − and + press the row's own
// steppers, which are in the page but not drawn in this layout (index.css .dense).
import { useEffect, useRef, useState } from 'react'
import { t } from '../lib/i18n.js'
import { localiseNumber } from '../lib/number-input.js'
import Icon from './Icon.jsx'

const FIELD = '.workout-list.dense .stp .num'
const isField = el => !!el?.matches?.(FIELD)

/** The field Next goes to: the one after `el`, leaving out the rows that are already done. */
export function nextField(el, root = document) {
  const all = [...root.querySelectorAll(FIELD)]
  return all.slice(all.indexOf(el) + 1).find(x => !x.closest('.setrow.done, .subrow.done')) || null
}

/** Put `text` in at the caret, or with null take one character (or the selection) away. */
export function typeInto(el, text) {
  let from = el.selectionStart ?? el.value.length
  const to = el.selectionEnd ?? from
  if (text == null && from === to) from = Math.max(0, from - 1)
  el.setRangeText(text ?? '', from, to, 'end')
  el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: text == null ? 'deleteContentBackward' : 'insertText', data: text }))
}

export default function NumberPad() {
  const [el, setEl] = useState(null)
  const pad = useRef(null)
  useEffect(() => {
    const into = e => setEl(isField(e.target) ? e.target : null)
    const out = e => { if (!isField(e.relatedTarget)) setEl(null) }
    document.addEventListener('focusin', into)
    document.addEventListener('focusout', out)
    return () => { document.removeEventListener('focusin', into); document.removeEventListener('focusout', out) }
  }, [])
  // The field stays clear of the pad.
  useEffect(() => {
    if (!el) return
    document.body.classList.add('numpad-on')
    const covered = el.getBoundingClientRect().bottom > window.innerHeight - (pad.current?.offsetHeight || 0) - 12
    if (covered) el.scrollIntoView?.({ block: 'center' })
    return () => document.body.classList.remove('numpad-on')
  }, [el])
  if (!el) return null
  const steps = [...(el.closest('.stp')?.children || [])].filter(x => x.tagName === 'BUTTON')
  const step = b => { b?.click(); requestAnimationFrame(() => { if (document.activeElement === el) el.select() }) }
  const next = () => { const to = nextField(el); if (to) to.focus({ preventScroll: true }); else el.blur() }
  const digit = d => <button key={d} type="button" onClick={() => typeInto(el, d)}>{d}</button>
  const point = localiseNumber('0.5')[1]
  return <div className="numpad" ref={pad} role="group" aria-label={el.getAttribute('aria-label') || undefined}
    // Keeps the field focused while its keys are pressed.
    onMouseDown={e => e.preventDefault()}>
    {['1', '2', '3'].map(digit)}
    <button type="button" className="fn" aria-label={t('Close')} onClick={() => el.blur()}><Icon name="chevronDown" /></button>
    {['4', '5', '6'].map(digit)}
    <div className="fn pair">
      <button type="button" aria-label={t('Decrease')} disabled={!steps.length} onClick={() => step(steps[0])}><Icon name="minus" /></button>
      <button type="button" aria-label={t('Increase')} disabled={!steps.length} onClick={() => step(steps.at(-1))}><Icon name="plus" /></button>
    </div>
    {['7', '8', '9'].map(digit)}
    <button type="button" className="fn next" onClick={next}>{t('Next')}</button>
    {el.dataset.dec ? <button type="button" onClick={() => typeInto(el, point)}>{point}</button> : <span />}
    {digit('0')}
    <button type="button" aria-label={t('Delete')} onClick={() => typeInto(el, null)}>⌫</button>
  </div>
}
