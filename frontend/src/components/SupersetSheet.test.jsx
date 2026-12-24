// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { SupersetSheet } from './SupersetSheet.jsx'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
let host, root
const show = async (entries, index) => {
  const onDone = vi.fn(), close = vi.fn()
  await act(async () => root.render(<SupersetSheet entries={entries} index={index} onDone={onDone} close={close} />))
  return { onDone, close }
}
beforeEach(() => { host = document.body.appendChild(document.createElement('div')); root = createRoot(host) })
afterEach(async () => { await act(async () => root.unmount()); host.remove() })
const rows = () => [...host.querySelectorAll('[role="checkbox"]')]
const button = name => [...host.querySelectorAll('button')].find(b => b.textContent === name)

it('ticks any exercises of the workout; its own stays ticked', async () => {
  const { onDone, close } = await show([{ id: '0025' }, { id: '0047' }, { id: '0043' }], 0)
  expect(rows().map(r => r.getAttribute('aria-checked'))).toEqual(['true', 'false', 'false'])
  expect(rows()[0].disabled).toBe(true)
  expect(button('Unpair')).toBeUndefined()
  await act(async () => rows()[2].click())
  await act(async () => button('Done').click())
  expect(onDone).toHaveBeenCalledWith([0, 2])
  expect(close).toHaveBeenCalled()
})

it('opens on the superset it is in, and undoes it', async () => {
  const { onDone } = await show([{ id: '0025', sg: 'a' }, { id: '0047', sg: 'a' }, { id: '0043' }], 1)
  expect(rows().map(r => r.getAttribute('aria-checked'))).toEqual(['true', 'true', 'false'])
  await act(async () => button('Unpair').click())
  expect(onDone).toHaveBeenCalledWith([])
})
