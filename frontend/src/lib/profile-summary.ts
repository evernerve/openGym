// The numbers on Profile that no other screen works out: workouts in each of the last weeks, and
// the muscles this week hit.
import { isoOf, todayISO, weekKey, weekStartOf } from './format.ts'
import { loadOfWorkouts } from './muscles.ts'
import type { ISODate, State } from '../types/model.ts'

export interface WeekBar { key: ISODate; n: number; current: boolean }

/** The last `n` weeks, oldest first, each keyed by its first day. */
export function weekBars(S: State, today: ISODate = todayISO(), n = 8): WeekBar[] {
  const ws = weekStartOf(S)
  const current = weekKey(today, ws)
  const counts = new Map<ISODate, number>()
  for (const w of S.workouts || []) {
    const k = weekKey(w.d, ws)
    counts.set(k, (counts.get(k) || 0) + 1)
  }
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(current + 'T12:00:00')
    d.setDate(d.getDate() - (n - 1 - i) * 7)
    const key = isoOf(d)
    return { key, n: counts.get(key) || 0, current: key === current }
  })
}

/** This week's sets per muscle, and the muscles that got any, most first. */
export function weekMuscles(S: State, today: ISODate = todayISO()): { load: Record<string, number>; top: { slug: string; n: number }[] } {
  const ws = weekStartOf(S), key = weekKey(today, ws)
  const load = loadOfWorkouts((S.workouts || []).filter(w => weekKey(w.d, ws) === key)) as Record<string, number>
  const top = Object.entries(load).filter(([, n]) => n > 0).map(([slug, n]) => ({ slug, n })).sort((a, b) => b.n - a.n)
  return { load, top }
}
