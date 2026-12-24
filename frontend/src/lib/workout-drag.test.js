// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { BACK_PREVIEW_EVENT } from './edge-swipe-back.js'
import { goesDown, installWorkoutDrag } from './workout-drag.js'

let off, clicked, asked
const listen = e => asked.push(e.detail)
beforeEach(() => {
  vi.useFakeTimers()
  Element.prototype.animate = () => ({})
  document.body.innerHTML = '<div id="app"><div class="page"><div class="whdr"><button data-minimize="/home">v</button></div></div></div>'
  clicked = 0; asked = []
  document.querySelector('button').onclick = () => { clicked++ }
  window.addEventListener(BACK_PREVIEW_EVENT, listen)
  off = installWorkoutDrag()
})
afterEach(() => { off(); window.removeEventListener(BACK_PREVIEW_EVENT, listen); delete Element.prototype.animate; vi.useRealTimers() })
const touch = (type, x, y, at) => {
  const e = new Event(type, { bubbles: true, cancelable: true })
  Object.defineProperties(e, { touches: { value: type === 'touchend' ? [] : [{ clientX: x, clientY: y }] }, timeStamp: { value: at } })
  document.querySelector('.whdr').dispatchEvent(e)
}
const page = () => document.querySelector('.page')

it('decides by the flick, or else by how far it is down', () => {
  expect(goesDown(60, 1, 800)).toBe(true)
  expect(goesDown(60, 0, 800)).toBe(false)
  expect(goesDown(300, 0, 800)).toBe(true)
  expect(goesDown(300, -1, 800)).toBe(false)
})
it('follows the finger over the screen below and lands on Minimize', () => {
  touch('touchstart', 100, 50, 0); touch('touchmove', 100, 70, 20); touch('touchmove', 100, 470, 400)
  expect(page().style.transform).toBe('translateY(400px)')
  expect(asked).toEqual([{ path: '/home' }])
  touch('touchend', 0, 0, 600)
  vi.advanceTimersByTime(400)
  expect(clicked).toBe(1)
  expect(asked.at(-1)).toEqual({ commit: '/home' })
})
it('springs back from a short pull, and leaves a sideways one alone', () => {
  touch('touchstart', 100, 50, 0); touch('touchmove', 100, 70, 20); touch('touchmove', 100, 100, 400); touch('touchend', 0, 0, 600)
  vi.advanceTimersByTime(400)
  expect(clicked).toBe(0)
  expect(page().className).toBe('page')
  expect(asked.at(-1)).toEqual({ path: null })
  asked = []
  touch('touchstart', 100, 50, 1000); touch('touchmove', 160, 60, 1020); touch('touchmove', 200, 300, 1100)
  expect(asked).toEqual([])
})
