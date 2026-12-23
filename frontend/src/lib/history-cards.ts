// What a workout's card in History says: its exercises with how many sets and the best one, and
// the months the list is split into.
import { completedRepsOf, metricModeForEntry, metricRowsForEntry, bestWeightForEntry } from './history/metrics.ts'
import { betterWeight } from './exercises.ts'
import { isSideSet } from './workout-model.ts'
import type { Entry, SetRow, Workout } from '../types/model.ts'

export interface CardLine { id: string; entry: Entry; sets: number; best: SetRow | null; pr: boolean }

const num = (v: unknown): number => Number(v) || 0
// A left and a right row logged apart are one set, the way a plan counts them.
const countSets = (rows: SetRow[]): number => {
  const left = rows.filter(r => r.side === 'L').length, right = rows.filter(r => r.side === 'R').length
  return rows.length - left - right + Math.max(left, right)
}
const weightOf = (id: string, s: SetRow): number => bestWeightForEntry({ id, sets: [s] })

/** The best of an entry's finished work sets: the heaviest (the least help on an assisted machine)
 *  with the most reps, or for the rest the longest, then the heaviest. */
export function bestSetOf(entry: Entry): SetRow | null {
  const mode = metricModeForEntry(entry) || 'reps'
  let best: SetRow | null = null
  for (const s of metricRowsForEntry(entry, mode)) {
    if (!best) { best = s; continue }
    if (mode === 'reps') {
      const a = weightOf(entry.id, best), b = weightOf(entry.id, s)
      if (a === b ? completedRepsOf(s) > completedRepsOf(best) : betterWeight(entry.id, a, b) === b) best = s
    } else {
      const size = (r: SetRow): number => (mode === 'time' ? num(r.sec) : mode === 'distance' ? num(r.m) : num(r.km) || num(r.min))
      if (size(s) > size(best) || (size(s) === size(best) && num(s.w) > num(best.w))) best = s
    }
  }
  return best
}

/** One line per exercise with something done in it, in the order it was trained. `records`: the
 *  exercises it set a record in (imported-records.ts recordsOf), else the ones saved with it. */
export function cardLines(w: Workout, records: string[] = Array.isArray(w.prs) ? w.prs : []): CardLine[] {
  const prs = new Set(records.map(String))
  return (w.entries || []).flatMap(entry => {
    const rows = metricRowsForEntry(entry, metricModeForEntry(entry) || 'reps')
    if (!rows.length) return []
    return [{ id: entry.id, entry, sets: rows.some(isSideSet) ? rows.length : countSets(rows), best: bestSetOf(entry), pr: prs.has(String(entry.id)) }]
  })
}

/** Rows that are newest first, split at every new month: [{ month: '2026-12', rows }]. */
export function byMonth<T extends { d: string }>(rows: T[]): { month: string; rows: T[] }[] {
  const out: { month: string; rows: T[] }[] = []
  for (const r of rows) {
    const month = String(r.d).slice(0, 7)
    const last = out[out.length - 1]
    if (last && last.month === month) last.rows.push(r)
    else out.push({ month, rows: [r] })
  }
  return out
}
