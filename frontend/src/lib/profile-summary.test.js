import { describe, expect, it } from 'vitest'
import { weekBars, weekMuscles } from './profile-summary.ts'

const S = ds => ({ weekStart: 1, workouts: ds.map(d => ({ d, entries: [{ id: '0025', target: { mode: 'reps' }, sets: [{ w: 60, r: 8, done: true }, { w: 60, r: 8, done: true }] }] })) })

describe('the Profile summary', () => {
  it('counts the workouts of each week, empty ones too', () => {
    const bars = weekBars(S(['2026-12-23', '2026-12-21', '2026-12-20', '2026-12-01']), '2026-12-23', 4)
    expect(bars.map(b => [b.key, b.n])).toEqual([['2026-11-30', 1], ['2026-12-07', 0], ['2026-12-14', 1], ['2026-12-21', 2]])
    expect(bars.map(b => b.current)).toEqual([false, false, false, true])
  })
  it('adds up this week only, most trained muscle first', () => {
    const { top } = weekMuscles(S(['2026-12-23', '2026-12-14']), '2026-12-23')
    expect(top[0].slug).toBe('chest')
    expect(top[0].n).toBe(2)
    expect(weekMuscles(S(['2026-12-14']), '2026-12-23').top).toEqual([])
  })
})
