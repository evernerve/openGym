import { describe, it, expect } from 'vitest'
import { planNextWorkout } from './next-workout.ts'
import { buildSessionEntries } from './session-start.js'
import { effectiveRoutineIds } from './history.ts'
import { scheduleModeOf } from './rotation.js'
import { markUsed } from './session-targets.js'

const NOW = new Date(2026, 11, 23, 12).getTime()
const TODAY = '2026-12-23'
const routines = [
  { id: 'r1', name: 'Upper', prog: 'double', ex: [
    { id: '0025', sets: 3, reps: 10, repsMin: 6, weight: 55, prog: 'double', inc: 2.5 },
    { id: '0098', sets: 3, reps: 12, weight: 20 },
  ] },
  { id: 'r2', name: 'Lower', ex: [{ id: '0043', sets: 3, reps: 5, weight: 80 }] },
]
const state = over => structuredClone({ unit: 'kg', routines, workouts: [], week: {}, dayPlan: {}, queue: null, active: null, ...over })
const bench = [{ exercise: '0025', sets: [{ reps: 5, weight: 40, warmup: true }, { reps: 8, weight: 62.5, rest_sec: 150 }, { reps: 8, weight: 62.5 }] }]
const opening = (S, d) => buildSessionEntries({ ...S, active: { d } }, S.routines[0])

describe('planNextWorkout', () => {
  it('is the next workout on any day, at the suggested rows, until it is done', () => {
    const S = state()
    const before = structuredClone(S.routines)
    const { id, problems } = planNextWorkout(S, { routine_id: 'r1', exercises: bench, note: 'All sets hit 8' }, NOW)
    expect(problems).toBeUndefined()
    expect(S.routines).toEqual(before)
    for (const d of [TODAY, '2026-12-27', '2027-01-06']) {
      expect(effectiveRoutineIds(S, d, d)).toEqual(['r1'])
      const e = opening(S, d)
      expect(e[0].sets.map(s => [s.w, s.r, s.phase === 'warmup'])).toEqual([[40, 5, true], [62.5, 8, false], [62.5, 8, false]])
      expect(e[0].sessionTarget).toEqual({ id, by: 'Claude' })
      expect(e[1].sessionTarget).toBeUndefined()
    }
    expect(opening(S, '2027-01-07')[0].sessionTarget).toBeUndefined()
    expect(S.sessionTargets[id].note).toBe('All sets hit 8')

    S.sessionTargets = markUsed(S.sessionTargets, opening(S, '2026-12-25'), 'w1')
    S.workouts.push({ id: 'w1', d: '2026-12-25', start: NOW + 2 * 86400000, routineIds: ['r1'], name: 'Upper', entries: [] })
    expect(effectiveRoutineIds(S, '2026-12-26', '2026-12-26')).toEqual([])
    expect(opening(S, '2026-12-26')[0].sessionTarget).toBeUndefined()
  })

  it('a second plan replaces the one still waiting', () => {
    const S = state()
    const a = planNextWorkout(S, { routine_id: 'r1', exercises: bench }, NOW)
    planNextWorkout(S, { routine_id: 'r2', exercises: [{ exercise: '0043', sets: [{ reps: 5, weight: 85 }] }] }, NOW + 60000)
    expect(S.sessionTargets[a.id].off).toBe(true)
    expect(effectiveRoutineIds(S, TODAY, TODAY)).toEqual(['r2'])
  })

  it('takes the place of what today holds, and the weekly plan comes back once it is done', () => {
    const wd = new Date(NOW).getDay()
    for (const dayPlan of [{}, { [TODAY]: 'rest' }]) {
      const S = state({ week: { [wd]: ['r2'] }, dayPlan })
      planNextWorkout(S, { routine_id: 'r1', exercises: bench }, NOW)
      expect(effectiveRoutineIds(S, TODAY, TODAY)).toEqual(['r1'])
      expect(scheduleModeOf(S)).toBe('week')
      S.workouts.push({ id: 'w1', d: TODAY, start: NOW + 1000, routineIds: ['r1'], name: 'Upper', entries: [] })
      expect(effectiveRoutineIds(S, '2026-12-30', '2026-12-30')).toEqual(['r2'])
    }
  })

  it('with a date it is planned on that day only', () => {
    const S = state()
    planNextWorkout(S, { routine_id: 'r1', exercises: bench, date: '2026-12-26' }, NOW)
    expect(S.queue).toBeNull()
    expect(effectiveRoutineIds(S, '2026-12-26', TODAY)).toEqual(['r1'])
    expect(opening(S, '2026-12-26')[0].sessionTarget).toBeTruthy()
    expect(opening(S, '2026-12-27')[0].sessionTarget).toBeUndefined()
  })

  it('never takes the place of a coach week or a rotation', () => {
    const queue = { ids: ['r2'], since: NOW - 1000, startsOn: TODAY, label: 'W1' }
    for (const over of [{ queue }, { scheduleMode: 'rotation' }]) {
      const S = state(over)
      expect(planNextWorkout(S, { routine_id: 'r1', exercises: bench }, NOW).problems[0].field).toBe('date')
      expect(S).toEqual(state(over))
    }
  })

  it('refuses what does not fit, and changes nothing', () => {
    const bad = [
      { routine_id: 'nope', exercises: bench },
      { routine_id: 'r1', exercises: [{ exercise: '0043', sets: [{ reps: 5, weight: 80 }] }] },
      { routine_id: 'r1', exercises: [{ exercise: '0025', sets: [{ weight: 60 }] }] },
      { routine_id: 'r1', exercises: [{ exercise: '0025', sets: [{ reps: 5, weight: 40, warmup: true }] }] },
      { routine_id: 'r1', exercises: bench, date: '2026-12-01' },
    ]
    for (const input of bad) {
      const S = state()
      expect(planNextWorkout(S, input, NOW).problems.length).toBeGreaterThan(0)
      expect(S).toEqual(state())
    }
  })
})
