import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, it } from 'vitest'
import { contrast } from './accent.js'
import { SKINS, skinOf } from './skins.ts'

const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8')
it('draws in the page the colours the picker shows', () => {
  for (const s of SKINS.slice(1)) {
    for (const [sel, [bg, surface, second]] of [[`:root[data-skin="${s.id}"]`, s.dark], [`:root[data-theme="light"][data-skin="${s.id}"]`, s.light]]) {
      const body = css.split('\n').find(l => l.startsWith(sel + '{')) || ''
      for (const want of [`--bg:${bg};`, `--surface:${surface};`, `--surface-2:${second};`]) expect(body, sel).toContain(want)
    }
  }
})
it('keeps the main and the secondary text readable on every page and card', () => {
  for (const s of SKINS) {
    for (const bg of s.dark) { expect(contrast('#ffffff', bg)).toBeGreaterThan(10); expect(contrast('#a5a5ad', bg), s.id).toBeGreaterThan(4.5) }
    for (const bg of s.light) expect(contrast('#5b5b61', bg), s.id).toBeGreaterThan(4.5)
  }
})
it('falls back to the plain one', () => {
  expect(skinOf({ skin: 'from-the-future' }).id).toBe('plain')
  expect(skinOf(null).id).toBe('plain')
})
