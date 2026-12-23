import { expect, it, vi } from 'vitest'
import { needsTouchGuard, setEdgeStretch } from './edge-stretch.ts'

it('tells the Android shell, and is quiet without one', () => {
  const stretch = vi.fn()
  setEdgeStretch(true, { ColossusEdge: { stretch } })
  expect(stretch).toHaveBeenCalledWith(true)
  expect(() => setEdgeStretch(true, {})).not.toThrow()
})
it('leaves the scroll to the browser on Android only', () => {
  expect(needsTouchGuard('Mozilla/5.0 (Linux; Android 17; Pixel) Chrome/140')).toBe(false)
  expect(needsTouchGuard('Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)')).toBe(true)
})
