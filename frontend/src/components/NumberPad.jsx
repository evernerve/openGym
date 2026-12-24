// The number pad of the Compact workout layout: digits, − and + in the exercise's own steps, and
// Next. It takes the place of the phone's keyboard for the fields of a set (they ask for none,
// inputMode="none") and of the − and + on every row. A hardware keyboard still types as always.
//
// It edits the focused field the way a keyboard would, an input event on the field itself, so
// NumberField's own reading of what is typed decides everything. − and + press the row's own
// steppers, which are in the page but not drawn in this layout (index.css .dense).
//
// The number a field opens on is replaced by the first key. NumberField does that by selecting it,
// but on a phone a selection brings up Android's Cut / Copy / Paste bar over the row. So here the
// caret goes to the end and the field is only marked (data-fresh, drawn as a tint).
import { useEffect, useRef, useState } from 'react'
import { t } from '../lib/i18n.js'
import { localiseNumber } from '../lib/number-input.js'
import Icon from './Icon.jsx'

/** How long it takes to float away (index.css .numpad.out). */
const PAD_OUT_MS = 200
const FIELD = '.workout-list.dense .stp .num'
const isField = el => !!el?.matches?.(FIELD)

/** The field Next goes to: the one after `el`, leaving out the rows that are already done. */
export function nextField(el, root = document) {
  const all = [...root.querySelectorAll(FIELD)]
  return all.slice(all.indexOf(el) + 1).find(x => !x.closest('.setrow.done, .subrow.done')) || null
}

/** The next key replaces the whole number, without a selection to show for it. */
export function markFresh(el) {
  el.setSelectionRange(el.value.length, el.value.length)
  el.dataset.fresh = '1'
}

/** Put `text` in at the caret, or with null take one character (or the selection) away. A fresh field is replaced whole. */
export function typeInto(el, text) {
  const fresh = !!el.dataset.fresh
  delete el.dataset.fresh
  let from = fresh ? 0 : el.selectionStart ?? el.value.length
  const to = fresh ? el.value.length : el.selectionEnd ?? from
  if (text == null && from === to) from = Math.max(0, from - 1)
  el.setRangeText(text ?? '', from, to, 'end')
  el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: text == null ? 'deleteContentBackward' : 'insertText', data: text }))
}

export default function NumberPad() {
  const [el, setEl] = useState(null)
  // The field it was opened for, while the pad floats away. Its keys are dead by then.
  const [leaving, setLeaving] = useState(null)
  const pad = useRef(null)
  useEffect(() => {
    // On the window, so it runs after NumberField's own focus handler has selected the number.
    const into = e => { const f = isField(e.target); if (f) markFresh(e.target); setEl(f ? e.target : null) }
    const out = e => { delete e.target.dataset?.fresh; if (!isField(e.relatedTarget)) setEl(null) }
    // A hardware keyboard replaces it too: a real selection, for the one key that does.
    const key = e => {
      if (!e.target.dataset?.fresh || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key.length === 1 || e.key === 'Backspace') e.target.select()
      if (e.key !== 'Shift') delete e.target.dataset.fresh
    }
    window.addEventListener('focusin', into)
    window.addEventListener('focusout', out)
    window.addEventListener('keydown', key, true)
    return () => { window.removeEventListener('focusin', into); window.removeEventListener('focusout', out); window.removeEventListener('keydown', key, true) }
  }, [])
  // The field stays clear of the pad.
  useEffect(() => {
    if (!el) return
    document.body.classList.add('numpad-on')
    const covered = el.getBoundingClientRect().bottom > window.innerHeight - (pad.current?.offsetHeight || 0) - 12
    if (covered) el.scrollIntoView?.({ block: 'center' })
    return () => { document.body.classList.remove('numpad-on'); setLeaving(el) }
  }, [el])
  useEffect(() => {
    if (!leaving) return
    const gone = setTimeout(() => setLeaving(null), PAD_OUT_MS)
    return () => clearTimeout(gone)
  }, [leaving])
  if (!el) return leaving ? <Pad key="pad" el={leaving} leaving /> : null
  return <Pad key="pad" el={el} pad={pad} />
}

function Pad({ el, pad, leaving = false }) {
  const steps = [...(el.closest('.stp')?.children || [])].filter(x => x.tagName === 'BUTTON')
  const step = b => { b?.click(); requestAnimationFrame(() => { if (document.activeElement === el) markFresh(el) }) }
  const next = () => { const to = nextField(el); if (to) to.focus({ preventScroll: true }); else el.blur() }
  const digit = d => <button key={d} type="button" onClick={() => typeInto(el, d)}>{d}</button>
  const point = localiseNumber('0.5')[1]
  return <div className={'numpad' + (leaving ? ' out' : '')} ref={pad} inert={leaving} role="group" aria-label={el.getAttribute('aria-label') || undefined}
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
