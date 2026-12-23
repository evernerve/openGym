// @vitest-environment happy-dom
// v1.3.11: "Weigh in before workouts" starts off for a profile created from nothing. A profile
// that already exists keeps what it had: one saved with the switch on stays on, and one saved
// before the setting existed (no key) still reads as on through DEF and `!== false`.
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('../lib/api.js', () => ({ api: vi.fn() }))
vi.mock('./useUI.js', () => ({ useUI: { getState: () => ({ toast: vi.fn() }) } }))

import { freshState, DEF, restoredStateFor, restartedState, useStore } from './useStore.js'
import { isOn, MODULE_IDS } from '../lib/modules.js'
import { mergeStates } from '../lib/sync-merge.ts'

describe('weigh-in default', () => {
  it('a fresh profile starts with the weigh-in off', () => {
    expect(freshState().weighIn).toBe(false)
  })

  it('a fresh profile starts on the compact list without being asked, an existing one keeps Cards', () => {
    expect(freshState().workoutView).toBe('compact')
    expect(freshState().layoutAsk).toBeUndefined()
    expect(DEF.workoutView).toBe('cards')
  })

  it('DEF keeps it on, so an existing profile without the key is not changed under it', () => {
    expect(DEF.weighIn).toBe(true)
    const old = { workouts: [{ id: 'w1' }], routines: [] }         // written before the setting existed
    const S = restoredStateFor({ workouts: [], routines: [], bodyweight: [], customEx: [] }, old)
    expect(S.weighIn).toBe(true)
    const off = restoredStateFor({ workouts: [], routines: [], bodyweight: [], customEx: [] }, { ...old, weighIn: false })
    expect(off.weighIn).toBe(false)
  })
})

describe('a quiet start', () => {
  const EXTRAS = ['effort', 'videos', 'checkin', 'motivation', 'community', 'seasonal']
  const blank = { workouts: [], routines: [], bodyweight: [], customEx: [] }

  it('a fresh profile starts with the extras off and everything else on', () => {
    const S = freshState()
    expect(MODULE_IDS.filter(id => !isOn(S, id)).sort()).toEqual([...EXTRAS].sort())
    expect(S.recoveryHint).toBe(false)
    expect(S.dailyForm).toBe(false)
    expect(S.theme).toBe('system')
    expect(S.wc).toMatchObject({ exerciseChips: false, muscleMap: false })
  })

  it('DEF leaves them on, so an existing profile keeps what it showed', () => {
    const S = restoredStateFor(blank, { workouts: [{ id: 'w1' }], routines: [] })
    expect(MODULE_IDS.every(id => isOn(S, id))).toBe(true)
    expect(S.recoveryHint).not.toBe(false)
    expect(S.theme).toBe('dark')
  })

  it('signing in after logging as a guest keeps the extras the account shows', () => {
    const guest = { ...freshState(), _ts: 200, workouts: [{ id: 'g1', d: '2026-09-02', entries: [] }] }
    const account = { ...JSON.parse(JSON.stringify(DEF)), _ts: 100, workouts: [{ id: 'w1', d: '2026-09-01', entries: [] }] }
    const out = mergeStates(account, guest, { prefer: 'a' })
    expect(out.workouts).toHaveLength(2)
    expect(EXTRAS.every(id => isOn(out, id))).toBe(true)
  })
})

describe('exercise animations default', () => {
  it('a fresh profile starts with Small animations, the thumbnail on the workout screen', () => {
    expect(freshState().gifSize).toBe('mini')
  })

  it('DEF keeps Full, so an existing profile without the key is not changed under it', () => {
    expect(DEF.gifSize).toBe('full')
    const S = restoredStateFor({ workouts: [], routines: [], bodyweight: [], customEx: [] }, { workouts: [{ id: 'w1' }], routines: [] })
    expect(S.gifSize).toBe('full')
  })
})

// A reset, or another account signing in on this device, starts a new profile: the same new
// defaults as a first run, in the language already on screen, and the reset keeps its stamps.
describe('starting over', () => {
  const old = () => ({ ...JSON.parse(JSON.stringify(DEF)), lang: 'de', weighIn: true, gifSize: 'full', resetAt: 5, resetIds: { workouts: ['w-old'] }, workouts: [{ id: 'w1', d: '2026-09-01', entries: [] }] })
  afterEach(() => { localStorage.clear(); useStore.setState({ S: JSON.parse(JSON.stringify(DEF)), user: null, ready: false }) })

  it('Reset everything gives weigh-in off and small animations, in the same language', async () => {
    useStore.setState({ S: old(), user: null })
    await useStore.getState().resetEverything()
    const S = useStore.getState().S
    expect(S.weighIn).toBe(false)
    expect(S.gifSize).toBe('mini')
    expect(S.lang).toBe('de')
    expect(S.langAuto).toBe(false)
    expect(S.workouts).toEqual([])
    expect(S.resetAt).toBeGreaterThan(5)
    expect(S.resetIds.workouts).toEqual(expect.arrayContaining(['w-old', 'w1']))
  })

  it('restartedState keeps a language nobody picked yet marked as such', () => {
    expect(restartedState({ lang: 'ar', langAuto: true })).toMatchObject({ lang: 'ar', langAuto: true, weighIn: false, gifSize: 'mini' })
  })

  it('another account signing in on this device starts from the same new profile', () => {
    localStorage.setItem('gym_owner', 'user-1')
    useStore.setState({ S: old(), user: { id: 'user-1' } })
    useStore.getState().setUser({ id: 'user-2', name: 'Two' })
    const S = useStore.getState().S
    expect(S.workouts).toEqual([])
    expect(S.weighIn).toBe(false)
    expect(S.gifSize).toBe('mini')
    expect(S.lang).toBe('de')
  })
})
