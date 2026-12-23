import { describe, it, expect } from 'vitest'
import { applyClaudePlan, MAX_CHARS, parseSet, problemsText, readClaudeAnswer, textForClaude } from './claude-share.ts'
import { buildSessionEntries } from './session-start.js'
import { effectiveRoutineIds } from './history.ts'

const TODAY = '2026-12-23'
const NOW = new Date(2026, 11, 23, 12).getTime()
const set = (w, r, x) => ({ w, r, done: true, ...x })
const workout = (d, w, over) => ({ id: 'w' + d, d, name: 'Push', routineIds: ['r1'], start: new Date(d + 'T18:00').getTime(), end: new Date(d + 'T19:02').getTime(), prs: [],
  entries: [{ id: '0025', sets: [set(40, 5, { phase: 'warmup' }), set(w, 8), set(w, 7, { failure: true })] }], ...over })
const state = over => structuredClone({
  unit: 'kg', week: {}, dayPlan: {}, queue: null, active: null, customEx: [], exWeights: {},
  routines: [
    { id: 'r1', name: 'Push', ex: [{ id: '0025', sets: 3, reps: 10, repsMin: 8, weight: 60, prog: 'double', restSec: 120 }, { id: '0098', sets: 3, reps: 12, weight: 20 }] },
    { id: 'r2', name: 'Legs', ex: [{ id: '0043', sets: 3, reps: 5, weight: 80 }] },
  ],
  workouts: [workout('2026-12-15', 57.5), workout('2026-12-22', 60, { note: 'Slept badly', prs: ['0025'], entries: [
    { id: '0025', note: 'grip slipped', planned: { sets: 2, reps: 8, weight: 60 }, sets: [set(40, 5, { phase: 'warmup' }), set(60, 8, { rir: 2 }), set(60, 7, { failure: true }), { w: 60, r: 8, done: false }] }] })],
  bodyweight: [{ d: '2026-12-20', w: 80.4 }], ...over,
})
const answer = (block, before = 'Bench moved well.\n```json\n', after = '\n```\nGood luck!') => before + JSON.stringify(block) + after
const PLAN = { gymplan: 1, template: 'r1', unit: 'kg', note: 'Both sets near 8', exercises: [{ id: '0025', rest: 150, sets: ['40x5w', '62.5x8', '62.5x8'] }] }

describe('textForClaude', () => {
  it('has the last workout set by set, what came before, the templates and how to answer', () => {
    const text = textForClaude(state(), TODAY)
    expect(text).toContain('LAST WORKOUT: Push, 2026-12-22, 62 min')
    expect(text).toContain('[0025]: 40x5w, 60x8 RIR2, 60x7 F | plan 2x8 at 60 | record | note: grip slipped')
    expect(text).toContain('Note: Slept badly')
    expect(text).toContain('[0025]: 2026-12-15: 57.5x8, 57.5x7 F')
    expect(text).toContain('Push [r1], last done 2026-12-22')
    expect(text).toContain('[0025]: 3x8-10 at 60, rest 120s, rule double')
    expect(text).toContain('Legs [r2]')
    expect(text).toContain('2026-12-20: 80.4')
    expect(text).toContain('"gymplan":1')
  })
  it('writes holds, cardio, drops, bodyweight and both sides', () => {
    const entries = [{ id: 'a', sets: [{ sec: 45, w: 0, done: true }, { min: 20, speed: 10, incline: 2, done: true }, set(20, 8, { type: 'dropset', drops: [{ w: 15, r: 6 }] }), set(0, 12), { done: true, sides: { L: { w: 10, r: 8 }, R: { w: 10, r: 7 } } }] }]
    expect(textForClaude(state({ workouts: [workout(TODAY, 60, { entries })] }), TODAY)).toContain('45s, 20min 10km/h 2%, 20x8>15x6, bwx12, L10x8/R10x7')
  })
  it('works with an empty app, and stays short with years of history', () => {
    expect(textForClaude(state({ routines: [], workouts: [], bodyweight: [] }), TODAY)).toContain('None logged yet')
    const ids = ['0025', '0098', '0043', '0294', '0032', '0085', '0047', '0314']
    const routines = Array.from({ length: 8 }, (_, i) => ({ id: 'r' + i, name: 'Day ' + i, ex: ids.map(id => ({ id, sets: 4, reps: 10, weight: 50 })) }))
    const workouts = Array.from({ length: 300 }, (_, i) => workout(new Date(Date.UTC(2026, 11, 23 - i)).toISOString().slice(0, 10), 60, { entries: ids.map(id => ({ id, sets: Array.from({ length: 5 }, () => set(102.5, 10, { rir: 1 })) })) }))
    const text = textForClaude(state({ routines, workouts }), TODAY)
    expect(text.length).toBeLessThanOrEqual(MAX_CHARS)
    expect(text).toContain('EARLIER SESSIONS')
  })
})

describe('reading the answer', () => {
  it('finds the block in a whole answer, with curly quotes too, and nothing in other text', () => {
    expect(readClaudeAnswer(answer(PLAN))).toEqual(PLAN)
    expect(readClaudeAnswer(answer(PLAN, 'A {brace} first. ').replace(/"/g, '”'))).toEqual(PLAN)
    for (const x of ['', null, 'nothing here', '{"a":1}', '{"gymplan":1', textForClaude(state(), TODAY).split('HOW TO ANSWER')[0]]) expect(readClaudeAnswer(x)).toBeNull()
  })
  it('reads sets strictly', () => {
    expect(parseSet('60x8')).toEqual({ weight: 60, reps: 8 })
    expect(parseSet('40 × 5 w')).toEqual({ weight: 40, reps: 5, warmup: true })
    expect(parseSet('bwx10')).toEqual({ weight: 0, reps: 10 })
    expect(parseSet('30s')).toEqual({ weight: 0, seconds: 30 })
    expect(parseSet('10x30s')).toEqual({ weight: 10, seconds: 30 })
    for (const x of ['8', '60x', 'x8', '60x8-10', '-5x8', '60x8 RIR2', 60, null]) expect(parseSet(x)).toBeNull()
  })
})

describe('applyClaudePlan', () => {
  it('makes it the next workout at exactly those sets', () => {
    const S = state()
    const r = applyClaudePlan(S, readClaudeAnswer(answer(PLAN)), NOW)
    expect(r).toMatchObject({ created: false, routine: { id: 'r1' }, target: { note: 'Both sets near 8' } })
    expect(effectiveRoutineIds(S, TODAY, TODAY)).toEqual(['r1'])
    const [bench, press] = buildSessionEntries({ ...S, active: { d: TODAY } }, S.routines[0])
    expect(bench.sets.map(s => [s.w, s.r, s.restSec])).toEqual([[40, 5, 150], [62.5, 8, 150], [62.5, 8, 150]])
    expect(press.sessionTarget).toBeUndefined()
    expect(S.routines).toEqual(state().routines)
  })
  it('converts pounds, and makes a new template for other exercises', () => {
    const S = state()
    const r = applyClaudePlan(S, { gymplan: 1, new: 'Pull', unit: 'lb', exercises: [{ id: '0025', sets: ['45x5w', '100x8', '100x8'] }] }, NOW)
    expect(r.created).toBe(true)
    expect(S.routines).toHaveLength(3)
    const [e] = buildSessionEntries({ ...S, active: { d: TODAY } }, S.routines[2])
    expect(e.sets.map(s => Math.round(s.w))).toEqual([20, 45, 45])
  })
  it('uses the template a new one made before, and refuses the name with other exercises', () => {
    const S = state()
    const plan = { gymplan: 1, new: 'Pull', unit: 'kg', exercises: [{ id: '0025', sets: ['40x8'] }, { id: '0043', sets: ['60x5'] }] }
    const first = applyClaudePlan(S, plan, NOW)
    const again = applyClaudePlan(S, plan, NOW + 1000)
    expect(again.created).toBe(false)
    expect(again.routine.id).toBe(first.routine.id)
    expect(again.target.ex).toEqual(first.target.ex)
    expect(S.routines).toHaveLength(3)
    expect(applyClaudePlan(S, { ...plan, exercises: plan.exercises.slice(0, 1) }, NOW).problems).toHaveLength(1)
  })
  it('refuses anything that does not fit, whole, and says why', () => {
    const bad = [
      { ...PLAN, gymplan: 2 }, { ...PLAN, template: 'zz' }, { ...PLAN, new: 'Both' }, { ...PLAN, unit: undefined }, { ...PLAN, date: '2026-02-31' }, { ...PLAN, date: '2026-12-01' },
      { ...PLAN, delete: true }, { ...PLAN, exercises: [] }, { ...PLAN, exercises: [{ id: '0043', sets: ['80x5'] }] }, { ...PLAN, exercises: [{ id: '0025', sets: ['60x8-10'] }] },
      { ...PLAN, exercises: [{ id: '0025', sets: ['40x5w'] }] }, { ...PLAN, exercises: [{ id: '0025', sets: ['9999x5'] }] }, { ...PLAN, exercises: [{ id: '0025', sets: ['60x8'], rest: 5000 }] },
      { gymplan: 1, new: 'Odd', unit: 'kg', exercises: [{ id: 'no such exercise at all', sets: ['60x8'] }] },
      { gymplan: 1, new: 'Push', unit: 'kg', exercises: [{ id: '0025', sets: ['60x8'] }] },
    ]
    for (const plan of bad) {
      const S = state()
      const r = applyClaudePlan(S, plan, NOW)
      expect(r.problems?.length, JSON.stringify(plan)).toBeGreaterThan(0)
      expect(S).toEqual(state())
      expect(problemsText(r.problems)).toContain('- ')
    }
  })
})
