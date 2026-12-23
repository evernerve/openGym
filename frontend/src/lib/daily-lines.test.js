import { describe, expect, it } from 'vitest'
import { QUOTES, TIPS, ofDay } from './daily-lines.ts'

describe('the line and the tip of the day', () => {
  it('stays the same all day and moves on the next', () => {
    expect(ofDay(TIPS, '2026-12-23')).toBe(ofDay(TIPS, '2026-12-23'))
    expect(ofDay(TIPS, '2026-12-24')).not.toBe(ofDay(TIPS, '2026-12-23'))
  })
  it('gets round to every one', () => {
    const days = Array.from({ length: QUOTES.length }, (_, i) => '2026-12-' + String(i + 1).padStart(2, '0'))
    expect(new Set(days.map(d => ofDay(QUOTES, d))).size).toBe(QUOTES.length)
  })
  it('names a source for every tip', () => {
    for (const x of TIPS) { expect(x.source).toMatch(/\d{4}$/); expect(x.url).toMatch(/^https:\/\/(pubmed|pmc)\.ncbi\.nlm\.nih\.gov\//) }
  })
})
