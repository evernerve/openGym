// @vitest-environment happy-dom
// The history sheet (issue #43) is the one place the workout screen answers "what did I do
// on this last time, and the time before" — worth pinning that it reads the log newest
// first, labels sets the way the rest of the app does, and does not pretend an exercise
// with no sessions has a curve.
import React, { act } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createRoot } from 'react-dom/client'
import { useStore } from './store/useStore.js'
import { useUI } from './store/useUI.js'
import { exerciseHistorySheet, exerciseDetailSheet } from './sheets.jsx'
import { EXIDX } from './lib/exercises.ts'

const mounted = []

function renderTop() {
  const sheet = useUI.getState().sheets.at(-1)
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  mounted.push(root)
  act(() => root.render(sheet.render(() => useUI.getState().closeSheet(sheet.id))))
  return host
}

const tab = (host, name) => act(() => { [...host.querySelectorAll('.expage-tabs button')].find(b => b.textContent === name).click() })
const charts = host => [...host.querySelectorAll('.expage-chart')].map(c => c.dataset.chart)
const chart = (host, key) => host.querySelector(`.expage-chart[data-chart="${key}"]`)
const bestOf = (host, key) => Number(chart(host, key).textContent.match(/Best:\s*([\d.]+) % BW/)?.[1])
const EX = Object.keys(EXIDX).find(id => (EXIDX[id].bp || '') !== 'cardio' && !EXIDX[id].custom)
const DAY = 86400000
const T0 = Date.UTC(2026, 2, 2, 9)
const iso = i => new Date(T0 + i * DAY).toISOString().slice(0, 10)
const session = (i, rows) => ({
  id: 'w' + i, d: iso(i), start: T0 + i * DAY, end: T0 + i * DAY + 3600000, name: 'Push', vol: 0,
  entries: [{ id: EX, target: { mode: 'reps', bodyweight: false }, sets: rows }],
})

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  useUI.setState({ sheets: [], toastMsg: '' })
  useStore.setState(s => ({ S: { ...s.S, unit: 'kg', liveRecords: true, workouts: [], active: null } }))
  document.body.innerHTML = ''
})

afterEach(() => {
  act(() => { mounted.splice(0).forEach(root => root.unmount()) })
})

describe('exercise page: History, Charts and Records', () => {
  it('shows an empty state instead of a chart when nothing was logged', () => {
    exerciseHistorySheet(EX)
    const host = renderTop()
    expect(host.querySelector('.empty').textContent).toContain('No sessions logged yet')
    expect(host.querySelector('.chart')).toBeNull()
  })

  it('lists sessions newest first with labelled sets, volume and one PR marker', () => {
    useStore.setState(s => ({ S: { ...s.S, workouts: [
      session(0, [{ w: 40, r: 8, done: true, phase: 'warmup' }, { w: 60, r: 5, done: true }, { w: 60, r: 5, done: true }]),
      session(2, [{ w: 70, r: 5, done: true }]),
      session(4, [{ w: 70, r: 3, done: true }, { w: 90, r: 1, done: false }]),
    ] } }))
    exerciseHistorySheet(EX)
    const host = renderTop()
    const rows = [...host.querySelectorAll('.list .item')]
    expect(rows).toHaveLength(3)
    // newest first, oldest last; the warm-up and the unfinished set never show up
    expect(rows[0].querySelector('.ss').textContent).toBe('70×3')
    expect(rows[2].querySelector('.ss').textContent).toBe('60×5  ·  60×5')
    expect(rows[2].textContent).toContain('Volume 600 kg')
    // the record was set in the middle session and only that one carries the badge
    expect(rows.map(r => !!r.querySelector('.pr'))).toEqual([false, true, false])
    expect(rows[1].textContent).toContain('70 kg')
    tab(host, 'Charts')
    expect(charts(host)).toEqual(['e1rm', 'top', 'volume', 'reps'])
    expect(chart(host, 'top').querySelector('.chart svg')).toBeTruthy()
    expect(chart(host, 'top').textContent).toContain('Best: 70 kg')
    expect(chart(host, 'volume').textContent).toContain('Best: 600 kg')
  })

  it('marks each session with a set record, including more reps at the same load', () => {
    useStore.setState(s => ({ S: { ...s.S, liveRecords: true, workouts: [
      session(0, [{ w: 91, r: 10, done: true }]),
      session(1, [{ w: 91, r: 11, done: true }]),
      session(2, [{ w: 91, r: 12, done: true }]),
      session(3, [{ w: 91, r: 12, done: true }, { w: 100, r: 15, done: false }]),
    ] } }))
    const before = structuredClone(useStore.getState().S.workouts)
    exerciseHistorySheet(EX)
    const host = renderTop()
    const rows = [...host.querySelectorAll('.list .item')]
    expect(rows.map(r => !!r.querySelector('.tt .pr'))).toEqual([false, true, true, false])
    expect(rows.map(r => !!r.querySelector('.setrec-mark'))).toEqual([false, true, true, false])
    expect(host.textContent).toContain('91 kg')
    expect(useStore.getState().S.workouts).toEqual(before)
  })

  it('keeps the legacy best-weight badge when live set records are disabled', () => {
    useStore.setState(s => ({ S: { ...s.S, liveRecords: false, workouts: [
      session(0, [{ w: 91, r: 11, done: true }]),
      session(1, [{ w: 91, r: 12, done: true }]),
    ] } }))
    exerciseHistorySheet(EX)
    const host = renderTop()
    expect([...host.querySelectorAll('.list .item')].map(r => !!r.querySelector('.tt .pr'))).toEqual([false, true])
    expect(host.querySelector('.setrec-mark')).toBeNull()
  })

  it('offers a Bodyweight curve only with two sessions that have a body weight, and Best becomes a percentage', () => {
    const rel = (i, w, bw) => ({ ...session(i, [{ w, r: 5, done: true }]), bw })
    useStore.setState(s => ({ S: { ...s.S, bodyweight: [], workouts: [session(0, [{ w: 60, r: 5, done: true }]), session(2, [{ w: 70, r: 5, done: true }])] } }))
    exerciseHistorySheet(EX)
    const none = renderTop()
    tab(none, 'Charts')
    expect(charts(none)).not.toContain('bodyweight')

    useUI.setState({ sheets: [] })
    useStore.setState(s => ({ S: { ...s.S, workouts: [rel(0, 60, 80), rel(2, 80, 80)] } }))
    exerciseHistorySheet(EX)
    const host = renderTop()
    tab(host, 'Charts')
    expect(bestOf(host, 'bodyweight')).toBeGreaterThan(0)
    expect(host.textContent).toContain('Estimated 1RM as a share of body weight, per workout')
  })

  it('gives a bare bodyweight exercise a Max reps and a Bodyweight curve, counting body weight as the load', () => {
    const bare = (i, r) => ({ ...session(i, [{ w: 0, r, done: true }]), bw: 80,
      entries: [{ id: EX, target: { mode: 'reps', bodyweight: true }, sets: [{ w: 0, r, done: true }] }] })
    useStore.setState(s => ({ S: { ...s.S, bodyweight: [], workouts: [bare(0, 5), bare(2, 10)] } }))
    exerciseHistorySheet(EX)
    const host = renderTop()
    tab(host, 'Charts')
    expect(charts(host)).toEqual(['top', 'bodyweight'])
    expect(chart(host, 'top').querySelector('h4').textContent).toBe('Max reps')
    // 80 kg moved for 10 reps estimates above body weight, so the best is over 100 % BW.
    const best = bestOf(host, 'bodyweight')
    expect(best).toBeGreaterThan(100)
  })

  it('on an assisted machine, less help reads as a higher percentage of body weight', () => {
    const AS = '1431'
    const at = (i, help) => ({ ...session(i, []), bw: 80, entries: [{ id: AS, target: { mode: 'reps' }, sets: [{ w: help, r: 5, done: true }] }] })
    useStore.setState(s => ({ S: { ...s.S, bodyweight: [], workouts: [at(0, 30), at(2, 10)] } }))
    exerciseHistorySheet(AS)
    const host = renderTop()
    tab(host, 'Charts')
    const best = bestOf(host, 'bodyweight')
    // The heaviest set, not an extrapolated 1RM: 70 of 80 kg is 87.5 %, so it can never pass 100.
    expect(best).toBeCloseTo(87.5, 1)
    expect(host.textContent).toContain('Heaviest set as a share of body weight, per workout')
  })

  it('keeps a Bodyweight curve for high-rep work the 1RM estimate refuses, following the heaviest set', () => {
    // 20 reps is above the estimate's cap, so there is no Est. 1RM; leg press and calf raises live here.
    const high = (i, w) => ({ ...session(i, [{ w, r: 20, done: true }]), bw: 80 })
    useStore.setState(s => ({ S: { ...s.S, bodyweight: [], workouts: [high(0, 100), high(2, 120)] } }))
    exerciseHistorySheet(EX)
    const host = renderTop()
    tab(host, 'Charts')
    expect(charts(host)).toEqual(['top', 'volume', 'reps', 'bodyweight'])
    expect(bestOf(host, 'bodyweight')).toBeCloseTo(150, 1)
    expect(host.textContent).toContain('Heaviest set as a share of body weight, per workout')
  })

  it('is one tap from About on the same page, and says so when nothing is logged', () => {
    exerciseDetailSheet(EXIDX[EX])
    const host = renderTop()
    expect(host.querySelector('.expage-tabs .on').textContent).toBe('About')
    tab(host, 'History')
    expect(host.textContent).toContain('No sessions logged yet')
    act(() => useStore.setState(s => ({ S: { ...s.S, workouts: [session(0, [{ w: 60, r: 5, done: true }])] } })))
    expect(host.querySelectorAll('.list .item')).toHaveLength(1)
    expect(useUI.getState().sheets).toHaveLength(1)
  })

  it('shows ten sessions, and more on a tap', () => {
    useStore.setState(s => ({ S: { ...s.S, workouts: Array.from({ length: 14 }, (_, i) => session(i, [{ w: 60, r: 5, done: true }])) } }))
    exerciseHistorySheet(EX)
    const host = renderTop()
    expect(host.querySelectorAll('.list .item')).toHaveLength(10)
    act(() => { [...host.querySelectorAll('button')].find(b => b.textContent === 'Show more').click() })
    expect(host.querySelectorAll('.list .item')).toHaveLength(14)
    expect([...host.querySelectorAll('button')].some(b => b.textContent === 'Show more')).toBe(false)
  })

  it('Records names each best with the day it was set', () => {
    useStore.setState(s => ({ S: { ...s.S, workouts: [
      session(0, [{ w: 60, r: 10, done: true }]), session(2, [{ w: 80, r: 3, done: true }]), session(4, [{ w: 80, r: 3, done: true }]),
    ] } }))
    exerciseHistorySheet(EX)
    const host = renderTop()
    tab(host, 'Records')
    const rec = k => host.querySelector(`[data-record="${k}"]`).textContent
    expect(rec('top')).toMatch(/80 kg$/)
    expect(rec('volume')).toMatch(/600 kg$/)
    expect(rec('reps')).toMatch(/10 reps$/)
    expect(rec('e1rm')).toContain('kg')
  })

  it('shows the rep-record table with what the best e1RM says is possible, and trophies on record sets', () => {
    useStore.setState(s => ({ S: { ...s.S, workouts: [
      session(0, [{ w: 60, r: 5, done: true }]),
      session(2, [{ w: 70, r: 5, done: true }, { w: 50, r: 10, done: true }]),
    ] } }))
    exerciseHistorySheet(EX)
    const host = renderTop()
    const marks = host.querySelectorAll('.list .setrec-mark')
    tab(host, 'Records')
    const rows = [...host.querySelectorAll('.reptable tbody tr')]
    expect(rows).toHaveLength(12)
    expect(rows[0].querySelector('th').textContent).toBe('1')
    expect(rows[4].textContent).toContain('70 kg')
    expect(rows[9].textContent).toContain('50 kg')
    // 11 reps: nothing done, but 70 × 5 says possible.
    expect(rows[10].textContent).toMatch(/11 × [\d.]+ kg/)
    // The newer session beat the older one's load: its first set wears the trophy.
    expect(marks.length).toBeGreaterThan(0)
    expect(marks[0].getAttribute('aria-label')).toContain('Heaviest yet')
  })
})
