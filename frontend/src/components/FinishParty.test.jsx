// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import FinishParty, { RAIN_MS } from './FinishParty.jsx'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
const real = Element.prototype.animate
let root
beforeEach(() => { vi.useFakeTimers(); Element.prototype.animate = () => ({}); root = createRoot(document.body.appendChild(document.createElement('div'))) })
afterEach(() => { act(() => root.unmount()); document.body.innerHTML = ''; document.documentElement.className = ''; Element.prototype.animate = real; vi.useRealTimers() })
const show = live => act(() => root.render(<FinishParty live={live} />))
const rain = () => document.querySelector('.fin-rain'), stars = () => document.querySelector('.fin-stars')

it('rains once and clears itself away', () => {
  show(true)
  expect(stars().className).toBe('fin-stars go')
  expect(rain().children.length).toBeGreaterThan(20)
  act(() => vi.advanceTimersByTime(RAIN_MS))
  expect(rain()).toBe(null)
  expect(stars().children.length).toBe(3)
})
it('leaves with the summary', () => {
  show(true)
  act(() => root.render(null))
  expect(rain()).toBe(null)
})
it('only shows the stars with less motion, and for a workout logged afterwards', () => {
  document.documentElement.className = 'reduce-motion'
  show(true)
  expect([stars().className, rain()]).toEqual(['fin-stars', null])
  document.documentElement.className = ''
  act(() => root.render(null)); show(false)
  expect([stars().className, rain()]).toEqual(['fin-stars', null])
})
