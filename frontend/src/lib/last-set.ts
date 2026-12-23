// Last time's numbers beside each set (the "Last time" column of the Compact workout layout):
// work set N today reads work set N last time, a warm-up reads the same warm-up, and each side of
// a per-side set reads its own side. The matching is lastRowFor's (typo-check.js), the wording
// setLabel's, so the column, the "Last time" line and the typo question never disagree.
// Pure: `last` is lastEntryFor's answer, already in the unit the rows are shown in.
import { entryAs, entryDbLoad } from './dumbbells.ts'
import { modeOf, setLabel } from './history.ts'
import { isSideSet, isWarmupRow } from './workout-model.ts'
import { lastRowFor } from './typo-check.js'

type Row = Record<string, any>
export interface LastSet { text: string; row: Row }
/** One per row: the set last time, or its two sides, or null when there is nothing to show. */
export type LastSetCell = LastSet | { L: LastSet | null; R: LastSet | null } | null

export function lastSetsFor(entry: any, last: any): LastSetCell[] {
  const rows: Row[] = Array.isArray(entry?.sets) ? entry.sets : []
  const none = () => rows.map(() => null)
  if (!last?.sets?.length) return none()
  const mode = modeOf({ ...(entry.target || {}), id: entry.id })
  // Cardio keeps its own columns, and reps held against a hold last time compare nothing.
  if (mode === 'cardio' || (last.target && modeOf({ ...last.target, id: entry.id }) !== mode)) return none()
  // Dumbbells logged as a pair last time and per bell today read in today's meaning (dumbbells.ts).
  const all = [...(last.warmups || []).filter((s: Row) => s?.done), ...last.sets.filter((s: Row) => !isWarmupRow(s))]
  const then = (entryAs({ ...last, id: entry.id, sets: all } as any, entryDbLoad(entry)).sets || []) as Row[]
  // Only the numbers: no "each" or "per side" words, which would not fit a column.
  const cfg = { id: entry.id, mode, bodyweight: entry.target?.bodyweight }
  const cell = (row: Row | null): LastSet | null => {
    if (!row || !((row.r ?? row.sec ?? row.m) > 0)) return null
    const plain = { w: row.w, r: row.r, sec: row.sec, m: row.m }
    return { text: setLabel(entry.id, plain as any, cfg as any), row: plain }
  }
  return rows.map((s, i) => {
    if (!isSideSet(s)) return cell(lastRowFor(then, rows, i) as Row | null)
    const L = cell(lastRowFor(then, rows, i, 'L') as Row | null), R = cell(lastRowFor(then, rows, i, 'R') as Row | null)
    return L || R ? { L, R } : null
  })
}
