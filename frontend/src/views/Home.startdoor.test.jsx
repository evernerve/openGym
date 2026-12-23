// @vitest-environment happy-dom
// The Workout tab's Start button starts an empty workout whatever the day holds; today's planned
// session is the row above it, and its templates are the list below.
import React, { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
import { useStore } from '../store/useStore.js'
import { startFlow, dayOverrideSheet } from '../sheets.jsx'
import { startOrPreview } from '../components/StartSheets.jsx'
import Home from './Home.jsx'
import { todayISO } from '../lib/format.ts'

const nav = vi.fn()
vi.mock('react-router-dom', () => ({ useNavigate: () => nav }))
vi.mock('../sheets.jsx', () => ({
  starterPlanSheet: vi.fn(), bwSheet: vi.fn(), goalSheet: vi.fn(), dayOverrideSheet: vi.fn(),
  calendarSheet: vi.fn(), startFlow: vi.fn(), bwDeltaColor: () => '', weighInsSheet: vi.fn(),
}))

vi.mock('../components/StartSheets.jsx', () => ({ startPickerSheet: vi.fn(), startOrPreview: vi.fn(), previewSheet: vi.fn() }))

const routines = [{ id: 'r1', name: 'Push', emoji: null, ex: [{ id: '0025' }] }]

let host, root
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  nav.mockClear(); startFlow.mockClear()
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
})
afterEach(() => { act(() => root.unmount()); host.remove() })

// Every weekday points at a routine and the weigh-in is off: today is always planned, and the
// weigh-in sheet's own way through to the Start screen never opens.
const setS = (over = {}) => useStore.setState(s => ({
  S: {
    ...s.S, routines, dayPlan: {}, workouts: [], active: null, weighIn: false,
    week: { 0: ['r1'], 1: ['r1'], 2: ['r1'], 3: ['r1'], 4: ['r1'], 5: ['r1'], 6: ['r1'] }, ...over,
  },
  user: null,
}))
const mount = () => act(() => root.render(<Home />))

describe('Home, the row of today', () => {
  it('reads an open editor on a saved workout as an edit, not as a session in progress', () => {
    setS({ active: { id: 'w', name: 'Push', start: 1000, cur: 0, entries: [], editingWorkoutId: 'w' } })
    mount()
    const row = host.querySelector('.today-row')
    expect(row.querySelector('.ttl').textContent).toBe('Push')
    expect(row.querySelector('.tag').textContent).toBe('Edit')
    act(() => { row.dispatchEvent(new MouseEvent('click', { bubbles: true })) })
    expect(nav).toHaveBeenCalledWith('/workout')
  })

  it('still reads a running session as in progress', () => {
    setS({ active: { id: 'a', name: 'Push', start: Date.now(), cur: 0, entries: [] } })
    mount()
    const row = host.querySelector('.today-row')
    expect(row.querySelector('.ttl').textContent).toBe('Push (in progress)')
    expect(row.querySelector('.tag').textContent).toBe('Resume')
  })
})

describe('the Start button', () => {
  it.each([
    ['with today’s plan still to do', {}],
    ['once today is done', { workouts: [{ id: 'w1', d: todayISO(), routineIds: ['r1'], routineId: 'r1', entries: [] }] }],
    ['on a day off', { week: {} }],
  ])('starts an empty workout %s', (_, over) => {
    setS(over); mount()
    startOrPreview.mockClear()
    act(() => host.querySelector('[data-tour="start"]').click())
    expect(startFlow).toHaveBeenCalledWith([])
    expect(startOrPreview).not.toHaveBeenCalled()
  })
  it('leaves today’s plan one tap away, on its row', () => {
    setS(); mount()
    startOrPreview.mockClear()
    act(() => host.querySelector('.today-row').click())
    expect(startOrPreview).toHaveBeenCalledWith(['r1'])
  })
  it('is gone while a workout runs', () => {
    setS({ active: { id: 'a', name: 'Push', start: Date.now(), cur: 0, entries: [] } }); mount()
    expect(host.querySelector('[data-tour="start"]')).toBe(null)
  })
})

// #1974: rotation mode has no week strip and the today row starts the plan, so a day changed for
// today needs its own way back to the day sheet ("Back to weekly plan" lives there).
describe('Home — a today override in rotation mode', () => {
  const change = () => [...host.querySelectorAll('button')].find(b => b.textContent.includes('Change today’s plan'))
  const rot = over => setS({ scheduleMode: 'rotation', week: {}, queue: null, rotation: null, ...over })

  it('offers "Change today’s plan" and opens today’s day sheet', () => {
    dayOverrideSheet.mockClear()
    rot({ dayPlan: { [todayISO()]: 'r1' } }); mount()
    act(() => { change().dispatchEvent(new MouseEvent('click', { bubbles: true })) })
    expect(dayOverrideSheet).toHaveBeenCalledWith(todayISO())
    expect(startFlow).not.toHaveBeenCalled()
  })

  it('stays away without an override, and in weekly mode where the strip does the job', () => {
    rot({}); mount()
    expect(change()).toBeFalsy()
    setS({ scheduleMode: null, dayPlan: { [todayISO()]: 'r1' } }); mount()
    expect(change()).toBeFalsy()
  })
})
