// The day, start and end of the workout in progress, set by hand from its own screen: begun before the
// app was opened, finished an hour ago, or done yesterday and only logged now.
//
// The start is the workout's own (`start`, `d`). An end is kept as `endSet` until Finish, which saves
// the workout as over then (sheets.jsx doFinishWorkout); without one it runs on, as always. A pause has
// moved `start` on by its length (lib/workout-pause.js), so the start shown is without that. A workout
// being logged into the past keeps its length instead of an end (lib/backfill.js).
import { backfillEnd, backfillStart } from './backfill.js'
import { isoOf } from './format.ts'
import { MAX_DURATION_MIN } from './workout-date.ts'

export interface SessionTimes { date: string; start: string; end: string; running: boolean }
export type TimesProblem = 'date' | 'future' | 'long'
type Active = any

const DAY = 24 * 60 * 60 * 1000
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
const clock = (ms: number): string => { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') }

/** The end somebody set for this workout, or 0. */
export const setEndOf = (A: Active): number => (num(A?.endSet) > num(A?.start) ? num(A.endSet) : 0)

/** What the sheet opens on. The end is the one set, or now. */
export function timesOf(A: Active, now: number = Date.now()): SessionTimes {
  const from = num(A.start) - num(A.pausedMs)
  return { date: isoOf(new Date(from)), start: clock(from), end: clock(A.backfill ? backfillEnd(A) : setEndOf(A) || now), running: !A.backfill && !setEndOf(A) }
}

/** The times typed, as the workout would keep them, or what is wrong with them. An end before the start is the next day's. */
export function readTimes(A: Active, v: SessionTimes, now: number = Date.now()): { start: number; end: number; problem?: undefined } | { problem: TimesProblem } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date)) return { problem: 'date' }
  // Untouched, the start keeps its seconds.
  const was = timesOf(A, now)
  const start = v.date === was.date && v.start === was.start ? num(A.start) - num(A.pausedMs) : backfillStart(v.date, v.start)
  if (start > now) return { problem: 'future' }
  let end = 0
  if (!v.running) {
    end = backfillStart(v.date, v.end)
    if (end <= start) {
      const next = new Date(end)
      next.setDate(next.getDate() + 1)
      end = next.getTime()
    }
    // The minute that is running now counts as now.
    if (end > now && end - now < 60000) end = now
    if (end > now) return { problem: 'future' }
  }
  if ((end || now) - start > Math.min(DAY, MAX_DURATION_MIN * 60000)) return { problem: 'long' }
  return { start, end }
}

/** Puts them on the workout (a draft). */
export function putTimes(A: Active, { start, end }: { start: number; end: number }, tz: string | null = null): void {
  A.d = isoOf(new Date(start))
  if (tz) A.tz = tz
  if (A.backfill) {
    A.start = start
    A.backfill.durationMin = Math.max(1, Math.round((end - start) / 60000))
    return
  }
  // The pauses stay left out of its length, but never eat all of a shorter one.
  const paused = end ? Math.min(num(A.pausedMs), Math.max(0, end - start - 60000)) : num(A.pausedMs)
  A.start = start + paused
  if (paused) A.pausedMs = paused; else delete A.pausedMs
  if (end) { A.endSet = end; delete A.pausedAt } else delete A.endSet
}
