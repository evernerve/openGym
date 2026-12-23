import { describe, expect, it } from 'vitest'
import { DEFAULT_SORT, exerciseStats, pickSort, sortExercises } from './exercise-sort.ts'

const ex = (id: string, n: string) => ({ id, n }) as any
const LIST = [ex('d', 'Dip'), ex('b', 'bench press'), ex('a', 'Arm curl'), ex('c', 'Crunch')]
const set = (done = true) => ({ w: 10, r: 5, done })
const W = [
  { id: '1', d: '2026-12-01', start: 1, entries: [{ id: 'b', sets: [set()] }, { id: 'c', sets: [set()] }] },
  { id: '2', d: '2026-12-08', start: 2, entries: [{ id: 'b', sets: [set()] }, { id: 'b', sets: [set()] }, { id: 'a', sets: [set(false)] }] },
  { id: '3', d: '2026-12-08', start: 3, entries: [{ id: 'd', sets: [set()] }] },
] as any
const S = (o = {}) => ({ workouts: W, ...o }) as any
const ids = (sort: any, s = S()) => sortExercises(LIST, sort, s, e => e.n!, exerciseStats(s.workouts)).map(e => e.id).join('')

describe('exercise order', () => {
  it('counts a workout once per exercise, and only with a ticked set', () => {
    const st = exerciseStats(W)
    expect(st.get('b')).toEqual({ count: 2, d: '2026-12-08', start: 2 })
    expect(st.has('a')).toBe(false)
    expect(exerciseStats(undefined).size).toBe(0)
  })
  it('sorts by name whatever the capitals, favourites on top both ways', () => {
    expect(ids(DEFAULT_SORT)).toBe('abcd')
    expect(ids({ by: 'name', desc: true })).toBe('dcba')
    expect(ids(DEFAULT_SORT, S({ favEx: ['c'] }))).toBe('cabd')
  })
  it('puts names that start with a digit after the letters', () => {
    const list = [ex('1', '3/4 sit-up'), ex('2', 'Air bike')]
    expect(sortExercises(list, DEFAULT_SORT, S(), e => e.n!, new Map()).map(e => e.id)).toEqual(['2', '1'])
  })
  it('sorts by how often, what was never done last in both directions', () => {
    expect(ids({ by: 'freq', desc: true })).toBe('bcda')
    expect(ids({ by: 'freq', desc: false })).toBe('cdba')
    expect(ids({ by: 'freq', desc: true }, S({ favEx: ['a'] }))).toBe('bcda')
  })
  it('sorts by the last time, two workouts on one day by their start', () => {
    expect(ids({ by: 'last', desc: true })).toBe('dbca')
    expect(ids({ by: 'last', desc: false })).toBe('cbda')
  })
  it('a tap on the order in use turns it round, another starts at its useful end', () => {
    expect(pickSort(DEFAULT_SORT, 'name')).toEqual({ by: 'name', desc: true })
    expect(pickSort(DEFAULT_SORT, 'freq')).toEqual({ by: 'freq', desc: true })
    expect(pickSort({ by: 'last', desc: true }, 'last')).toEqual({ by: 'last', desc: false })
  })
})
