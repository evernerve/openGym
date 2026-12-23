import { describe, expect, it } from 'vitest'
import { restAfterLine } from './rest-line.ts'

const row = (o = {}) => ({ w: 50, r: 8, done: false, ...o })
const ex = (o: any = {}, n = 2) => ({ id: 'x', target: { mode: 'reps', ...o }, sets: Array.from({ length: n }, () => row()) as any[] })
const P = { restSec: 90, warmupRestSec: null, nextRestSec: null }

describe('the rest written under a set', () => {
  it('is the exercise’s own, else the default', () => {
    expect(restAfterLine([ex()], 0, 0, P)).toBe(90)
    expect(restAfterLine([ex({ restSec: 150 })], 0, 0, P)).toBe(150)
  })
  it('is nothing after the very last set, and the move into the next exercise before that', () => {
    const list = [ex(), ex()]
    expect(restAfterLine(list, 1, 1, P)).toBe(null)
    expect(restAfterLine(list, 0, 1, P)).toBe(90)
    expect(restAfterLine(list, 0, 1, { ...P, nextRestSec: 180 })).toBe(180)
  })
  it('a set’s own rest wins, no timer included', () => {
    const e = ex()
    e.sets[0].restSec = 200
    expect(restAfterLine([e], 0, 0, P)).toBe(200)
    e.sets[0].restSec = 0
    expect(restAfterLine([e], 0, 0, P)).toBe(0)
  })
  it('a warm-up may rest shorter', () => {
    const e = ex({}, 3)
    e.sets[0].phase = 'warmup'; e.sets[1].phase = 'warmup'
    expect(restAfterLine([e], 0, 0, { ...P, warmupRestSec: 30 })).toBe(30)
    expect(restAfterLine([e], 0, 1, { ...P, warmupRestSec: 30 })).toBe(90)
  })
  it('a superset rests after the round, not between its exercises', () => {
    const list = [ex({}, 2), ex({}, 2), ex()].map((e, i) => (i < 2 ? { ...e, sg: 'a', target: { ...e.target, sg: 'a' } } : e))
    expect(restAfterLine(list, 0, 0, P)).toBe(null)
    expect(restAfterLine(list, 1, 0, P)).toBe(90)
  })
})
