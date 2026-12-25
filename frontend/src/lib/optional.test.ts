import { expect, it } from 'vitest'
import { isOptional, setOptional } from './optional.ts'

const state = () => ({
  routines: [{ id: 'r', ex: [{ id: 'a' }, { id: 'b' }, { id: 'a' }] }],
  active: { entries: [{ id: 'a', rid: 'r', target: { sets: 3 } }, { id: 'c' }, { id: 'a', rid: 'r', target: { sets: 2 } }] },
}) as any

it('is a must unless marked', () => {
  expect([isOptional({}), isOptional({ target: { optional: true } })]).toEqual([false, true])
})
it('marks the workout and the same place in the template, and takes it off again', () => {
  const S = state()
  setOptional(S, 2, true)
  expect(S.active.entries.map(isOptional)).toEqual([false, false, true])
  expect(S.routines[0].ex).toEqual([{ id: 'a' }, { id: 'b' }, { id: 'a', optional: true }])
  setOptional(S, 2, false)
  expect(S).toEqual(state())
})
it('marks an exercise added in the workout there only', () => {
  const S = state()
  setOptional(S, 1, true)
  expect(isOptional(S.active.entries[1])).toBe(true)
  expect(S.routines).toEqual(state().routines)
})
