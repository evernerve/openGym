// The rest that follows a set, for the line drawn under it (components/SetRestBar.jsx). The same
// steps the workout takes when the set is ticked (views/Workout.jsx toggle), read ahead of time.
import { supersetUnits, setSpanAt } from './history.ts'
import { restSecFor, warmupRestSecFor, transitionRestFor, supersetGapFor, ownSetRest } from './supersetFlow.js'
import { pyramidRestFor } from './pyramid.js'

/** Seconds of rest after set `i` of exercise `idx`; 0 = this set has none; null = nothing follows it to rest for. */
export function restAfterLine(entries: any[], idx: number, i: number, prefs: { restSec?: number, warmupRestSec?: number | null, nextRestSec?: number | null }): number | null {
  const entry = entries[idx]
  const units: number[][] = supersetUnits(entries)
  const at = units.findIndex(u => u.includes(idx))
  const unit = units[at] ?? [idx]
  const start = setSpanAt(entry.sets, i)[0]
  const own = ownSetRest(entry.sets[start])
  const last = i === entry.sets.length - 1
  const closes = idx === unit[unit.length - 1]
  if (last && closes && at === units.length - 1) return null
  // Between the exercises of a superset there is only its own short gap, or nothing.
  if (!closes) {
    const gap = supersetGapFor(entries, unit)
    return gap > 0 ? own ?? gap : null
  }
  if (own != null) return own
  if (last) {
    const into = transitionRestFor(entries, unit, prefs.nextRestSec)
    if (into !== null) return into
  }
  const work = restSecFor(entries, unit, prefs.restSec, { idx, sec: pyramidRestFor(entry.target, entry.sets, start) } as any)
  return warmupRestSecFor(entry, start, work, prefs.warmupRestSec)
}
