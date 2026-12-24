import { expect, it } from 'vitest'
import { rowChange } from './row-change.ts'

const s = (w: number, done = false) => ({ w, r: 8, done })
it('finds the row that came or went', () => {
  expect(rowChange([s(40), s(50)], [s(40), s(50), s(50)])).toEqual({ at: 2, added: 1, removed: 0 })
  expect(rowChange([s(40), s(50), s(60)], [s(40), s(60)])).toEqual({ at: 1, added: 0, removed: 1 })
  expect(rowChange([s(40), s(50)], [s(20), s(30), s(40), s(50)])).toEqual({ at: 0, added: 2, removed: 0 })
  expect(rowChange(['a', 'b'], ['a'])).toEqual({ at: 1, added: 0, removed: 1 })
})
it('says nothing when only a value changed', () => {
  expect(rowChange([s(40)], [s(40, true)])).toBe(null)
})
