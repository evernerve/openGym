// @vitest-environment happy-dom
// The "Add exercise" page and the Exercises tab share one order: Name, Frequency, Last performed.
import React, { act } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { DEF, useStore } from './store/useStore.js'
import { useUI } from './store/useUI.js'
import { EXIDX } from './lib/exercises.ts'
import { exercisePicker } from './sheets.jsx'
import Library from './views/Library.jsx'

const mounted = []
function render(node) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  mounted.push(root)
  act(() => root.render(node))
  return host
}
const renderTop = () => { const s = useUI.getState().sheets.at(-1); return render(s.render(() => useUI.getState().closeSheet(s.id))) }
const names = host => [...host.querySelectorAll('.pick-list .item:not(.ex-new) .tt')].map(x => x.textContent)
const sortBy = (host, label) => {
  act(() => host.querySelector('[data-list-sort]').click())
  const menu = renderTop()
  act(() => [...menu.querySelectorAll('.menu-item')].find(r => r.querySelector('.tt').textContent === label).click())
}
const done = id => ({ id, sets: [{ w: 60, r: 8, done: true }] })

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  localStorage.removeItem('gym_exercise_sort')
  useUI.setState({ sheets: [], toastMsg: '' })
  useStore.setState({ user: null, S: { ...structuredClone(DEF), workouts: [
    { id: 'a', d: '2026-12-01', start: 1, entries: [done('0025'), done('0032')] },
    { id: 'b', d: '2026-12-05', start: 2, entries: [done('0025')] },
    { id: 'c', d: '2026-12-09', start: 3, entries: [done('0043')] },
  ] } })
  document.body.innerHTML = ''
})
afterEach(() => { act(() => { mounted.splice(0).forEach(r => r.unmount()) }) })

it('puts what you do most, then what you did last, on top, and the tab follows', () => {
  exercisePicker(vi.fn())
  const host = renderTop()
  sortBy(host, 'Frequency')
  expect(names(host)[0]).toBe(EXIDX['0025'].n)
  expect(host.querySelector('.pick-stat').textContent).toBe('2×')
  sortBy(host, 'Last performed')
  expect(names(host).slice(0, 3)).toEqual(['0043', '0025', '0032'].map(id => EXIDX[id].n))
  sortBy(host, 'Last performed')
  expect(names(host).slice(0, 3)).toEqual(['0032', '0025', '0043'].map(id => EXIDX[id].n))
  expect(names(render(<MemoryRouter><Library /></MemoryRouter>))[0]).toBe(EXIDX['0032'].n)
})

it('shows no filter chips until one is on, and a tap on the chip takes it off', () => {
  exercisePicker(vi.fn())
  const host = renderTop()
  expect(host.querySelectorAll('.chip')).toHaveLength(0)
  act(() => host.querySelector('[data-list-filter]').click())
  const filters = renderTop()
  act(() => [...filters.querySelectorAll('.chip')].find(b => b.textContent === 'Neck').click())
  const on = host.querySelector('[data-picked] .chip')
  expect(on.textContent).toBe('Neck')
  act(() => on.click())
  expect(host.querySelectorAll('.chip')).toHaveLength(0)
})
