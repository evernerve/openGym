// Tidy up imported exercises (components/TidyImports.jsx): an import leaves every name the catalogue
// did not know as an exercise of your own, lower case and without a picture. Each one gets one of
// four fates:
//   merge   its history moves onto the built-in exercise it is a repeat of (lib/exercise-merge.js)
//   borrow  it stays its own exercise with its own weights, and takes the pictures, muscles and
//           equipment of a similar built-in one (`mediaFrom`, lib/exercise-copy.ts)
//   keep    it stays as it is, with a tidy name
//   delete  it goes; logged sets stay in the history under its name
// suggestTidy proposes, the screen lets every row be changed, applyTidy does them all at once and
// returns what undoTidy needs to put everything back.
import type { Exercise } from '../types/library.ts'
import type { CustomExercise, LogProfile } from './log-workout.ts'
import { builtinById, smOf } from './exercises.ts'
import { exerciseMuscleSnapshot, MUSCLE_MODEL } from './muscles.ts'
import { MERGE_FIELDS, mergedAway, mergedInto, mergeExercise, mergePreview } from './exercise-merge.js'
import { exerciseAliases } from './exercise-aliases.js'
import { matchExercise } from './import-csv.js'
import { cleanupSg } from './history.ts'
import { stampWorkout } from './sync-merge.ts'

export type TidyAction = 'merge' | 'borrow' | 'keep' | 'delete'
export interface TidyRow {
  /** The exercise of your own. */
  id: string
  /** Its name, tidied. */
  name: string
  action: TidyAction
  /** The built-in exercise it merges into or borrows from. */
  target: string | null
  /** A guess to look at before applying. Choosing anything for the row settles it. */
  check: boolean
  /** For a merge: the merged exercise shows this name, not the built-in one. */
  keepName: boolean
}
type Suggestion = [action: TidyAction, target?: string, opts?: { check?: boolean; as?: string }]

const CHECK = { check: true }
// Names Strong (and people typing their own) use for what the catalogue calls something else. Only
// ever a proposal: the import itself (import-csv.js matchExercise) does not read it.
const KNOWN: Record<string, Suggestion> = {
  'chest fly': ['merge', '0596'],
  'face pull (cable)': ['merge', '5609'],
  'crunch (machine)': ['merge', '1452'],
  'inward chest press': ['merge', '1301'],
  'chest press (weight machine)': ['merge', '10671'],
  'bench press (plate loaded)': ['merge', '1041'],
  'lat pulldown - underhand (cable)': ['merge', '0245'],
  'lat pulldown (behind neck)': ['merge', '1325'],
  'high row (plate-loaded)': ['merge', '2662'],
  'rudern': ['merge', '1350'],
  'hack squat': ['merge', '0743'],
  'chalf extension (machine)': ['merge', '0594', { as: 'Calf Extension (Machine)' }],
  'calf extension (machine)': ['merge', '0594', CHECK],
  'seated overhead press (dumbbell)': ['merge', '0405'],
  'incline bench press - neutral-grip (dumbbell)': ['merge', '0321'],
  'single-arm cable crossover (cable)': ['merge', '6219'],
  'tricep press': ['merge', '1451'],
  'tricep kickback': ['merge', '0860', CHECK],
  'triceps pushdown (cable - straight bar)': ['merge', '0201'],
  'tricep pushdown (cable - reverse grip)': ['merge', '0207'],
  'single-arm tricep pushdown (cable)': ['merge', '1723'],
  'single-arm triceps extension down': ['merge', '1723', CHECK],
  'triceps extension (cable)': ['merge', '4115', CHECK],
  'cross-body triceps extension (cable)': ['merge', '3719'],
  'skullcrusher (barbell)': ['merge', '0060'],
  'spider curl': ['merge', '1628'],
  'wrist curl': ['merge', '0401', CHECK],
  'lean-away lateral raise (cable)': ['merge', '3880'],
  'external rotation (elbow at side, cable)': ['merge', '0235'],
  'underhand flexed-arm hang': ['merge', '9320'],
  'fixed arm hang': ['merge', '5055'],
  'staircase master': ['merge', '2311'],
  'cycling (indoor)': ['merge', '2138'],
  'running (treadmill)': ['merge', '2197'],
  'lat pulldown (weird weights)': ['borrow', '0198'],
  'butterfly (lower grip)': ['borrow', '0596'],
  'rudern (horizontal grip)': ['borrow', '1350'],
  'bayesian cable curl': ['borrow', '2656'],
  'behind back lateral raise (cable)': ['borrow', '0192'],
  'meadow rows': ['borrow', '4038'],
  'negative underhand pull-ups': ['borrow', '4725'],
  'abdominal push': ['borrow', '2268', CHECK],
  'crunch (flying)': ['delete'],
}
// "Tricep Pushdown (Cable-Reverse Grip)" and "triceps pushdown (cable - reverse grip)" are one name.
const keyOf = (n: unknown): string => String(n || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\btricep\b/g, 'triceps').trim()
const KNOWN_BY_KEY = new Map(Object.entries(KNOWN).map(([n, s]) => [keyOf(n), s]))

const SMALL = new Set(['at', 'to', 'and', 'with', 'on', 'of', 'the', 'for', 'in', 'or'])
/** An all lower case name with its words capitalised, the way built-in ones show. One with a capital was typed that way and stays. */
export function tidyName(name: unknown): string {
  const n = String(name || '').replace(/\s+/g, ' ').trim()
  if (n !== n.toLowerCase()) return n
  return n.replace(/\p{L}[\p{L}\p{M}\p{N}'’]*/gu, (w, at: number) => (at > 0 && SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
}

const list = <T>(v: T[] | null | undefined): T[] => (Array.isArray(v) ? v : [])

/** Your own exercises an import made that still have no picture: what the screen lists. */
export const tidyCandidates = (S: LogProfile | null | undefined): CustomExercise[] =>
  list(S?.customEx).filter(c => c && c.id && c.eq === 'custom' && !c.mediaFrom && !c.media)

export interface TidyUse { workouts: number; sets: number }
export const usedIn = (S: LogProfile, id: string): TidyUse => {
  const { workouts, sets } = mergePreview(S, id, null)
  return { workouts, sets }
}

/** What each of them looks like, one row per exercise. Changes nothing. */
export function suggestTidy(S: LogProfile): TidyRow[] {
  const rows = tidyCandidates(S).map((c): TidyRow => {
    const known = KNOWN_BY_KEY.get(keyOf(c.n))
    if (known) {
      const [action, target, opts] = known
      return { id: c.id, name: opts?.as || tidyName(c.n), action, target: target || null, check: !!opts?.check, keepName: true }
    }
    // The catalogue may have learnt the name since the import.
    const target = matchExercise(c.n)
    const found = target && builtinById(target) ? target : null
    return { id: c.id, name: tidyName(c.n), action: found ? 'merge' : 'keep', target: found, check: !!found, keepName: true }
  })
  // A merge that would mix two machines' weights, or a delete that has sets, is looked at first.
  // One with a history of its own is known by its own name already.
  return rows.map(r => {
    const concern = tidyConcern(S, r, rows)
    return concern ? { ...r, check: true, keepName: concern.kind !== 'history' } : r
  })
}

export type TidyConcern = { kind: 'history'; workouts: number } | { kind: 'shared'; name: string } | { kind: 'logged'; sets: number }
/** Why a row deserves a second look, or null. */
export function tidyConcern(S: LogProfile, row: TidyRow, rows: TidyRow[]): TidyConcern | null {
  if (row.action === 'delete') {
    const { sets } = usedIn(S, row.id)
    return sets ? { kind: 'logged', sets } : null
  }
  if (row.action !== 'merge' || !row.target) return null
  const { workouts } = usedIn(S, row.target)
  if (workouts) return { kind: 'history', workouts }
  const other = rows.find(r => r !== row && r.id !== row.id && r.action === 'merge' && r.target === row.target)
  return other ? { kind: 'shared', name: other.name } : null
}

/** Whether a row can be applied: a merge or a loan needs a built-in exercise to go to. */
const ready = (r: TidyRow): boolean => (r.action === 'keep' || r.action === 'delete' || !!builtinById(r.target))

// What borrowing copies. How sets are logged (a hold, one side at a time) stays the exercise's own.
function borrow(c: CustomExercise, from: Exercise): void {
  c.mediaFrom = from.id
  c.bp = from.bp ?? null
  c.eq = from.eq || ''
  // Muscles picked by hand are kept.
  if (list(c.primaries as string[]).length) return
  for (const k of ['primaries', 'secondaries', 'muscleGroups']) delete c[k]
  c.tg = from.tg || ''
  c.sm = smOf(from)
  if (from.mg) c.mg = from.mg; else delete c.mg
  c.mv = MUSCLE_MODEL
}

type Bag = Record<string, unknown>

/** Takes an exercise of your own out of the profile; what was logged with it keeps its name and muscles. */
export function removeCustomEx(S: LogProfile, ex: CustomExercise): void {
  const snapshot = exerciseMuscleSnapshot(ex)
  for (const w of list(S.workouts)) for (const e of list(w.entries)) {
    if (e.id !== ex.id) continue
    e.n = ex.n
    if (!e.muscleSnapshot || !Object.keys(e.muscleSnapshot).length) e.muscleSnapshot = snapshot
  }
  S.customEx = list(S.customEx).filter(x => x.id !== ex.id)
  for (const r of list(S.routines)) {
    // As a backup of another slot it goes too, with the plan it had there.
    for (const e of list(r.ex) as Bag[]) {
      if (!Array.isArray(e.subs) || !e.subs.includes(ex.id)) continue
      e.subs = e.subs.filter(id => id !== ex.id)
      if (!(e.subs as string[]).length) delete e.subs
      const cfg = { ...(e.subCfg as Bag | undefined) }
      delete cfg[ex.id]
      if (Object.keys(cfg).length) e.subCfg = cfg; else delete e.subCfg
    }
    if (!list(r.ex).some(e => e.id === ex.id)) continue
    r.ex = list(r.ex).filter(e => e.id !== ex.id)
    cleanupSg(r.ex)
  }
  if (S.exWeights) delete S.exWeights[ex.id]
  S.favEx = list(S.favEx as string[]).filter(id => id !== ex.id)
}

type Workouts = NonNullable<LogProfile['workouts']>
export interface TidyUndo { fields: Bag; workouts: Workouts; merged: string[] }
export interface TidyResult { merged: number; borrowed: number; kept: number; deleted: number; undo: TidyUndo }

const workoutKey = (w: Workouts[number]): string => (w.id != null ? String(w.id) : `${w.d}|${w.start}`)

/**
 * Does every row in `S` (a store draft). A merge shows your name or the built-in one, as its row
 * says (`keepName`); of two going to the same exercise, the first that keeps its name. Throws, before
 * anything is changed, when a row has nowhere to go or its exercise is in the workout running now.
 */
export function applyTidy(S: LogProfile, rows: TidyRow[], { now = Date.now() } = {}): TidyResult {
  const mine = rows.filter(r => list(S.customEx).some(c => c.id === r.id))
  if (!mine.every(ready)) throw new Error('Pick a different exercise.')
  if (list(S.active?.entries).some(e => mine.some(r => r.id === e.id && (r.action === 'merge' || r.action === 'delete')))) {
    throw new Error('Finish your current workout first')
  }
  const bag = S as unknown as Bag
  const ids = new Set(mine.map(r => r.id))
  const undo: TidyUndo = {
    fields: Object.fromEntries(MERGE_FIELDS.map((f: string) => [f, structuredClone(bag[f])])),
    workouts: structuredClone(list(S.workouts).filter(w => list(w.entries).some(e => ids.has(e.id!)))),
    merged: mine.filter(r => r.action === 'merge').map(r => r.id),
  }
  const out: TidyResult = { merged: 0, borrowed: 0, kept: 0, deleted: 0, undo }
  const named = new Set<string>()
  for (const r of mine) {
    const c = S.customEx!.find(x => x.id === r.id)!
    if (r.action === 'delete') { removeCustomEx(S, c); out.deleted++; continue }
    // Before a merge as well: the name it goes by becomes one of the target's other names.
    c.n = r.name || c.n
    if (r.action === 'keep') { out.kept++; continue }
    if (r.action === 'borrow') { borrow(c, builtinById(r.target)!); out.borrowed++; continue }
    const name = c.n
    mergeExercise(S, r.id, r.target!, { now })
    out.merged++
    if (r.keepName && !named.has(r.target!)) {
      bag.exShownName = { ...(bag.exShownName as Bag | undefined), [r.target!]: name }
      named.add(r.target!)
    }
  }
  return out
}

/** Puts everything applyTidy did back, stamped as an edit made now so a sync keeps it. */
export function undoTidy(S: LogProfile, undo: TidyUndo, { now = Date.now() } = {}): void {
  const bag = S as unknown as Bag
  for (const [f, v] of Object.entries(undo.fields)) {
    if (v === undefined) delete bag[f]
    else bag[f] = structuredClone(v)
  }
  const back = new Map(undo.workouts.map(w => [workoutKey(w), w]))
  S.workouts = list(S.workouts).map(w => {
    const old = back.get(workoutKey(w))
    if (!old) return w
    const restored = structuredClone(old)
    stampWorkout(restored, now)
    return restored
  })
  if (undo.merged.length) S.exMerged = { ...S.exMerged, ...Object.fromEntries(undo.merged.map(id => [id, { into: null, _ts: now }])) }
}

/** The built-in exercises something was merged into that go by more than one name, for choosing which. */
export function mergedNames(S: LogProfile): { ex: Exercise; names: string[] }[] {
  const into = new Set([...(mergedAway(S) || [])].map(id => mergedInto(S, id) as string))
  return [...into].flatMap(id => {
    const ex = builtinById(id)
    const names: string[] = ex ? exerciseAliases(ex, (S as unknown as { exAliases?: Record<string, unknown> }).exAliases) : []
    return ex && names.length ? [{ ex, names }] : []
  })
}
