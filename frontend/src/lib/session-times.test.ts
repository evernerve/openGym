import { describe, expect, it } from 'vitest'
import { putTimes, readTimes, setEndOf, timesOf } from './session-times.ts'

const at = (iso: string, h: number, m = 0, s = 0) => new Date(`${iso}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`).getTime()
const D = '2026-12-25', NOW = at(D, 18, 30, 20)
const live = (more: any = {}) => ({ d: D, start: at(D, 17, 45, 12), entries: [], ...more })
const put = (A: any, v: any) => { const r = readTimes(A, { ...timesOf(A, NOW), ...v }, NOW); if (r.problem) return r.problem; putTimes(A, r, 'Europe/Berlin'); return A }

describe('the times of a workout in progress', () => {
  it('opens on what they are, running on', () => {
    expect(timesOf(live(), NOW)).toEqual({ date: D, start: '17:45', end: '18:30', running: true })
  })
  it('saved untouched, changes nothing', () => {
    const A = put(live(), {})
    expect(A.start).toBe(at(D, 17, 45, 12))
    expect('endSet' in A).toBe(false)
  })
  it('takes an earlier start, and an end it keeps until Finish', () => {
    const A = put(live(), { start: '16:50', end: '18:05', running: false })
    expect([A.start, A.endSet, A.tz]).toEqual([at(D, 16, 50), at(D, 18, 5), 'Europe/Berlin'])
    expect(timesOf(A, NOW)).toMatchObject({ start: '16:50', end: '18:05', running: false })
    expect(setEndOf(put(A, { running: true }))).toBe(0)
  })
  it('moves to another day with its end, past midnight too', () => {
    const A = put(live(), { date: '2026-12-23', start: '23:20', end: '00:30', running: false })
    expect([A.d, A.start, A.endSet]).toEqual(['2026-12-23', at('2026-12-23', 23, 20), at('2026-12-24', 0, 30)])
  })
  it('refuses the future and more than a day', () => {
    expect(put(live(), { start: '19:00' })).toBe('future')
    expect(put(live(), { end: '18:45', running: false })).toBe('future')
    expect(put(live(), { date: '2026-12-22' })).toBe('long')
    expect(put(live(), { date: '' })).toBe('date')
  })
  it('leaves pauses out of the length and shows the real start', () => {
    const paused = live({ start: at(D, 17, 55), pausedMs: 10 * 60000, pausedAt: at(D, 18, 20) })
    expect(timesOf(paused, NOW).start).toBe('17:45')
    const A = put(paused, { start: '17:00', end: '18:15', running: false })
    expect([A.start, A.endSet, 'pausedAt' in A]).toEqual([at(D, 17, 10), at(D, 18, 15), false])
  })
  it('gives a workout logged into the past its length', () => {
    const A = put({ d: '2026-12-20', start: at('2026-12-20', 18), backfill: { durationMin: 60 }, entries: [] }, { start: '17:00', end: '18:30' })
    expect([A.start, A.backfill.durationMin, 'endSet' in A]).toEqual([at('2026-12-20', 17), 90, false])
  })
})
