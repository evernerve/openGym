import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { MARK_BOX, MARK_PATH, MARK_POLYS } from './brand-mark.js'

describe('the Colossus mark', () => {
  it('fills its box exactly, so nothing sized from the box is cut off', () => {
    const pts = MARK_POLYS.flat()
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1])
    const [x, y, w, h] = MARK_BOX
    expect(Math.min(...ys)).toBe(y)
    expect(Math.max(...ys)).toBe(y + h)
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(x)
    expect(Math.min(...xs) - x).toBeLessThan(2)
    expect(Math.max(...xs)).toBeLessThanOrEqual(x + w)
  })
  it('stays inside the circle Android promises to show', () => {
    for (const [x, y] of MARK_POLYS.flat()) expect(Math.hypot(x - 256, y - 256)).toBeLessThan(234)
  })
  it('is the one the boot screen draws', () => {
    const html = readFileSync(join(import.meta.dirname, '../../index.html'), 'utf8')
    const drawn = [...html.matchAll(/<path class="(?:ray|face)[^"]*" d="([^"]*)"/g)].map(m => m[1]).join('')
    expect(drawn).toBe(MARK_PATH)
  })
})
