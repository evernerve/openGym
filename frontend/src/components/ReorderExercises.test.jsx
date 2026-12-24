// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import ReorderExercises from './ReorderExercises.jsx'
import { overlayTakesBack } from '../lib/back.js'
import { useHold } from '../lib/use-hold.js'
import { HOLD_MS } from '../lib/use-list-reorder.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
let host, root
beforeEach(() => { host = document.body.appendChild(document.createElement('div')); root = createRoot(host) })
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.useRealTimers() })
const entries = [{ id: '0025' }, { id: '0047', sg: 'a' }, { id: '0043', sg: 'a' }]
const show = async (props = {}) => {
  const onDone = vi.fn(), onCancel = vi.fn()
  await act(async () => root.render(<ReorderExercises entries={entries} units={[[0], [1, 2]]} start={null} onDone={onDone} onCancel={onCancel} {...props} />))
  return { onDone, onCancel }
}
const button = name => [...document.querySelectorAll('.wk-order button')].find(b => b.textContent === name)

it('keeps the order only on Done, a superset as one line', async () => {
  const { onDone } = await show()
  const rows = document.querySelectorAll('.wk-order-r')
  expect(rows).toHaveLength(2)
  await act(async () => rows[1].querySelector('.lay-grip').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true })))
  expect(onDone).not.toHaveBeenCalled()
  await act(async () => button('Done').click())
  expect(onDone).toHaveBeenCalledWith([1, 0])
})

it('stays open when the finger that opened it is lifted; Cancel and Back leave it', async () => {
  const { onDone, onCancel } = await show({ start: { unit: 0, pointerId: 5, y: 200 } })
  await act(async () => window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 5 })))
  expect(document.querySelector('.wk-order')).toBeTruthy()
  expect(onDone).not.toHaveBeenCalled()
  await act(async () => { expect(overlayTakesBack()).toBe(true) })
  await act(async () => button('Cancel').click())
  expect(onCancel).toHaveBeenCalledTimes(2)
})

it('a hold runs once and swallows the tap; a short tap and a scroll do not count', async () => {
  vi.useFakeTimers()
  const held = vi.fn(), tapped = vi.fn()
  const Line = () => <div className="line" {...useHold(held, '.more', { drag: true })}><button className="name" onClick={tapped}>x</button><button className="more">y</button></div>
  await act(async () => root.render(<Line />))
  const fire = (sel, type, y = 10) => host.querySelector(sel).dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, clientX: 10, clientY: y, button: 0 }))
  const wait = () => vi.advanceTimersByTime(HOLD_MS + 10)
  fire('.name', 'pointerdown'); fire('.name', 'pointerup'); wait(); host.querySelector('.name').click()
  expect([held.mock.calls.length, tapped.mock.calls.length]).toEqual([0, 1])
  fire('.name', 'pointerdown'); fire('.name', 'pointermove', 40); wait(); fire('.name', 'pointerup', 40)
  fire('.more', 'pointerdown'); wait(); fire('.more', 'pointerup')
  expect(held).not.toHaveBeenCalled()
  fire('.name', 'pointerdown'); wait(); fire('.name', 'pointerup'); host.querySelector('.name').click()
  expect(held).toHaveBeenCalledWith({ pointerId: 1, x: 10, y: 10 })
  expect(tapped).toHaveBeenCalledTimes(1)
})
