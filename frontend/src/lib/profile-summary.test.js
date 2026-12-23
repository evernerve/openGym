// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import { periodBars, periodMuscles, readPeriod, writePeriod } from './profile-summary.ts'

const S = ds => ({ weekStart: 1, workouts: ds.map(d => ({ d, entries: [{ id: '0025', target: { mode: 'reps' }, sets: [{ w: 60, r: 8, done: true }, { w: 60, r: 8, done: true }] }] })) })

describe('the Profile summary', () => {
  it('counts the workouts of each week, empty ones too', () => {
    const bars = periodBars(S(['2026-12-23', '2026-12-21', '2026-12-20', '2026-12-01']), 'week', '2026-12-23', 4)
    expect(bars.map(b => [b.key, b.n])).toEqual([['2026-11-30', 1], ['2026-12-07', 0], ['2026-12-14', 1], ['2026-12-21', 2]])
    expect(bars.map(b => b.current)).toEqual([false, false, false, true])
  })
  it('adds up this week only, most trained muscle first', () => {
    const { top } = periodMuscles(S(['2026-12-23', '2026-12-14']), 'week', '2026-12-23')
    expect(top[0].slug).toBe('chest')
    expect(top[0].n).toBe(2)
    expect(periodMuscles(S(['2026-12-14']), 'week', '2026-12-23').top).toEqual([])
  })
  it('counts the workouts of each month, across a new year', () => {
    const bars = periodBars(S(['2027-01-31', '2027-01-01', '2026-12-31', '2026-10-15']), 'month', '2027-01-31', 4)
    expect(bars.map(b => [b.key, b.n])).toEqual([['2026-10-01', 1], ['2026-11-01', 0], ['2026-12-01', 1], ['2027-01-01', 2]])
    expect(bars.map(b => b.current)).toEqual([false, false, false, true])
  })
  it('adds up the calendar month, not the last 30 days', () => {
    expect(periodMuscles(S(['2026-12-23', '2026-12-01', '2026-11-30']), 'month', '2026-12-23').top[0]).toEqual({ slug: 'chest', n: 4 })
  })
})

describe('the week or month choice', () => {
  beforeEach(() => localStorage.clear())
  it('starts on the week and remembers the month', () => {
    expect(readPeriod()).toBe('week')
    writePeriod('month')
    expect(readPeriod()).toBe('month')
  })
})
