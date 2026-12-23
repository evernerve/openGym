// The numbers on Profile that no other screen works out: workouts in each of the last weeks or
// months, and the muscles this one hit.
import { isoOf, todayISO, weekKey, weekStartOf } from './format.ts'
import { loadOfWorkouts } from './muscles.ts'
import type { ISODate, State } from '../types/model.ts'

/** What Profile looks at: this week and the weeks before it, or months. */
export type Period = 'week' | 'month'
export interface PeriodBar { key: ISODate; n: number; current: boolean }

// The first day of the week or month a day is in.
const periodKey = (d: ISODate, period: Period, weekStart: number): ISODate => (period === 'month' ? d.slice(0, 7) + '-01' : weekKey(d, weekStart))

// Which of the two Profile shows is this device's choice, like a chart's range: kept in
// localStorage, not in the profile.
const PERIOD_KEY = 'gym_profile_period'
export function readPeriod(): Period {
  try { return localStorage.getItem(PERIOD_KEY) === 'month' ? 'month' : 'week' } catch { return 'week' }
}
export function writePeriod(period: Period): void {
  try { localStorage.setItem(PERIOD_KEY, period) } catch { /* no storage: back to weeks next time */ }
}

/** The last `n` weeks or months, oldest first, each keyed by its first day. */
export function periodBars(S: State, period: Period = 'week', today: ISODate = todayISO(), n = 8): PeriodBar[] {
  const ws = weekStartOf(S)
  const current = periodKey(today, period, ws)
  const counts = new Map<ISODate, number>()
  for (const w of S.workouts || []) {
    const k = periodKey(w.d, period, ws)
    counts.set(k, (counts.get(k) || 0) + 1)
  }
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(current + 'T12:00:00')
    if (period === 'month') d.setMonth(d.getMonth() - (n - 1 - i))
    else d.setDate(d.getDate() - (n - 1 - i) * 7)
    const key = isoOf(d)
    return { key, n: counts.get(key) || 0, current: key === current }
  })
}

/** This week's or month's sets per muscle, and the muscles that got any, most first. */
export function periodMuscles(S: State, period: Period = 'week', today: ISODate = todayISO()): { load: Record<string, number>; top: { slug: string; n: number }[] } {
  const ws = weekStartOf(S), key = periodKey(today, period, ws)
  const load = loadOfWorkouts((S.workouts || []).filter(w => periodKey(w.d, period, ws) === key)) as Record<string, number>
  const top = Object.entries(load).filter(([, n]) => n > 0).map(([slug, n]) => ({ slug, n })).sort((a, b) => b.n - a.n)
  return { load, top }
}
