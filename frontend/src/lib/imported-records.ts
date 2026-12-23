// The records in a workout that came from another app. An import files every workout with an empty
// `prs`, so its card in History said "0 PR" however heavy it was. They are worked out here when a
// workout is shown, by the rule a finished workout is judged by (finish-workout.ts isWeightPr: a
// load that beats every load before it), and never stored: the log stays as it was imported.
import { beatsWeight } from './exercises.ts'
import { bestWeightForEntry } from './history/metrics.ts'
import { entryAs, entryDbLoad } from './dumbbells.ts'
import type { State, Workout } from '../types/model.ts'

/** Whether a workout was imported: its id is the one import-csv.js importId gives it. */
export const isImported = (w: Workout | null | undefined): boolean => /^iw/.test(String(w?.id || ''))

const MEANINGS = ['as', 'each', 'total'] as const

// Every imported workout's records by its id, in one pass from the oldest workout to the newest.
function importedRecords(workouts: Workout[]): Map<string, string[]> {
  const out = new Map<string, string[]>()
  // The best load so far of an exercise, in each meaning a dumbbell weight can have.
  const best = new Map<string, number>()
  const oldestFirst = workouts.filter(Boolean)
    .sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : (Number(a.start) || 0) - (Number(b.start) || 0)))
  for (const w of oldestFirst) {
    const entries = (w.entries || []).filter(Boolean)
    if (isImported(w)) {
      const prs = entries.filter(e => beatsWeight(e.id, bestWeightForEntry(e), best.get(e.id + '|' + entryDbLoad(e)) || 0))
      out.set(String(w.id), [...new Set(prs.map(e => e.id))])
    }
    // Raised after the whole workout is judged: it is held against the days before it, not itself.
    for (const e of entries) {
      const top = bestWeightForEntry(e), plain = entryDbLoad(e) === 'as'
      for (const as of MEANINGS) {
        const key = e.id + '|' + as, load = plain ? top : bestWeightForEntry(entryAs(e, as))
        if (beatsWeight(e.id, load, best.get(key) || 0)) best.set(key, load)
      }
    }
  }
  return out
}

// Asked by every card on every render, so the pass is kept until the log changes.
const cache = new WeakMap<Workout[], Map<string, string[]>>()

/** The exercises a workout set a record in: worked out for an imported one, else what was saved. */
export function recordsOf(S: Pick<State, 'workouts'> | null | undefined, w: Workout): string[] {
  const saved = Array.isArray(w.prs) ? w.prs : []
  if (!isImported(w) || !Array.isArray(S?.workouts)) return saved
  let records = cache.get(S.workouts)
  if (!records) cache.set(S.workouts, records = importedRecords(S.workouts))
  return records.get(String(w.id)) || saved
}
