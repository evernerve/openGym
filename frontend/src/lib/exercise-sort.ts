// The order of the exercise lists (the "Add exercise" page and the Exercises tab): by name, by how
// often you did an exercise, or by when you last did it. Name from A to Z is how the lists always
// were, favourites on top, and a search keeps its best matches first. Any other order is what it says.
import type { Exercise } from '../types/library.ts'
import type { State } from '../types/model.ts'
import { favIds } from './favourites.js'

export type SortBy = 'name' | 'freq' | 'last'
export interface ExerciseSort { by: SortBy; desc: boolean }
export interface ExerciseStat { count: number; d: string; start: number }

export const DEFAULT_SORT: ExerciseSort = { by: 'name', desc: false }
export const isDefaultSort = (s: ExerciseSort): boolean => s.by === 'name' && !s.desc

/** A tap in the sort menu: the order it is already in turns round, another starts at its useful end. */
export const pickSort = (now: ExerciseSort, by: SortBy): ExerciseSort =>
  now.by === by ? { by, desc: !now.desc } : { by, desc: by !== 'name' }

// This device's choice, kept in localStorage like the Profile's week or month.
const KEY = 'gym_exercise_sort'
export function readSort(): ExerciseSort {
  try {
    const [by, dir] = (localStorage.getItem(KEY) || '').split(':')
    if (by === 'name' || by === 'freq' || by === 'last') return { by, desc: dir === 'desc' }
  } catch { /* no storage */ }
  return DEFAULT_SORT
}
export function writeSort(s: ExerciseSort): void {
  try { localStorage.setItem(KEY, s.by + ':' + (s.desc ? 'desc' : 'asc')) } catch { /* A to Z next time */ }
}

/** In how many workouts each exercise was done, and the latest of them. A set must be ticked to count. */
export function exerciseStats(workouts: State['workouts'] | undefined): Map<string, ExerciseStat> {
  const out = new Map<string, ExerciseStat>()
  for (const w of workouts || []) {
    const done = new Set<string>()
    for (const e of w.entries || []) if ((e.sets || []).some(x => x.done)) done.add(e.id)
    const start = Number(w.start) || 0
    for (const id of done) {
      const s = out.get(id)
      if (!s) out.set(id, { count: 1, d: w.d, start })
      else {
        s.count++
        if (w.d > s.d || (w.d === s.d && start > s.start)) { s.d = w.d; s.start = start }
      }
    }
  }
  return out
}

/**
 * The list in the chosen order. By name the favourites lead, then your own exercises, as
 * they always did, and a name that starts with a digit comes after the letters. By how often or
 * how recently, what you never did comes last in both directions, by name.
 */
export function sortExercises<E extends Exercise>(list: E[], sort: ExerciseSort, S: State, nameOf: (e: E) => string, stats: Map<string, ExerciseStat>): E[] {
  const { compare } = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true })
  const fav = new Set<string>(favIds(S))
  const own = new Set(((S.customEx || []) as Exercise[]).map(e => e.id))
  const dir = sort.desc ? -1 : 1
  type Row = { n: string; z: number }
  const byName = (a: Row, b: Row) => (a.z - b.z) || compare(a.n, b.n)
  return list
    .map(e => ({ e, n: nameOf(e), s: stats.get(e.id), z: /^\P{L}/u.test(nameOf(e)) ? 1 : 0, f: fav.has(e.id) ? 2 : own.has(e.id) ? 1 : 0 }))
    .sort((a, b) => {
      if (sort.by === 'name') return (b.f - a.f) || dir * byName(a, b)
      if (!a.s || !b.s) return (a.s ? -1 : 0) + (b.s ? 1 : 0) || byName(a, b)
      const diff = sort.by === 'freq' ? a.s.count - b.s.count
        : a.s.d === b.s.d ? a.s.start - b.s.start : a.s.d < b.s.d ? -1 : 1
      return dir * diff || byName(a, b)
    })
    .map(x => x.e)
}
