// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import PageSlide from './PageSlide.jsx'
import { placeUnderSlide } from '../lib/slide-place.js'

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
  // a busy phone starts the slide late: the screen below stays until the slide says it is over
  vi.advanceTimersByTime(1000)
  expect(copy()).not.toBe(null)
  const ended = name => document.querySelector('.page').dispatchEvent(Object.assign(new Event('animationend', { bubbles: true }), { animationName: name }))
  ended('spin')
  expect(copy()).not.toBe(null)
  ended('viewup')
  expect(copy()).toBe(null)
  await show('/history')
  expect(copy().className).toContain('down')
  expect(copy().textContent).toBe('/workout')
  await show('/stats')
  expect(copy()).toBe(null)
})

it('drops the copy after a while even when no slide ever ran', async () => {
  await show('/home')
  await show('/workout')
  vi.advanceTimersByTime(3000)
  expect(copy()).toBe(null)
  expect(document.documentElement.style.getPropertyValue('--slide-y')).toBe('')
})

it('scrolls to the exercise from where the page ends up, and hides what is above it at once', async () => {
  await show('/home')
  await show('/workout')
  const page = document.querySelector('.page')
  page.classList.add('vup')
  const rise = { animationName: 'viewup', playState: 'running', currentTime: 40, effect: { getComputedTiming: () => ({ endTime: 360 }) } }
  page.getAnimations = () => [rise]
  let at
  placeUnderSlide(() => { at = rise.currentTime; window.scrollY = 700 })
  expect(at).toBe(360)
  expect(rise.currentTime).toBe(40)
  expect(document.documentElement.style.getPropertyValue('--slide-y')).toBe('700px')
  window.scrollY = 0
})
