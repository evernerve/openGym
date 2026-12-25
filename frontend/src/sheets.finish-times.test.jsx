// @vitest-environment happy-dom
// Finishing a workout whose day, start and end were set by hand (lib/session-times.ts), and one with an
// optional exercise left out (lib/optional.ts).
import { act } from 'react'
import { beforeEach, expect, it } from 'vitest'
import { DEF, useStore } from './store/useStore.js'
import { useUI } from './store/useUI.js'
import { finishWorkout } from './sheets.jsx'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
const S = () => useStore.getState().S
const at = (iso, time) => new Date(`${iso}T${time}:00`).getTime()
const set = (w, done = true) => ({ w, r: 5, done })
const entry = (id, sets, more) => ({ id, target: { mode: 'reps', sets: sets.length, reps: 5, weight: 40, ...more }, sets })
const workout = (id, d, w) => ({ id, d, start: at(d, '10:00'), end: at(d, '11:00'), name: 'Push', entries: [entry('0025', [set(w)])], prs: [], vol: w * 5 })
const install = (active, workouts = []) => useStore.setState({ user: null, S: { ...structuredClone(DEF), workouts, active: { id: 'now', name: 'Push', routineIds: [], cur: 0, bw: null, ...active } } })
beforeEach(() => { localStorage.clear(); useUI.setState({ sheets: [], timer: null, work: null }) })

it('is saved with the end that was set, and its place among the others', () => {
  install({ d: '2026-09-10', start: at('2026-09-10', '18:00'), endSet: at('2026-09-10', '19:10'), entries: [entry('0025', [set(60)])] },
    [workout('a', '2026-09-01', 50), workout('b', '2026-09-20', 80)])
  act(() => finishWorkout())
  expect(S().active).toBeNull()
  expect(S().workouts.map(w => w.id)).toEqual(['a', 'now', 'b'])
  const w = S().workouts[1]
  expect([w.d, w.start, w.end]).toEqual(['2026-09-10', at('2026-09-10', '18:00'), at('2026-09-10', '19:10')])
  expect('endSet' in w).toBe(false)
  // Held against what came before it: the heavier one ten days later does not take its record.
  expect(w.prs).toEqual(['0025'])
})
it('asks nothing when only an optional exercise is left', () => {
  const now = Date.now() - 30 * 60000
  install({ d: '2026-09-10', start: now, entries: [entry('0025', [set(60)]), entry('0047', [set(40, false)], { optional: true })] })
  act(() => finishWorkout())
  expect(S().active).toBeNull()
  expect(S().workouts).toHaveLength(1)
})
