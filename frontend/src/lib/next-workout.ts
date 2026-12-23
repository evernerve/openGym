// The next workout, planned from outside the app (Claude's answer pasted in, claude-share.ts): one
// of the profile's routines, with the exact sets to do, put in front of the user to start when ready.
//
// Two existing pieces carry it, so every app, watch and reminder reads it as it reads any plan:
//   - S.sessionTargets (session-targets.js): the rows the workout opens at, used once.
//   - S.queue (queue.ts), a week of one session, for "whenever I train next": it is today's
//     workout on every day until it is done. With a date, that day's pick (day-pick.ts) instead.
// The routine itself, its progression and its stored weights are never written.
import { isoOf } from './format.ts'
import { modeOf, isPerSide } from './history.ts'
import { exOr } from './exercises.ts'
import { checkTarget } from './session-targets.js'
import { queueOf, queueRemaining } from './queue.ts'
import { setDayPick } from './day-pick.ts'
import type { ISODate, State } from '../types/model.ts'

/** How long a workout planned for "whenever I train next" keeps its rows. */
export const OPEN_DAYS = 14
export const NEXT_NOTE_MAX = 500
/** Marks the one-session queue written here, so a later plan replaces it and nobody else's. */
const MARK = 'nextWorkout'

export interface NextSet { reps?: number; seconds?: number; weight?: number; rest_sec?: number; warmup?: boolean }
export interface NextExercise { exercise: string; position?: number; sets: NextSet[] }
export interface NextWorkoutInput {
  routine_id: string
  exercises: NextExercise[]
  date?: ISODate
  unit?: 'kg' | 'lb'
  note?: string
  by?: string
}
export interface NextProblem { field: string; problem: string }
interface TargetRow { w?: number; r?: number; sec?: number; rest?: number; warmup?: true }
export interface NextTarget {
  rid: string; d: ISODate; until?: ISODate; unit: 'kg' | 'lb'; by: string; note?: string
  ex: { id: string; slot?: number; rows: TargetRow[] }[]
  off?: boolean; used?: string; _ts: number
}

const dayFrom = (now: number, days: number): ISODate => {
  const d = new Date(now)
  return isoOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, 12))
}

/**
 * Plans the next workout in `S` (mutated only when nothing is wrong). `now` is the clock of the
 * call, the same on a retry. → { id, target } or { problems }.
 */
export function planNextWorkout(S: State, input: NextWorkoutInput, now: number = Date.now()): { id: string; target: NextTarget; problems?: undefined } | { problems: NextProblem[] } {
  const routine = (S.routines || []).find(r => r && r.id === input.routine_id)
  if (!routine) return { problems: [{ field: 'routine_id', problem: 'no routine with this id' }] }
  const problems: NextProblem[] = []
  const slots = routine.ex || []
  const ex = (input.exercises || []).map((e, i) => {
    const want = String(e.exercise || '').trim().toLowerCase()
    const same = (at: number) => slots[at]!.id === e.exercise || exOr(slots[at]!.id)?.n?.toLowerCase() === want
    const hits = slots.map((_, at) => at).filter(same)
    const at = e.position != null ? hits.find(h => h === e.position! - 1) : hits[0]
    if (at == null) {
      problems.push({ field: `exercises[${i}]`, problem: `"${e.exercise}" is not in "${routine.name}"${e.position != null ? ` at position ${e.position}` : ''}` })
      return null
    }
    if (e.position == null && hits.length > 1) problems.push({ field: `exercises[${i}]`, problem: 'the routine has this exercise more than once: pass its position' })
    const rows = (e.sets || []).map(s => ({
      ...(s.weight != null ? { w: s.weight } : s.reps != null ? { w: 0 } : {}),
      ...(s.reps != null ? { r: s.reps } : {}),
      ...(s.seconds != null ? { sec: s.seconds } : {}),
      ...(s.rest_sec != null ? { rest: s.rest_sec } : {}),
      ...(s.warmup === true ? { warmup: true as const } : {}),
    }))
    // The place only when it is needed to tell two apart, so moving an exercise keeps the plan.
    return { id: slots[at]!.id, ...(hits.length > 1 ? { slot: at } : {}), rows }
  }).filter(x => x != null)

  if (input.date && input.date < dayFrom(now, 0)) problems.push({ field: 'date', problem: 'is in the past' })
  const q = queueOf(S)
  const mine = !!q && q[MARK] === true
  if (!input.date && ((q && !mine && queueRemaining(S, dayFrom(now, 0)).length) || S.scheduleMode === 'rotation')) {
    problems.push({ field: 'date', problem: 'another plan already decides which workout is next (a rotation or a coach week): pass the date this workout is for' })
  }
  const note = String(input.note || '').trim().slice(0, NEXT_NOTE_MAX)
  const target: NextTarget = {
    rid: routine.id,
    d: input.date || dayFrom(now, 0),
    ...(input.date ? {} : { until: dayFrom(now, OPEN_DAYS) }),
    unit: input.unit === 'kg' || input.unit === 'lb' ? input.unit : S.unit === 'lb' ? 'lb' : 'kg',
    by: String(input.by || '').trim() || 'Claude',
    ...(note ? { note } : {}),
    ex,
    _ts: now,
  }
  if (!problems.length) {
    const checked = checkTarget(target, routine, { modeOf, isPerSide })
    if (!checked.ok) problems.push(...(checked.errors || []).map((problem: string) => ({ field: 'exercises', problem })))
  }
  if (problems.length) return { problems }

  // Only one workout is "next": an earlier plan for the same day, or an earlier open one, is
  // switched off (never deleted: `off` is what the other devices merge).
  const all = { ...((S as Record<string, unknown>).sessionTargets as Record<string, NextTarget> | undefined) }
  for (const [id, x] of Object.entries(all)) {
    if (!x || x.used || x.off) continue
    const replaced = input.date
      ? x.rid === routine.id && (x.d === input.date || !!x.until)
      : !!x.until
    if (replaced) all[id] = { ...x, off: true, _ts: now }
  }
  const id = 'nw' + now.toString(36)
  all[id] = target
  ;(S as Record<string, unknown>).sessionTargets = all

  if (input.date) {
    if (mine && q.ids.includes(routine.id)) S.queue = null
    S.dayPlan = { ...(S.dayPlan || {}) }
    if (S.dayPlanIds) S.dayPlanIds = { ...S.dayPlanIds }
    setDayPick(S, input.date, [routine.id])
  } else {
    // A pick or rest marked for today by hand would hide it.
    if (S.dayPlan?.[target.d] !== undefined) {
      S.dayPlan = { ...S.dayPlan }
      if (S.dayPlanIds) S.dayPlanIds = { ...S.dayPlanIds }
      setDayPick(S, target.d, null)
    }
    // strict: only a workout started after this plan finishes it, whatever an earlier one was named.
    S.queue = { ids: [routine.id], since: now, startsOn: target.d, label: target.by, strict: true, [MARK]: true }
  }
  return { id, target }
}
