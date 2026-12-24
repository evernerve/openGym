import { expect, it } from 'vitest'
import { follow, settle } from './reach.js'

it('opens slower than the finger, closes with it, and stays in its bounds', () => {
  expect(follow(0, 100, 200)).toBeCloseTo(0.33)
  expect(follow(1, -100, 200)).toBeCloseTo(0.5)
  expect(follow(0, 900, 200)).toBe(1)
  expect(follow(1, -900, 200)).toBe(0)
})
it('settles by the flick, or else by how far it is', () => {
  expect(settle(0.1, 1)).toBe(1)
  expect(settle(0.9, -1)).toBe(0)
  expect(settle(0.6, 0)).toBe(1)
  expect(settle(0.3, 0)).toBe(0)
})
