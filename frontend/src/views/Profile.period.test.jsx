// @vitest-environment happy-dom
// The Week/Month toggle on Profile turns the numbers, the bars and the muscles together, and the
// totals and the streak stay.
import React, { act } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
import { useStore } from '../store/useStore.js'
import Profile from './Profile.jsx'

vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }))
vi.mock('../sheets.jsx', () => ({
  starterPlanSheet: vi.fn(), bwSheet: vi.fn(), goalSheet: vi.fn(), dayOverrideSheet: vi.fn(),
  calendarSheet: vi.fn(), startFlow: vi.fn(), bwDeltaColor: () => '', weighInsSheet: vi.fn(),
}))

let host, root
const mount = workouts => {
  useStore.setState(s => ({ S: { ...s.S, workouts, weekStart: 1, active: null }, user: null }))
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => root.render(<Profile />))
}
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  localStorage.clear()
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-23T12:00:00') })
})
afterEach(() => { act(() => root.unmount()); host.remove(); vi.useRealTimers() })

const day = d => ({ id: d, d, start: Date.parse(d + 'T18:00:00'), end: Date.parse(d + 'T19:00:00'), entries: [{ id: '0025', target: { mode: 'reps' }, sets: [{ w: 60, r: 8, done: true }] }] })
const press = label => act(() => [...host.querySelectorAll('.profile-period button')].find(b => b.textContent === label).click())
const tiles = () => [...host.querySelectorAll('.kpis .tile')].slice(0, 3).map(x => x.textContent)

it('switches the week cards to the month and back, and remembers it', () => {
  mount([day('2026-11-20'), day('2026-12-02'), day('2026-12-21')])
  expect(host.textContent).toContain('Workouts per week')
  const [total, streak] = tiles()
  expect(tiles()[2]).toMatch(/^This week1/)
  press('Month')
  expect(host.textContent).toContain('Workouts per month')
  expect(host.textContent).toContain('Muscles this month')
  expect(host.textContent).not.toContain('Workouts per week')
  expect(tiles()).toEqual([total, streak, 'This month2'])
  act(() => root.unmount()); host.remove()
  mount([day('2026-12-02')])
  expect(tiles()[2]).toBe('This month1')
  press('Week')
  expect(host.textContent).toContain('Nothing trained yet this week.')
})
it('is not there before the first workout', () => {
  mount([])
  expect(host.querySelector('.profile-period')).toBeNull()
})
