import { describe, expect, it } from 'vitest'
import { cascadeReps } from './history.ts'
import type { SetRow } from '../types/model.ts'

const row = (w: number, r: number, more: Partial<SetRow> = {}): SetRow => ({ w, r, done: false, ...more })
const reps = (rows: SetRow[]) => rows.map(x => x.r)

describe('cascadeReps', () => {
  it('brings the open sets at the same weight along, whatever reps they held', () => {
    expect(reps(cascadeReps([row(60, 10), row(60, 8), row(60, 7)], 0, 10))).toEqual([10, 10, 10])
  })
  it('leaves earlier, ticked, hand-typed, max and burst sets alone', () => {
    const rows = [row(60, 8), row(60, 10), row(60, 8, { done: true }), row(60, 6, { repsOrigin: 'manual' }),
      row(60, 8, { max: true }), row(60, 8, { type: 'restpause', clusters: [{ r: 3 }] }), row(60, 8)]
    expect(reps(cascadeReps(rows, 1, 10))).toEqual([8, 10, 8, 6, 8, 8, 10])
  })
  it('leaves a ramp to its own reps', () => {
    expect(reps(cascadeReps([row(70, 12), row(85, 8), row(100, 6)], 0, 12))).toEqual([12, 8, 6])
  })
  it('keeps warm-ups and work sets apart', () => {
    const rows = [row(30, 12, { phase: 'warmup' }), row(30, 8), row(30, 8)]
    expect(reps(cascadeReps(rows, 0, 12))).toEqual([12, 8, 8])
    expect(reps(cascadeReps([row(60, 10), row(60, 8, { phase: 'warmup' })], 0, 10))).toEqual([10, 8])
  })
  it('changes nothing below a cleared field', () => {
    expect(reps(cascadeReps([row(60, 8), row(60, 8)], 0, null))).toEqual([8, 8])
  })
  it('follows one side at a time', () => {
    const sided = (l: number, r: number): SetRow => ({ w: 20, r: l + r, done: false, sides: { L: row(20, l), R: row(20, r) } })
    const out = cascadeReps([sided(12, 10), sided(10, 10)], 0, 12, 'L')[1]!
    expect([out.sides!.L!.r, out.sides!.R!.r, out.r]).toEqual([12, 10, 22])
  })
})
