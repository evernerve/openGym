import { describe, expect, it } from 'vitest'
import { lastSetsFor } from './last-set.ts'

const entry = (sets, target = { mode: 'reps' }) => ({ id: 'plain-bench', target, sets })
const last = (sets, extra = {}) => ({ d: '2026-12-20', sets, target: { mode: 'reps' }, ...extra })
const row = (w, r, x = {}) => ({ w, r, done: true, ...x })
const texts = cells => cells.map(c => c?.text ?? null)

describe('lastSetsFor', () => {
  it('puts set N of last time beside set N, and nothing where last time had fewer', () => {
    expect(texts(lastSetsFor(entry([row(0, 0), row(0, 0), row(0, 0)]), last([row(60, 8), row(62.5, 6)])))).toEqual(['60×8', '62.5×6', null])
  })
  it('has nothing to say the first time', () => {
    expect(lastSetsFor(entry([row(0, 8)]), null)).toEqual([null])
  })
  it('matches warm-ups with warm-ups, and leaves out one that was not done', () => {
    const today = entry([row(20, 8, { phase: 'warmup' }), row(60, 8)])
    const was = last([row(57.5, 8)], { warmups: [row(20, 10, { phase: 'warmup' })] })
    expect(texts(lastSetsFor(today, was))).toEqual(['20×10', '57.5×8'])
    was.warmups[0].done = false
    expect(texts(lastSetsFor(today, was))).toEqual([null, '57.5×8'])
  })
  it('reads each side of a per-side set on its own', () => {
    const sides = (l, r) => ({ w: 20, r: 16, done: true, sides: { L: row(20, l), R: row(20, r) } })
    const [c] = lastSetsFor(entry([sides(8, 8)]), last([sides(9, 7)]))
    expect([c.L.text, c.R.text]).toEqual(['20×9', '20×7'])
  })
  it('does not compare reps with a hold', () => {
    expect(lastSetsFor(entry([{ sec: 30 }], { mode: 'time' }), last([row(60, 8)]))).toEqual([null])
  })
})
