// @vitest-environment happy-dom
import { act, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import SetRestBar, { restIsAt } from './SetRestBar.jsx'
import NumberPad, { nextField, typeInto } from './NumberPad.jsx'
import { NumberField } from './ui.jsx'
import { useUI } from '../store/useUI.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
let host, root
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host) })
afterEach(async () => { await act(async () => root.unmount()); host.remove(); useUI.setState({ timer: null }); vi.restoreAllMocks() })
const render = el => act(async () => root.render(el))
const press = b => act(async () => b.click())
const btn = name => [...host.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') || b.textContent).startsWith(name))

describe('the rest between the sets', () => {
  const rest = { left: 75, total: 90, endsAt: Date.now() + 75000, forIdx: 1, forSet: 0 }
  it('belongs to the set it follows', () => {
    expect(restIsAt(rest, 1, 0)).toBe(true)
    expect(restIsAt(rest, 1, 1)).toBe(false)
    expect(restIsAt(rest, 0, 0)).toBe(false)
    expect(restIsAt(null, 0, 0)).toBe(false)
  })
  it('is a bar under that set only, and a line with the planned rest under the others', async () => {
    const onEdit = vi.fn()
    useUI.setState({ timer: rest })
    await render(<><SetRestBar idx={1} set={0} sec={90} /><SetRestBar idx={1} set={1} sec={120} onEdit={onEdit} /></>)
    expect(host.querySelectorAll('.setrest').length).toBe(1)
    expect(host.querySelector('.setrest-t').textContent).toBe('1:15')
    const idle = host.querySelectorAll('.setrest-idle')
    expect([...idle].map(b => b.textContent)).toEqual(['2:00'])
    await press(idle[0]); expect(onEdit).toHaveBeenCalled()
  })
  it('is the line again once the rest is over, and says when a set has none', async () => {
    useUI.setState({ timer: { ...rest, left: 0, ready: true } })
    await render(<><SetRestBar idx={1} set={0} sec={90} done /><SetRestBar idx={1} set={1} sec={0} /></>)
    expect(host.querySelector('.setrest')).toBe(null)
    expect([...host.querySelectorAll('.setrest-idle')].map(b => b.textContent)).toEqual(['1:30', 'No timer'])
  })
})

describe('the number pad', () => {
  const step = vi.fn()
  const Weight = ({ onChange }) => { const [v, setV] = useState(60); return <NumberField data-dec="1" value={v} onChange={n => { setV(n); onChange(n) }} /> }
  const Table = ({ onChange }) => <><div className="workout-list dense">
    <div className="setrow"><div className="stp w"><button onClick={() => step(-1)} /><span><Weight onChange={onChange} /></span><button onClick={() => step(1)} /></div></div>
    <div className="setrow done"><div className="stp r"><NumberField value={8} onChange={() => {}} /></div></div>
    <div className="setrow"><div className="stp r"><NumberField value={8} onChange={() => {}} /></div></div>
  </div><NumberPad /></>
  const fields = () => [...host.querySelectorAll('.num')]
  const focus = el => act(async () => { el.focus(); el.dispatchEvent(new FocusEvent('focusin', { bubbles: true })) })

  it('is only there while a set field has the focus', async () => {
    await render(<Table onChange={() => {}} />)
    expect(host.querySelector('.numpad')).toBe(null)
    await focus(fields()[0])
    expect(host.querySelector('.numpad')).toBeTruthy()
  })
  it('types over the number, point included', async () => {
    // happy-dom's setRangeText does not reach React, so the field and its input events are read here.
    const onInput = vi.fn()
    await render(<Table onChange={() => {}} />)
    fields()[0].addEventListener('input', e => onInput(e.target.value))
    await focus(fields()[0])
    fields()[0].setSelectionRange(0, 2)
    for (const k of ['7', '.', '5']) await press([...host.querySelectorAll('.numpad button')].find(b => b.textContent === k))
    expect(fields()[0].value).toBe('7.5')
    expect(onInput.mock.calls.map(c => c[0])).toEqual(['7', '7.', '7.5'])
  })
  // On Android a selection brings up the Cut / Copy / Paste bar over the row.
  it('marks the number for replacing instead of selecting it', async () => {
    await render(<Table onChange={() => {}} />)
    const f = host.querySelector('.num')
    await focus(f)
    expect(f.dataset.fresh).toBe('1')
    expect(f.selectionStart).toBe(f.selectionEnd)
    typeInto(f, '5')
    expect(f.value).toBe('5')
    expect(f.dataset.fresh).toBeUndefined()
    typeInto(f, '2')
    expect(f.value).toBe('52')
  })

  it('steps with the row’s own steppers', async () => {
    await render(<Table onChange={() => {}} />)
    await focus(fields()[0])
    await press(host.querySelector('.numpad [aria-label="Increase"]'))
    expect(step).toHaveBeenLastCalledWith(1)
  })
  it('goes on to the next field that is not done', async () => {
    await render(<Table onChange={() => {}} />)
    expect(nextField(fields()[0])).toBe(fields()[2])
    expect(nextField(fields()[2])).toBe(null)
  })
})
