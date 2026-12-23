import { describe, expect, it } from 'vitest'
import { recordsOf } from './imported-records.ts'
import { sessionPrs } from './finish-workout.ts'
import { EXIDX, isAssisted } from './exercises.ts'

const BENCH = '0025', SQUAT = '0043'
const entry = (id, w, more = {}) => ({ id, sets: [{ w, r: 8, done: true }], topW: w, ...more })
const workout = (id, d, entries, prs = []) => ({ id, d, start: Date.parse(d + 'T18:00:00Z'), entries, prs })
const all = S => S.workouts.map(w => recordsOf(S, w))

describe('records in imported workouts', () => {
  it('counts a load that beats every one before it, like a workout finished in the app', () => {
    const S = { workouts: [
      workout('iw1', '2026-01-01', [entry(BENCH, 60), entry(SQUAT, 80)]),
      workout('iw2', '2026-01-03', [entry(BENCH, 60), entry(SQUAT, 85)]),
      workout('iw3', '2026-01-05', [entry(BENCH, 62.5), entry(SQUAT, 80)]),
    ] }
    expect(all(S)).toEqual([[BENCH, SQUAT], [SQUAT], [BENCH]])
    S.workouts.forEach((w, i) => expect(recordsOf(S, w)).toEqual(sessionPrs({ workouts: S.workouts.slice(0, i) }, w.entries).prs))
  })
  it('goes by the date, not by the order in the log', () => {
    const S = { workouts: [workout('iw2', '2026-01-03', [entry(BENCH, 60)]), workout('iw1', '2026-01-01', [entry(BENCH, 70)])] }
    expect(all(S)).toEqual([[], [BENCH]])
  })
  it('holds an import against workouts of the app, whose own records stay as saved', () => {
    const S = { workouts: [
      workout('a', '2026-01-01', [entry(BENCH, 60)]),
      workout('iw1', '2026-01-03', [entry(BENCH, 55)]),
      workout('b', '2026-01-05', [entry(BENCH, 65)], [BENCH]),
    ] }
    expect(all(S)).toEqual([[], [], [BENCH]])
  })
  it('leaves out warm-ups, sets not done and sets without a weight', () => {
    const sets = [{ w: 100, r: 5, done: true, phase: 'warmup' }, { w: 100, r: 5, done: false }, { w: 0, r: 12, done: true }]
    const S = { workouts: [workout('iw1', '2026-01-01', [{ id: BENCH, sets }])] }
    expect(all(S)).toEqual([[]])
  })
  it('counts an exercise done twice in a workout once', () => {
    const S = { workouts: [workout('iw1', '2026-01-01', [entry(BENCH, 60), entry(BENCH, 65)])] }
    expect(all(S)).toEqual([[BENCH]])
  })
  it('takes the least help on an assistance machine', () => {
    const id = Object.keys(EXIDX).find(isAssisted)
    const S = { workouts: [workout('iw1', '2026-01-01', [entry(id, 30)]), workout('iw2', '2026-01-03', [entry(id, 35)]), workout('iw3', '2026-01-05', [entry(id, 25)])] }
    expect(all(S)).toEqual([[id], [], [id]])
  })
  it('reads 40 in both hands as 20 in each', () => {
    const db = dbLoad => ({ target: { mode: 'reps', dbLoad } })
    const S = { workouts: [
      workout('a', '2026-01-01', [entry('0294', 40, db('total'))]),
      workout('iw1', '2026-01-03', [entry('0294', 20, db('each'))]),
      workout('iw2', '2026-01-05', [entry('0294', 22, db('each'))]),
    ] }
    expect(all(S)).toEqual([[], [], ['0294']])
  })
  it('changes nothing in the log, and follows it when it changes', () => {
    const S = { workouts: [workout('iw1', '2026-01-01', [entry(BENCH, 60)]), workout('iw2', '2026-01-03', [entry(BENCH, 65)])] }
    const before = JSON.stringify(S)
    expect(all(S)).toEqual([[BENCH], [BENCH]])
    expect(JSON.stringify(S)).toBe(before)
    const next = { workouts: [S.workouts[1]] }
    expect(all(next)).toEqual([[BENCH]])
  })
  it('works out a long log once, however many cards ask', () => {
    let reads = 0
    const day = i => new Date(Date.UTC(2015, 0, 1) + i * 864e5).toISOString().slice(0, 10)
    const S = { workouts: Array.from({ length: 2000 }, (_, i) => {
      const w = workout('iw' + i, day(i), [])
      return Object.defineProperty(w, 'entries', { get: () => { reads++; return [entry(BENCH, 60 + i)] } })
    }) }
    for (let n = 0; n < 3; n++) expect(all(S).every(p => p.length === 1)).toBe(true)
    expect(reads).toBeLessThanOrEqual(4000)
  })
})
