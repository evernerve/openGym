// @vitest-environment happy-dom
// Tidy up imported exercises: proposals, a changed row, the backup before anything, one Undo.
import React, { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
import { registerCustom } from '../lib/exercises.ts'
import { DEF, useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { _setLangState } from '../lib/i18n-core.ts'
import { bindUI } from './ui.jsx'
import { recordsOf } from '../lib/imported-records.ts'
import { mergedNamesSheet, namesToChoose, tidyImportsSheet } from './TidyImports.jsx'

bindUI(useUI)
const mounted = []
const S = () => useStore.getState().S
const renderTop = () => {
  const sheet = useUI.getState().sheets.at(-1)
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  mounted.push(root)
  act(() => root.render(sheet.render(() => useUI.getState().closeSheet(sheet.id))))
  return host
}
const button = (host, text) => [...host.querySelectorAll('button')].find(b => b.textContent.trim() === text)
const own = (id, n) => ({ id, n, custom: true, eq: 'custom', tg: '', desc: '', bp: null })
const customEx = [own('m', 'hack squat'), own('b', 'butterfly (lower grip)'), own('g', 'wrist curl')]
const workouts = [{ id: 'w1', d: '2026-09-01', start: 1, name: 'Legs', prs: [], entries: [{ id: 'm', target: { mode: 'reps' }, sets: [{ w: 70, r: 8, done: true }] }] }]
let saved

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  useUI.setState({ sheets: [], toastMsg: '', toastAction: null })
  useStore.setState({ S: { ...structuredClone(DEF), customEx: structuredClone(customEx), workouts: structuredClone(workouts) }, user: null })
  registerCustom(customEx)
  _setLangState('en', null, null, null)
  document.body.innerHTML = ''
  saved = null
  localStorage.removeItem('tidy_names_seen')
  vi.spyOn(URL, 'createObjectURL').mockImplementation(b => { saved = b; return 'blob:x' })
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
})
afterEach(() => { act(() => { mounted.splice(0).forEach(r => r.unmount()) }); registerCustom([]); vi.restoreAllMocks() })

describe('Tidy up imported exercises', () => {
  it('shows the proposals, takes a change, saves a backup, applies, and undoes it all', async () => {
    tidyImportsSheet()
    const host = renderTop()
    expect(host.textContent).toContain('Check these (1)')
    expect(host.querySelector('[data-tidy=m]').textContent).toContain('Merge: Sled Hack Squat')
    expect(host.querySelector('[data-tidy=b]').textContent).toContain('Pictures of “Lever Seated Fly”')
    // the guess: delete it instead, and it is no longer under Check these
    act(() => host.querySelector('[data-tidy=g] .lrow').click())
    const menu = renderTop()
    act(() => [...menu.querySelectorAll('.menu-item')].find(e => e.textContent === 'Delete').click())
    expect(host.textContent).not.toContain('Check these')

    await act(async () => { button(host, 'Save a backup and apply').click() })
    expect(JSON.parse(await saved.text()).customEx.map(c => c.id)).toEqual(['m', 'b', 'g'])
    expect(host.textContent).toContain('1 merged, 1 kept separate, 1 deleted.')
    expect(S().workouts[0].entries[0].id).toBe('0743')
    expect(S().customEx.map(c => c.mediaFrom)).toEqual(['0596'])

    act(() => button(host, 'Undo').click())
    expect(S().workouts[0].entries[0].id).toBe('m')
    expect(S().customEx.map(c => c.n)).toEqual(customEx.map(c => c.n))
  })
  it('changes nothing when the backup cannot be saved', async () => {
    URL.createObjectURL.mockImplementation(() => { throw new Error('full') })
    tidyImportsSheet()
    const host = renderTop()
    act(() => button(host, 'Save a backup and apply').click())
    const confirm = renderTop()
    expect(confirm.textContent).toContain('1 exercise is still marked to check.')
    await act(async () => { button(confirm, 'Save a backup and apply').click() })
    expect(useUI.getState().toastMsg).toContain('nothing was changed')
    expect(S().customEx.map(c => c.id)).toEqual(['m', 'b', 'g'])
  })
  it('the records of imported workouts follow the merge, and the Undo', async () => {
    const wo = (id, d, ex, w) => ({ id, d, start: 1, name: 'Legs', prs: [], entries: [{ id: ex, target: { mode: 'reps' }, sets: [{ w, r: 8, done: true }] }] })
    useStore.setState({ S: { ...S(), workouts: [wo('iw1', '2026-09-01', '0743', 100), wo('iw2', '2026-09-02', 'm', 70), wo('iw3', '2026-09-03', 'm', 110)] } })
    const records = () => S().workouts.map(w => recordsOf(S(), w))
    // asked before as well, so a stale answer would show
    expect(records()).toEqual([['0743'], ['m'], ['m']])
    tidyImportsSheet()
    const host = renderTop()
    act(() => button(host, 'Save a backup and apply').click())
    const confirm = renderTop()
    await act(async () => { button(confirm, 'Save a backup and apply').click() })
    // one history now: 70 kg no longer beats the 100 kg before it
    expect(records()).toEqual([['0743'], [], ['0743']])
    act(() => button(host, 'Undo').click())
    expect(records()).toEqual([['0743'], ['m'], ['m']])
  })
  it('takes a name per merge, and the switch only sets them all', async () => {
    tidyImportsSheet()
    const host = renderTop()
    const pressed = id => host.querySelector(`[data-tidy=${id}] [aria-pressed=true]`).textContent
    expect(pressed('m')).toBe('Hack Squat')
    act(() => host.querySelector('[role=switch]').click())
    expect([pressed('m'), pressed('g')].map(x => x.toLowerCase())).toEqual(['sled hack squat', 'dumbbell seated palms up wrist curl'])
    act(() => host.querySelector('[data-tidy=g] [aria-pressed=false]').click())
    // choosing a name does not count as having checked the match
    expect(host.textContent).toContain('Check these (1)')
    act(() => button(host, 'Save a backup and apply').click())
    const confirm = renderTop()
    await act(async () => { button(confirm, 'Save a backup and apply').click() })
    expect(S().exShownName).toEqual({ '0401': 'Wrist Curl' })
    expect(namesToChoose(S())).toBe(0)
  })
  it('merges already done get their names chosen one by one, once', () => {
    useStore.setState({ S: { ...S(), customEx: [], exMerged: { m: { into: '0743' }, g: { into: '0401' } }, exAliases: { '0743': ['Hack Squat'], '0401': ['Wrist Curl'] }, exShownName: { '0743': 'Hack Squat', '0401': 'Wrist Curl' } } })
    expect(namesToChoose(S())).toBe(2)
    mergedNamesSheet()
    const host = renderTop()
    act(() => host.querySelector('[data-names="0743"] [aria-pressed=false]').click())
    expect(S().exShownName).toEqual({ '0743': null, '0401': 'Wrist Curl' })
    act(() => button(host, 'Done').click())
    expect(namesToChoose(S())).toBe(0)
  })
})
