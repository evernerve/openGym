// Copy for Claude, paste from Claude (docs/CLAUDE_SHARE.md). The phone is the only place the
// training log lives: one tap copies what an analysis needs as text, the user pastes it in their
// chat with Claude, and pastes the answer back here.
//
//   textForClaude(S)            the last workout set by set, earlier sessions of the exercises in
//                               the templates, the templates, body weight, and how to answer
//   readClaudeAnswer(text)      finds the plan block in an answer → plan, or null
//   applyClaudePlan(S, plan)    that plan as the next workout (next-workout.ts), S mutated only
//                               when all of it fits → { routine, target } or { problems }
//
// The text and the problems are for Claude, so they are English on purpose and never go through t().
import { effectiveRoutines, modeOf, nextTrainingDay, isPerSide } from './history.ts'
import { exOr } from './exercises.ts'
import { isFailureSet, isWarmupRow } from './workout-model.ts'
import { createRoutine } from './routine-write.ts'
import { resolveExercise } from './log-workout.ts'
import { planNextWorkout } from './next-workout.ts'
import { isoOf, todayISO } from './format.ts'
import type { NextProblem, NextSet, NextTarget } from './next-workout.ts'
import type { Entry, Routine, RoutineSlot, SetRow, State, Workout } from '../types/model.ts'

export const PLAN_VERSION = 1
/** Long enough for a good look back, short enough to paste into a chat from a phone. */
export const MAX_CHARS = 14000
const LOOK_BACK = [5, 4, 3, 2, 1]
const MAX_TEMPLATES = 10
const MAX_ANSWER = 100000

const num = (v: unknown): string => String(Math.round((Number(v) || 0) * 100) / 100)
const oneLine = (v: unknown, max = 300): string => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max)
const nameOf = (id: string): string => oneLine(exOr(id)?.n || id, 80)
const load = (w: unknown): string => (Number(w) ? num(w) : 'bw')

/** One logged set: "60x8", warm-ups "40x5w", then failure, effort and the set's own note. */
function setText(s: SetRow): string {
  const extra = [
    ...(isFailureSet(s) ? ['F'] : []),
    ...(s.rir != null ? [`RIR${num(s.rir)}`] : []),
    ...(s.rpe != null ? [`RPE${num(s.rpe)}`] : []),
    ...(oneLine(s.note) ? [`"${oneLine(s.note, 120)}"`] : []),
  ]
  const one = (x: SetRow): string => {
    if (x.min != null) return `${num(x.min)}min${x.km != null ? ` ${num(x.km)}km` : x.speed ? ` ${num(x.speed)}km/h` : ''}${x.incline ? ` ${num(x.incline)}%` : ''}`
    const w = load(x.w)
    if (x.sec != null) return w === 'bw' ? `${num(x.sec)}s` : `${w}x${num(x.sec)}s`
    if (x.m != null) return `${w}x${num(x.m)}m`
    return `${w}x${num(x.r)}`
  }
  const sides = s.sides && (s.sides.L || s.sides.R)
    ? (['L', 'R'] as const).flatMap(k => (s.sides?.[k] ? [k + one(s.sides[k] as SetRow)] : [])).join('/')
    : (s.side ? String(s.side) : '') + one(s)
  const drops = Array.isArray(s.drops) ? s.drops.map(d => '>' + one(d as SetRow)).join('') : ''
  const kind = s.type && !['straight', 'dropset', 'warmup'].includes(String(s.type)) ? ` ${s.type}` : ''
  return [sides + drops + (isWarmupRow(s) ? 'w' : '') + kind, ...extra].join(' ')
}
const doneSets = (e: Entry): SetRow[] => (e.sets || []).filter(s => s && s.done)
const setsText = (e: Entry, warmups: boolean): string => doneSets(e).filter(s => warmups || !isWarmupRow(s)).map(setText).join(', ')

/** What the template asks for: "3x8-10 at 60, rest 120s". */
function slotText(c: RoutineSlot | Record<string, unknown>, id: string): string {
  const cfg = { ...c, id } as RoutineSlot & Record<string, unknown>
  const mode = modeOf(cfg)
  const reps = cfg.repsMin && cfg.repsMin !== cfg.reps ? `${num(cfg.repsMin)}-${num(cfg.reps)}` : num(cfg.reps)
  return [
    `${num(cfg.sets || 1)}x${mode === 'cardio' ? num(cfg.min) + 'min' : mode === 'time' ? num(cfg.sec) + 's' : reps}`
      + (mode !== 'cardio' && Number(cfg.weight) ? ` at ${num(cfg.weight)}` : ''),
    ...(isPerSide(cfg) ? ['per side (reps count both sides)'] : []),
    ...(cfg.restSec ? [`rest ${num(cfg.restSec)}s`] : []),
    ...(cfg.prog ? [`rule ${cfg.prog}`] : []),
    ...(oneLine(cfg.note) ? [`note: ${oneLine(cfg.note)}`] : []),
  ].join(', ')
}

const byDate = (a: Workout, b: Workout): number => String(b.d).localeCompare(String(a.d)) || (b.start || 0) - (a.start || 0)
const routineIds = (w: Workout): string[] => (Array.isArray(w.routineIds) ? w.routineIds : w.routineId ? [w.routineId] : [])

const howToAnswer = (unit: string): string => `HOW TO ANSWER
Look at the last workout against the earlier sessions and the template. Say briefly what went well, what stalled and what you change, with the numbers behind it. Then suggest the next workout and end with ONE code block in exactly this form. I copy your answer and paste it into the app.
{"gymplan":${PLAN_VERSION},"template":"<template id>","unit":"${unit}","note":"<why, one or two sentences>","exercises":[{"id":"<exercise id>","rest":120,"sets":["40x5w","60x8","60x8"]}]}
- A set is weightxreps ("60x8"), "bwx10" for bodyweight, "30s" or "10x30s" for a hold. A trailing w is a warm-up. Warm-ups go first, and only the ones you list are done.
- "rest" is seconds and optional. Exercises you leave out open as the template has them.
- Only exercises of that template. Leave out cardio and "per side" exercises: the block cannot set them.
- For other exercises, use "new":"<name>" instead of "template". That makes a new template, and there "id" can also be an exercise's plain name.
- Add "date":"YYYY-MM-DD" only if I ask for a certain day. Otherwise it waits until I train.`

/** The whole text. Shortened by looking back fewer sessions when it would be long to paste. */
export function textForClaude(S: State, today: string = todayISO()): string {
  const unit = S.unit === 'lb' ? 'lb' : 'kg'
  const log = [...(S.workouts || [])].filter(w => w && String(w.d) <= today).sort(byDate)
  const last = log[0]
  const routines = S.routines || []
  const lastUse = (r: Routine): string => log.find(w => routineIds(w).includes(r.id))?.d || ''
  const next = effectiveRoutines(S, today)[0] || nextTrainingDay(S, today)?.routine
  const shown = [...routines].sort((a, b) => Number(b.id === next?.id) - Number(a.id === next?.id) || lastUse(b).localeCompare(lastUse(a))).slice(0, MAX_TEMPLATES)

  const head = [
    `GYM LOG for Claude, ${today}. All weights in ${unit}.`,
    'Sets are weight x reps. bw = bodyweight, w = warm-up, F = to failure, RIR/RPE = effort, > = drop set. [..] is the exercise id.',
  ].join('\n')
  const lastText = !last ? 'LAST WORKOUT\nNone logged yet.' : [
    `LAST WORKOUT: ${oneLine(last.name, 80) || 'Workout'}, ${last.d}${last.start && last.end && last.end > last.start ? `, ${Math.round((last.end - last.start) / 60000)} min` : ''}${last.bw ? `, body weight ${num(last.bw)}` : ''}`,
    ...(oneLine(last.note) ? [`Note: ${oneLine(last.note, 500)}`] : []),
    ...(last.entries || []).map(e => {
      const planned = e.planned || e.target
      return `- ${nameOf(e.id)} [${e.id}]: ${setsText(e, true) || 'skipped'}`
        + (planned && (planned.sets || planned.reps) ? ` | plan ${slotText({ ...planned, note: undefined, prog: undefined }, e.id)}` : '')
        + ((last.prs || []).includes(e.id) ? ' | record' : '')
        + (oneLine(e.note) ? ` | note: ${oneLine(e.note)}` : '')
    }),
  ].join('\n')
  const templates = shown.length ? ['TEMPLATES', ...shown.map(r => [
    `${oneLine(r.name, 80)} [${r.id}]${r.id === next?.id ? ' (planned next)' : ''}${lastUse(r) ? `, last done ${lastUse(r)}` : ''}`,
    ...(r.ex || []).map(c => `- ${nameOf(c.id)} [${c.id}]: ${slotText(c, c.id)}`),
  ].join('\n'))].join('\n') : 'TEMPLATES\nNone yet. Answer with "new".'
  const weighIns = (S.bodyweight || []).filter(b => b && b.w && String(b.d) <= today).slice(-6)
  const weight = weighIns.length ? `BODY WEIGHT\n${weighIns.map(b => `${b.d}: ${num(b.w)}`).join(', ')}` : ''
  const recent = log.length > 1 ? `RECENT WORKOUTS\n${log.slice(0, 10).map(w => `${w.d} ${oneLine(w.name, 60) || 'Workout'}`).join(', ')}` : ''

  const ids = [...new Set([...(last?.entries || []).map(e => e.id), ...shown.flatMap(r => (r.ex || []).map(c => c.id))])]
  const history = (n: number): string => {
    const lines = ids.flatMap(id => {
      const past = log.slice(1).flatMap(w => (w.entries || []).filter(e => e.id === id && setsText(e, false)).map(e => `${w.d}: ${setsText(e, false)}${oneLine(e.note) ? ` (${oneLine(e.note, 120)})` : ''}`)).slice(0, n)
      return past.length ? [`- ${nameOf(id)} [${id}]: ${past.join(' ; ')}`] : []
    })
    return lines.length ? ['EARLIER SESSIONS (newest first, work sets)', ...lines].join('\n') : ''
  }
  const build = (n: number): string => [head, lastText, history(n), templates, recent, weight, howToAnswer(unit)].filter(Boolean).join('\n\n')
  let text = ''
  for (const n of LOOK_BACK) { text = build(n); if (text.length <= MAX_CHARS) break }
  return text
}

export interface ClaudePlan { template?: string; new?: string; unit?: string; note?: string; date?: string; exercises: { id: string; rest?: number; sets: string[] }[] }

const isMap = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

/** The `{…}` starting at `from`, by balanced braces outside strings, or null. */
function blockAt(text: string, from: number): string | null {
  let depth = 0, quoted = false
  for (let i = from; i < text.length; i++) {
    const c = text[i]
    if (quoted) { if (c === '\\') i++; else if (c === '"') quoted = false }
    else if (c === '"') quoted = true
    else if (c === '{') depth++
    else if (c === '}' && --depth === 0) return text.slice(from, i + 1)
  }
  return null
}

/**
 * The plan in a pasted answer, whatever stands around it; the last one when there are several.
 * null when there is none. A phone keyboard's curly quotes are taken as straight ones.
 */
export function readClaudeAnswer(input: unknown): ClaudePlan | null {
  const raw = String(input ?? '').slice(0, MAX_ANSWER)
  for (const text of [raw, raw.replace(/[“”„]/g, '"').replace(/\u00a0/g, ' ')]) {
    let found: ClaudePlan | null = null
    for (let at = text.indexOf('{'); at >= 0; at = text.indexOf('{', at + 1)) {
      const block = blockAt(text, at)
      if (!block) continue
      try {
        const v: unknown = JSON.parse(block)
        if (isMap(v) && 'gymplan' in v) { found = v as unknown as ClaudePlan; at += block.length - 1 }
      } catch { /* not this one */ }
    }
    if (found) return found
  }
  return null
}

const SET_RE = /^(?:(bw|\d{1,4}(?:\.\d{1,3})?)\s*(?:kg|lb)?\s*[x×*]\s*)?(\d{1,4})\s*(s)?\s*(w)?$/i

/** "60x8", "bwx10", "30s", "10x30s", each with an optional trailing w → a set, or null. */
export function parseSet(v: unknown): NextSet | null {
  const m = typeof v === 'string' ? SET_RE.exec(v.trim()) : null
  if (!m || (m[1] == null && !m[3])) return null
  const n = Number(m[2])
  return {
    ...(m[3] ? { seconds: n } : { reps: n }),
    weight: m[1] == null || m[1].toLowerCase() === 'bw' ? 0 : Number(m[1]),
    ...(m[4] ? { warmup: true } : {}),
  }
}

const KEYS = ['gymplan', 'template', 'new', 'unit', 'note', 'date', 'exercises']
const realDate = (d: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(d) && isoOf(new Date(d + 'T12:00:00')) === d

export type ApplyResult = { routine: Routine; target: NextTarget; created: boolean; problems?: undefined } | { problems: NextProblem[] }

/** Puts a plan in `S`. Everything is checked first: with problems, `S` is exactly as it was. */
export function applyClaudePlan(S: State, plan: ClaudePlan, now: number = Date.now()): ApplyResult {
  const problems: NextProblem[] = []
  const bad = (field: string, problem: string): void => { problems.push({ field, problem }) }
  const p = plan as unknown as Record<string, unknown>
  if (p.gymplan !== PLAN_VERSION) bad('gymplan', `must be ${PLAN_VERSION}`)
  for (const k of Object.keys(p)) if (!KEYS.includes(k)) bad(oneLine(k, 40), 'is not a field of this block')
  const fresh = typeof p.new === 'string' && !!p.new.trim()
  if (fresh === (typeof p.template === 'string' && !!p.template)) bad('template', 'give either "template" (an id) or "new" (a name)')
  if (p.unit !== 'kg' && p.unit !== 'lb') bad('unit', 'must be "kg" or "lb"')
  if (p.note != null && typeof p.note !== 'string') bad('note', 'must be text')
  if (p.date != null && !(typeof p.date === 'string' && realDate(p.date))) bad('date', 'must be a real date, YYYY-MM-DD')
  const list = Array.isArray(p.exercises) ? p.exercises : []
  if (!list.length || list.length > 40) bad('exercises', 'needs 1 to 40 exercises')
  const seen = new Map<string, number>()
  const exercises = list.slice(0, 40).map((e: unknown, i) => {
    const at = `exercises[${i}]`
    if (!isMap(e) || typeof e.id !== 'string' || !e.id.trim()) { bad(at, 'needs an "id"'); return null }
    for (const k of Object.keys(e)) if (!['id', 'rest', 'sets'].includes(k)) bad(`${at}.${oneLine(k, 40)}`, 'is not a field of this block')
    if (e.rest != null && !(Number.isInteger(e.rest) && Number(e.rest) >= 0 && Number(e.rest) <= 900)) bad(`${at}.rest`, 'must be 0 to 900 seconds')
    const sets = Array.isArray(e.sets) ? e.sets : []
    if (!sets.length || sets.length > 20) bad(`${at}.sets`, 'needs 1 to 20 sets')
    const rows = sets.slice(0, 20).flatMap((s: unknown, k) => {
      const row = parseSet(s)
      if (!row) { bad(`${at}.sets[${k}]`, `${JSON.stringify(s)?.slice(0, 40)} is not a set like "60x8", "bwx10" or "30s"`); return [] }
      return [{ ...row, ...(e.rest != null ? { rest_sec: Number(e.rest) } : {}) }]
    })
    if (rows.length && rows.every(r => r.warmup)) bad(`${at}.sets`, 'has only warm-ups')
    seen.set(e.id, (seen.get(e.id) || 0) + 1)
    return { id: e.id.trim(), sets: rows, nth: seen.get(e.id)! }
  }).filter(x => x != null)
  if (problems.length) return { problems }

  // Worked on a copy, so a template made for a plan that then does not fit is not left behind.
  const draft = structuredClone(S)
  let routineId = String(p.template || '')
  // The same file opened again: its template is there already, with these very exercises. That one
  // is used. One of that name with other exercises is somebody else's, and refused below.
  const again = fresh ? sameTemplate(draft, String(p.new), exercises.map(e => e.id)) : null
  if (again) {
    routineId = again.routine.id
    exercises.forEach((e, i) => { e.id = again.ids[i]!; e.nth = again.ids.slice(0, i + 1).filter(x => x === e.id).length })
  }
  const making = fresh && !again
  if (making) {
    const made = createRoutine(draft as Parameters<typeof createRoutine>[0], {
      name: String(p.new), unit: p.unit as 'kg' | 'lb',
      exercises: exercises.map(e => {
        const work = e.sets.filter(s => !s.warmup)
        const first = work[0]!
        return {
          exercise: e.id, sets: work.length,
          ...(first.seconds != null ? { seconds: first.seconds } : { reps: first.reps }),
          ...(first.weight ? { weight: Math.max(...work.map(s => s.weight || 0)) } : {}),
          ...(first.rest_sec ? { rest_sec: first.rest_sec } : {}),
        }
      }),
    })
    if (made.problems) return { problems: made.problems }
    routineId = made.routine.id
  }
  const routine = (draft.routines || []).find(r => r.id === routineId)
  if (!routine) return { problems: [{ field: 'template', problem: `there is no template with the id "${oneLine(routineId, 60)}"` }] }
  const planned = planNextWorkout(draft, {
    routine_id: routineId, unit: p.unit as 'kg' | 'lb',
    ...(p.note ? { note: String(p.note) } : {}), ...(p.date ? { date: String(p.date) } : {}),
    exercises: exercises.map((e, i) => {
      // An exercise the template holds twice: the first in the block is the first in the template.
      const places = (routine.ex || []).flatMap((c, k) => (c.id === e.id ? [k] : []))
      const position = making ? i + 1 : places.length > 1 ? (places[e.nth - 1] ?? -1) + 1 : undefined
      return { exercise: making ? routine.ex![i]!.id : e.id, sets: e.sets, ...(position ? { position } : {}) }
    }),
  }, now)
  if (planned.problems) return { problems: planned.problems }
  Object.assign(S, draft)
  return { routine, target: planned.target, created: making }
}

/** The template of this name when it holds exactly these exercises (ids or names), in any order. */
function sameTemplate(S: State, name: string, wanted: string[]): { routine: Routine; ids: string[] } | null {
  const key = name.trim().toLowerCase()
  const routine = (S.routines || []).find(r => r && String(r.name || '').trim().toLowerCase() === key)
  if (!routine) return null
  const ids = wanted.map(w => String(resolveExercise(S as Parameters<typeof resolveExercise>[0], w).id || ''))
  const sorted = (list: string[]): string => JSON.stringify([...list].sort())
  return sorted(ids) === sorted((routine.ex || []).map(c => c.id)) ? { routine, ids } : null
}

/** Whether the workout in progress is this plan's own: the same template with the same rows. */
export function isRunning(S: State, plan: ClaudePlan): boolean {
  const targets = (S as Record<string, unknown>).sessionTargets as Record<string, NextTarget> | undefined
  const entries = ((S.active as { entries?: { sessionTarget?: { id?: string } }[] } | null)?.entries) || []
  const id = entries.find(e => e?.sessionTarget?.id)?.sessionTarget?.id
  const now = id ? targets?.[id] : undefined
  if (!now) return false
  const tried = applyClaudePlan(structuredClone(S), plan)
  const key = (x: NextTarget): string => JSON.stringify([x.rid, x.unit, x.ex])
  return !tried.problems && key(tried.target) === key(now)
}

/** The problems as a line each, to copy back to Claude. */
export const problemsText = (problems: NextProblem[]): string =>
  ['The app could not take this workout:', ...problems.map(p => `- ${p.field}: ${p.problem}`), 'Please send the whole block again, corrected.'].join('\n')
