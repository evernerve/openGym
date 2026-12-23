import { describe, expect, it } from 'vitest'
import { bestSetOf, byMonth, cardLines } from './history-cards.ts'

const set = (w, r, more = {}) => ({ w, r, done: true, ...more })
const reps = { mode: 'reps' }

describe('a workout card in History', () => {
  it('counts finished work sets and names the best one', () => {
    const w = { entries: [{ id: '0025', target: reps, sets: [set(20, 10, { phase: 'warmup' }), set(60, 8), set(65, 5), set(65, 6), { w: 90, r: 5, done: false }] }], prs: ['0025'] }
    const [line] = cardLines(w)
    expect(line).toMatchObject({ id: '0025', sets: 3, pr: true })
    expect(line.best).toMatchObject({ w: 65, r: 6 })
  })
  it('takes the most reps when no weight was used', () => {
    expect(bestSetOf({ id: '0025', target: reps, sets: [set(0, 8), set(0, 12), set(0, 10)] })).toMatchObject({ r: 12 })
  })
  it('takes the longest hold', () => {
    expect(bestSetOf({ id: 'x', target: { mode: 'time' }, sets: [{ sec: 30, done: true }, { sec: 60, done: true }] })).toMatchObject({ sec: 60 })
  })
  it('leaves out an exercise nothing was done in', () => {
    expect(cardLines({ entries: [{ id: '0025', target: reps, sets: [{ w: 60, r: 8, done: false }] }] })).toEqual([])
  })
  it('counts a left and a right row as one set', () => {
    const sides = ['L', 'R', 'L', 'R'].map(side => set(10, 8, { side }))
    expect(cardLines({ entries: [{ id: '0025', target: reps, sets: sides }] })[0].sets).toBe(2)
  })
  it('splits the list at every month', () => {
    const g = byMonth([{ d: '2026-12-23' }, { d: '2026-12-01' }, { d: '2026-11-30' }, { d: '2025-12-05' }])
    expect(g.map(x => [x.month, x.rows.length])).toEqual([['2026-12', 2], ['2026-11', 1], ['2025-12', 1]])
  })
})
