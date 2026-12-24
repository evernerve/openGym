// The recorded workout sounds (Settings → Timer alerts), one file each in public/sounds/<id>.wav:
// 16-bit mono WAV at 22,050 Hz, the one format the page and the locked phone's own player
// (RestTone.java) both read. Where each came from and its licence: public/sounds/SOURCES.md.
// This is data only. lib/sound.js plays them, lib/rest-sounds.js knows which may end a rest.
//
// Four moments have a sound: the last three seconds of a rest (`count`), its end (`rest`, stored
// in S.restSound beside the older drawn sounds), a ticked set (`done`) and a finished workout
// (`finish`). The names are shown as they are, in English in every language.

export type Moment = 'count' | 'rest' | 'done' | 'finish'
export interface Recording {
  id: string
  moment: Moment
  name: string
  /** How long it plays, in seconds. */
  sec: number
  /** Who has to be named beside it (a CC BY licence); the others are CC0. */
  credit?: string
}

export const RECORDINGS: readonly Recording[] = [
  { id: 'count-metronome', moment: 'count', name: 'Woodblock metronome', sec: 0.2 },
  { id: 'count-clave', moment: 'count', name: 'Clave', sec: 0.13 },
  { id: 'count-rimshot', moment: 'count', name: 'Rim click', sec: 0.2 },
  { id: 'count-beep', moment: 'count', name: '8-bit beep', sec: 0.22 },
  { id: 'count-cowbell', moment: 'count', name: 'Cowbell', sec: 0.25 },
  { id: 'count-woodblock', moment: 'count', name: 'Wood block', sec: 0.2 },
  { id: 'count-stopwatch', moment: 'count', name: 'Stopwatch', sec: 0.2 },
  { id: 'count-menu-click', moment: 'count', name: 'Menu click', sec: 0.2 },
  { id: 'rest-boxing-bell', moment: 'rest', name: 'Boxing bell, three strikes', sec: 2.0 },
  { id: 'rest-round-bell', moment: 'rest', name: 'Boxing bell, fast', sec: 2.0, credit: 'Benboncan, CC BY 4.0' },
  { id: 'rest-trip-gong', moment: 'rest', name: 'Trip gong', sec: 1.9 },
  { id: 'rest-ship-bell', moment: 'rest', name: 'Ship bell', sec: 1.9 },
  { id: 'rest-school-bell', moment: 'rest', name: 'School bell', sec: 2.2 },
  { id: 'rest-long-whistle', moment: 'rest', name: 'Long whistle', sec: 1.5 },
  { id: 'rest-gym-whistle', moment: 'rest', name: 'Gym whistle', sec: 1.07 },
  { id: 'rest-training-bell', moment: 'rest', name: 'Training bell', sec: 1.6 },
  { id: 'rest-success-bell', moment: 'rest', name: 'Success bell', sec: 1.4 },
  { id: 'done-power-switch', moment: 'done', name: 'Power switch', sec: 0.6 },
  { id: 'done-fuse-switch', moment: 'done', name: 'Fuse switch', sec: 0.4 },
  { id: 'done-pencil-tick', moment: 'done', name: 'Pencil tick', sec: 0.44 },
  { id: 'done-rubber-stamp', moment: 'done', name: 'Rubber stamp', sec: 0.35 },
  { id: 'done-billiard-balls', moment: 'done', name: 'Billiard balls', sec: 0.2 },
  { id: 'done-camera-shutter', moment: 'done', name: 'Camera shutter', sec: 0.28 },
  { id: 'done-metal-clang', moment: 'done', name: 'Metal clang', sec: 0.6 },
  { id: 'done-cowbell-hit', moment: 'done', name: 'Cowbell', sec: 0.3 },
  { id: 'done-happy-chime', moment: 'done', name: 'Happy chime', sec: 0.31 },
  { id: 'done-single-bell', moment: 'done', name: 'Single boxing bell', sec: 0.55 },
  { id: 'done-clack', moment: 'done', name: 'Quick clack', sec: 0.18 },
  { id: 'done-oven-ding', moment: 'done', name: 'Oven ding', sec: 0.7 },
  { id: 'done-app-chime', moment: 'done', name: 'App chime', sec: 0.45 },
  { id: 'finish-trumpets', moment: 'finish', name: 'Trumpets', sec: 2.13 },
  { id: 'finish-trumpets-crowd', moment: 'finish', name: 'Trumpets and crowd', sec: 2.4 },
  { id: 'finish-tada', moment: 'finish', name: 'Ta-da', sec: 1.13 },
  { id: 'finish-big-brass', moment: 'finish', name: 'Big brass', sec: 2.13 },
  { id: 'finish-royal-fanfare', moment: 'finish', name: 'Royal fanfare', sec: 2 },
  { id: 'finish-crowd', moment: 'finish', name: 'Crowd cheer', sec: 2.13 },
  { id: 'finish-bell-crowd', moment: 'finish', name: 'Bell and crowd', sec: 2.23 },
  { id: 'finish-glockenspiel', moment: 'finish', name: 'Glockenspiel', sec: 1.47 },
  { id: 'finish-success', moment: 'finish', name: 'Rising chime', sec: 1.87 },
]

export const DEFAULT_SOUND: Record<Moment, string> = {
  count: 'count-metronome',
  rest: 'rest-round-bell',
  done: 'done-happy-chime',
  finish: 'finish-trumpets-crowd',
}

/** The short beeps every version before had, still on offer for these three moments. */
export const BEEP = 'beep'
const FIELD = { count: 'countSound', done: 'doneSound', finish: 'finishSound' } as const
export type BeepMoment = keyof typeof FIELD
export const BEEP_MOMENTS = Object.keys(FIELD) as BeepMoment[]
type Settings = Partial<Record<(typeof FIELD)[BeepMoment], unknown>> | null | undefined

const byId = new Map(RECORDINGS.map(r => [r.id, r]))
export const recordingsFor = (moment: Moment): Recording[] => RECORDINGS.filter(r => r.moment === moment)
export const recordingOf = (id: unknown): Recording | null => (typeof id === 'string' && byId.get(id)) || null
export const isRestRecording = (id: unknown): boolean => recordingOf(id)?.moment === 'rest'
/** Relative to the page, as the app's icons are: the routes live behind the #. */
export const recordingUrl = (id: string): string => `sounds/${id}.wav`

/** What a moment plays: a recording's id or BEEP. A choice this version does not know is the default. */
export function momentSound(S: Settings, moment: BeepMoment): string {
  const raw = S?.[FIELD[moment]]
  return raw === BEEP || recordingOf(raw)?.moment === moment ? raw as string : DEFAULT_SOUND[moment]
}

/** Sets a moment's sound on a store draft. */
export function setMomentSound(s: NonNullable<Settings>, moment: BeepMoment, id: string): void {
  s[FIELD[moment]] = id
}
