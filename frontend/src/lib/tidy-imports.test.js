import { afterEach, describe, expect, it } from 'vitest'
import { registerCustom, builtinById, mediaSourceOf, EXIDX } from './exercises.ts'
import { registerExerciseAliases, shownNameOf } from './exercise-aliases.js'
import { mergeImport } from './import-csv.js'
import { applyTidy, mergedNames, suggestTidy, tidyCandidates, tidyConcern, tidyName, undoTidy } from './tidy-imports.ts'

const own = (id, n, extra) => ({ id, n, custom: true, eq: 'custom', tg: '', desc: '', bp: null, ...extra })
const set = (w, r) => ({ w, r, done: true })
const wo = (id, d, ...entries) => ({ id, d, start: 1, name: 'W', prs: [], entries: entries.map(([ex, ...sets]) => ({ id: ex, target: { mode: 'reps' }, sets })) })
const state = (customEx, workouts = [], more = {}) => ({ customEx, workouts, routines: [], exWeights: {}, favEx: [], exAliases: {}, ...more })
const draft = S => { const s = structuredClone(S); registerCustom(s.customEx); return s }
afterEach(() => { registerCustom([]); registerExerciseAliases({}, {}) })

// The 42 names of the import this was made for, as it left them.
const NAMES = ['chest fly', 'face pull (cable)', 'crunch (machine)', 'inward chest press', 'tricep press', 'lat pulldown - underhand (cable)', 'lat pulldown (weird weights)', 'chest press (weight machine)', 'bench press (plate loaded)', 'tricep kickback', 'hack squat', 'seated overhead press (dumbbell)', 'crunch (flying)', 'rudern', 'rudern (horizontal grip)', 'triceps pushdown (cable - straight bar)', 'butterfly (lower grip)', 'triceps extension (cable)', 'tricep pushdown (cable - reverse grip)', 'high row (plate-loaded)', 'skullcrusher (barbell)', 'bayesian cable curl', 'lean-away lateral raise (cable)', 'single-arm triceps extension down', 'abdominal push', 'staircase master', 'cycling (indoor)', 'lat pulldown (behind neck)', 'running (treadmill)', 'chalf extension (machine)', 'single-arm tricep pushdown (cable)', 'external rotation (elbow at side, cable)', 'incline bench press - neutral-grip (dumbbell)', 'single-arm cable crossover (cable)', 'wrist curl', 'meadow rows', 'behind back lateral raise (cable)', 'spider curl', 'cross-body triceps extension (cable)', 'fixed arm hang', 'underhand flexed-arm hang', 'negative underhand pull-ups']

describe('tidyName', () => {
  it('capitalises an imported name and leaves a typed one', () => {
    expect(tidyName('external rotation (elbow at side, cable)')).toBe('External Rotation (Elbow at Side, Cable)')
    expect(tidyName('single-arm  cable crossover')).toBe('Single-Arm Cable Crossover')
    expect(tidyName('EZ bar curl')).toBe('EZ bar curl')
  })
})

describe('suggestTidy', () => {
  it('places all 42 names of a real import, each on an exercise that has pictures', () => {
    const S = draft(state(NAMES.map((n, i) => own('im' + i, n))))
    const rows = suggestTidy(S)
    const count = a => rows.filter(r => r.action === a).length
    expect([count('merge'), count('borrow'), count('delete'), count('keep')]).toEqual([33, 8, 1, 0])
    for (const r of rows) if (r.target) expect(builtinById(r.target)?.img, r.name).toBeTruthy()
    // Guesses, and the two that would share one target.
    expect(rows.filter(r => r.check).map(r => r.name).sort()).toEqual(['Abdominal Push', 'Single-Arm Tricep Pushdown (Cable)', 'Single-Arm Triceps Extension Down', 'Tricep Kickback', 'Triceps Extension (Cable)', 'Wrist Curl'])
  })
  it('lists only what an import left without a picture', () => {
    expect(tidyCandidates(state([own('a', 'x'), own('b', 'y', { eq: 'cable' }), own('c', 'z', { mediaFrom: '0025' }), own('d', 'w', { media: { h: 1 } })])).map(c => c.id)).toEqual(['a'])
  })
  it('asks about a merge onto an exercise with history and a delete with sets', () => {
    const S = draft(state([own('a', 'hack squat'), own('b', 'crunch (flying)')], [wo('w1', '2026-01-01', ['0743', set(100, 5)]), wo('w2', '2026-01-02', ['b', set(0, 12), set(0, 10)])]))
    const rows = suggestTidy(S)
    expect(rows.every(r => r.check)).toBe(true)
    expect(tidyConcern(S, rows[0], rows)).toEqual({ kind: 'history', workouts: 1 })
    expect(tidyConcern(S, rows[1], rows)).toEqual({ kind: 'logged', sets: 2 })
  })
  it('leaves an unknown name as it is', () => {
    expect(suggestTidy(draft(state([own('a', 'zorbing with friends')])))[0]).toMatchObject({ action: 'keep', target: null, name: 'Zorbing with Friends' })
  })
})

describe('applyTidy', () => {
  const full = () => state(
    [own('m', 'hack squat'), own('b', 'butterfly (lower grip)', { bp: 'lower arms' }), own('d', 'crunch (flying)', { bp: 'waist' }), own('k', 'odd thing')],
    [wo('w1', '2026-01-01', ['m', set(70, 8)], ['b', set(50, 10)]), wo('w2', '2026-01-02', ['d', set(5, 12)]), wo('w3', '2026-01-03', ['0025', set(60, 5)])],
    { exWeights: { m: { w: 70, d: '2026-01-01' }, b: { w: 50, d: '2026-01-01' }, d: { w: 5, d: '2026-01-02' } }, routines: [{ id: 'r', name: 'R', ex: [{ id: 'm', sets: 3 }, { id: 'd', sets: 3 }] }] })

  it('merges, borrows, deletes and keeps in one go', () => {
    const S = draft(full())
    const res = applyTidy(S, suggestTidy(S), { now: 1000 })
    expect(res).toMatchObject({ merged: 1, borrowed: 1, deleted: 1, kept: 1 })
    registerCustom(S.customEx); registerExerciseAliases(S.exAliases, S.exShownName)
    // the repeat: history, weight and plan on the built-in one, under your name
    expect(S.workouts[0].entries[0]).toMatchObject({ id: '0743', sets: [set(70, 8)] })
    expect(S.exWeights['0743'].w).toBe(70)
    expect(S.routines[0].ex.map(e => e.id)).toEqual(['0743'])
    expect(shownNameOf(EXIDX['0743'])).toBe('Hack Squat')
    // the variation: its own weights, the picture and muscles of the other
    const b = S.customEx.find(c => c.id === 'b')
    expect(b).toMatchObject({ n: 'Butterfly (Lower Grip)', bp: 'chest', eq: 'leverage machine', tg: 'pectorals', mediaFrom: '0596' })
    expect(mediaSourceOf(EXIDX.b)?.id).toBe('0596')
    expect(S.workouts[0].entries[1].id).toBe('b')
    expect(S.exWeights.b.w).toBe(50)
    // the deleted one: its sets stay, named
    expect(S.workouts[1].entries[0]).toMatchObject({ id: 'd', n: 'crunch (flying)', sets: [set(5, 12)] })
    expect(S.customEx.map(c => c.id)).toEqual(['b', 'k'])
  })
  it('Undo puts every field and workout back', () => {
    const before = full()
    const S = draft(before)
    const { undo } = applyTidy(S, suggestTidy(S), { now: 1000 })
    undoTidy(S, undo, { now: 2000 })
    const bare = w => { const { _ts, ...rest } = w; return rest }
    expect(S.workouts.map(bare)).toEqual(before.workouts.map(bare))
    for (const f of ['customEx', 'routines', 'exWeights', 'favEx', 'exAliases', 'exShownName']) expect(S[f], f).toEqual(before[f])
    expect(S.exMerged).toEqual({ m: { into: null, _ts: 2000 } })
  })
  it('names each merge as its own row says', () => {
    const S = draft(state([own('a', 'hack squat'), own('b', 'spider curl')]))
    applyTidy(S, suggestTidy(S).map(r => ({ ...r, keepName: r.id === 'a' })))
    expect(S.exShownName).toEqual({ '0743': 'Hack Squat' })
    // your name still finds the other one, and it can be chosen later
    expect(mergedNames(S).map(m => [m.ex.id, m.names])).toEqual([['0743', ['Hack Squat']], ['1628', ['Spider Curl']]])
  })
  it('proposes the built-in name where that has history of its own, and follows another choice', () => {
    const S = draft({ ...full(), workouts: [wo('w1', '2026-01-01', ['0743', set(100, 5)], ['m', set(70, 8)])] })
    const rows = suggestTidy(S)
    expect(rows.find(r => r.id === 'm').keepName).toBe(false)
    applyTidy(S, rows.map(r => ({ ...r, keepName: true })))
    expect(S.exShownName['0743']).toBe('Hack Squat')
  })
  it('changes nothing when a row has nowhere to go or its exercise is being trained', () => {
    const S = draft(full()), copy = structuredClone(S)
    const rows = suggestTidy(S)
    expect(() => applyTidy(S, rows.map(r => ({ ...r, action: 'merge', target: null })))).toThrow('Pick a different exercise.')
    expect(S).toEqual(copy)
    S.active = { entries: [{ id: 'm', sets: [] }] }
    expect(() => applyTidy(S, rows)).toThrow('Finish your current workout first')
    expect(S.workouts).toEqual(copy.workouts)
  })
})

describe('own exercises used in templates', () => {
  const slot = (id, more) => ({ id, sets: 3, reps: 8, mode: 'reps', rest: 90, ...more })
  const before = () => state(
    [own('m', 'hack squat'), own('b', 'butterfly (lower grip)'), own('d', 'crunch (flying)'), own('k', 'odd thing')],
    [],
    { routines: [
      { id: 'r1', name: 'Legs', ex: [slot('m', { w: 70, sg: 's1', warmupRows: [{ pct: 50, r: 5 }] }), slot('d', { sg: 's1' }), slot('b', { subs: ['m', 'd'] })] },
      { id: 'r2', name: 'Untouched', ex: [slot('0025', { sg: 's2' }), slot('0047', { sg: 's2' })] },
    ] })

  it('keeps every slot with its plan, and only the deleted one leaves', () => {
    const S = draft(before()), was = before()
    applyTidy(S, suggestTidy(S))
    const [legs, other] = S.routines
    const { sg, ...squat } = was.routines[0].ex[0]
    // the repeat goes to the built-in one with sets, rest, weight and warm-ups; its pair is gone, so the superset is too
    expect(legs.ex.map(e => e.id)).toEqual(['0743', 'b'])
    expect(legs.ex[0]).toMatchObject({ ...squat, id: '0743' })
    expect(legs.ex[0].sg).toBeFalsy()
    // a backup exercise follows the merge, and one that was deleted is no longer offered
    expect(legs.ex[1].subs).toEqual(['0743'])
    expect(other).toEqual(was.routines[1])
  })
  it('Undo puts the templates back', () => {
    const S = draft(before())
    const { undo } = applyTidy(S, suggestTidy(S))
    undoTidy(S, undo)
    expect(S.routines).toEqual(before().routines)
  })
})

it('importing the same app again sends a merged exercise to where it went', () => {
  const S = draft(state([own('m', 'hack squat')], [wo('w1', '2026-01-01', ['m', set(70, 8)])]))
  applyTidy(S, suggestTidy(S))
  registerCustom(S.customEx)
  mergeImport(S, { kind: 'workouts', customEx: [own('m', 'hack squat')], workouts: [wo('n', '2026-02-01', ['m', set(75, 8)])] })
  expect(S.workouts.map(w => w.entries[0].id)).toEqual(['0743', '0743'])
  expect(S.customEx).toEqual([])
})
