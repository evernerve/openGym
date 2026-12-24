// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import PageSlide from './PageSlide.jsx'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
let host, root
const show = path => act(async () => root.render(<>
  <div id="app"><div className="page" key={path}>{path}</div></div>
  {path !== '/workout' && <div id="tabbar">tabs</div>}
  <PageSlide path={path} />
</>))
const copy = () => document.querySelector('.slide-copy')
beforeEach(() => { vi.useFakeTimers(); host = document.body.appendChild(document.createElement('div')); root = createRoot(host) })
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.useRealTimers() })

it('keeps the screen that was left for the slide, then drops it', async () => {
  await show('/home')
  expect(copy()).toBe(null)
  await show('/workout')
  expect(copy().textContent).toBe('/hometabs')
  expect(copy().inert).toBe(true)
  vi.advanceTimersByTime(1000)
  expect(copy()).toBe(null)
  await show('/history')
  expect(copy().className).toContain('down')
  expect(copy().textContent).toBe('/workout')
  await show('/stats')
  expect(copy()).toBe(null)
})
