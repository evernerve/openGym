// @vitest-environment happy-dom
// A copy saved before Colossus showed the whole workout on one page moves over once, and only once.
import { beforeEach, expect, it, vi } from 'vitest'

// Each test loads the store afresh: slow on a busy machine, so a longer limit than the default.
vi.setConfig({ testTimeout: 30000 })

const load = async () => { vi.resetModules(); return (await import('./useStore.js')).useStore.getState().S }
const save = s => localStorage.setItem('gym_state_v1', JSON.stringify(s))
beforeEach(() => localStorage.clear())

it('moves Cards to one page with a quiet header, once', async () => {
  save({ workoutView: 'cards', wc: { exerciseChips: true, swipeSets: true } })
  const s = await load()
  expect(s.workoutView).toBe('compact')
  expect(s.wc).toMatchObject({ exerciseChips: false, muscleMap: false, swipeSets: true })
  save({ ...s, workoutView: 'cards' })
  expect((await load()).workoutView).toBe('cards')
})
it('leaves another layout, and a fresh copy that chooses Cards later', async () => {
  save({ workoutView: 'focus' })
  expect((await load()).workoutView).toBe('focus')
  localStorage.clear()
  save({ ...(await load()), workoutView: 'cards' })
  expect((await load()).workoutView).toBe('cards')
})
