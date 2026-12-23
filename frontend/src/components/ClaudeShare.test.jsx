// @vitest-environment happy-dom
// Claude's buttons: copy in a workout's menu, and an answer pasted on the Workout tab, shown, and saved as today's workout, where the tab's own row picks it up.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
const m = vi.hoisted(() => ({ copied: [], started: [], file: null }))
vi.mock('../lib/workout-file.js', () => ({ onWorkoutFile: async cb => { m.file = cb; return () => {} } }))
vi.mock('../sheets.jsx', async load => ({ ...(await load()), beginWorkout: ids => m.started.push(ids) }))
vi.mock('../lib/clipboard.js', () => ({ copyText: async v => { m.copied.push(v); return true } }))
vi.mock('./StartSheets.jsx', () => ({ startOrPreview: ids => m.started.push(ids), startPickerSheet: () => {}, previewSheet: () => {} }))

import Home from '../views/Home.jsx'
import History from '../views/History.jsx'
import { openWorkoutText, pasteFromClaudeSheet, useWorkoutFiles } from './ClaudeShare.jsx'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'

const answer = sets => 'Nice session.\n```json\n' + JSON.stringify({ gymplan: 1, template: 'r1', unit: 'kg', note: 'Every set hit 8', exercises: [{ id: '0025', sets }] }) + '\n```'
let host, root, sheet, close, toasts
const show = async el => { await act(async () => { root.render(<MemoryRouter>{el}</MemoryRouter>) }) }
const button = text => [...host.querySelectorAll('button')].find(b => b.textContent.includes(text))
const click = async el => { await act(async () => { el.click() }) }
const paste = async text => {
  const box = host.querySelector('textarea')
  await act(async () => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(box), 'value').set.call(box, text)
    box.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

beforeEach(() => {
  m.copied = []; m.started = []; toasts = []; close = vi.fn()
  useUI.setState({ closeAll: () => {}, openSheet: render => { sheet = render; return { close } }, toast: x => toasts.push(x) })
  useStore.setState(s => ({ user: null, S: { ...s.S, unit: 'kg', routines: [{ id: 'r1', name: 'Push', ex: [{ id: '0025', sets: 3, reps: 8, weight: 60 }] }], workouts: [], week: {}, dayPlan: {}, active: null, queue: null, rotation: null, scheduleMode: null, sessionTargets: {} } }))
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host)
})
afterEach(() => { act(() => root.unmount()); host.remove() })

describe('Claude on the Workout tab', () => {
  it('has a small paste button beside Start, and nothing to copy', async () => {
    await show(<Home />)
    const start = host.querySelector('.home-start')
    expect([...start.querySelectorAll('button')].map(b => b.getAttribute('aria-label') || b.textContent)).toEqual(['Start an empty workout', 'Paste from Claude'])
    expect(button('Copy for Claude')).toBeUndefined()
  })

  it('copies one workout from the "..." on its card in History, without opening the card', async () => {
    const sheets = []
    useUI.setState({ openSheet: render => { sheets.push(render); return { close } } })
    const w = { id: 'w1', d: '2026-12-22', name: 'Push', prs: [], entries: [{ id: '0025', sets: [{ w: 60, r: 8, done: true }] }] }
    useStore.getState().update(s => { s.workouts = [w, { ...w, id: 'w0', d: '2026-12-20', name: 'Legs' }] })
    await show(<History />)
    await click(host.querySelector('.hcard [aria-label="Workout options"]'))
    expect(sheets).toHaveLength(1)
    await show(sheets[0](close))
    const items = [...host.querySelectorAll('.menu-item')]
    expect(items.map(x => x.textContent)).toEqual(expect.arrayContaining(['Edit workout', 'Repeat today', 'Delete workout']))
    await click(items.find(x => x.textContent.includes('Copy for Claude')))
    expect(m.copied).toHaveLength(1)
    expect(m.copied[0]).toMatch(/^Colossus workout: Push, 2026-12-22, kg\n.*\[0025\]: 60x8$/)
  })

  it('shows a pasted workout, saves it, and the tab offers it today', async () => {
    await show(<Home />)
    expect(host.querySelector('.today-row .ttl').textContent).toBe('Rest day')
    pasteFromClaudeSheet()
    await show(sheet(close))
    await paste(answer(['40x5w', '62.5x8', '62.5x8']))
    expect(host.querySelector('[data-claude-preview]').textContent).toContain('62.5 × 8, 62.5 × 8 kg')
    expect(host.textContent).toContain('Every set hit 8')
    expect(useStore.getState().S.queue).toBeNull()
    await click(button('Save as next workout'))
    expect(close).toHaveBeenCalled()
    await show(<Home />)
    expect(host.querySelector('.today-row .ttl').textContent).toBe('Push')
    await click(host.querySelector('.today-row'))
    expect(m.started).toEqual([['r1']])
  })

  it('says so when there is no workout, and copies the reason when one does not fit', async () => {
    pasteFromClaudeSheet()
    await show(sheet(close))
    await paste('Nice session!')
    expect(host.querySelector('[role=alert]').textContent).toContain('no workout')
    await paste(answer(['60x8-10']))
    expect(button('Save as next workout')).toBeUndefined()
    await click(button('Copy the reason'))
    expect(m.copied[0]).toContain('60x8-10')
    expect(useStore.getState().S.queue).toBeNull()
  })

  it('hides the paste button when the setting is off', async () => {
    useStore.getState().update(s => { s.claudeButtons = false })
    await show(<Home />)
    expect(host.querySelector('[aria-label="Paste from Claude"]')).toBeNull()
  })

  it('starts a workout opened from a file', () => {
    openWorkoutText(answer(['62.5x8']))
    expect(m.started).toEqual([['r1']])
    expect(Object.values(useStore.getState().S.sessionTargets)[0].ex[0].rows).toEqual([{ w: 62.5, r: 8 }])
  })

  it('starts it under a rotation too, as today’s', () => {
    useStore.getState().update(s => { s.scheduleMode = 'rotation' })
    openWorkoutText(answer(['62.5x8']))
    expect(m.started).toEqual([['r1']])
  })

  it('saves one for another day without starting it', () => {
    const d = new Date(); d.setDate(d.getDate() + 3)
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    openWorkoutText(JSON.stringify({ gymplan: 1, template: 'r1', unit: 'kg', date, exercises: [{ id: '0025', sets: ['60x8'] }] }))
    expect(m.started).toEqual([])
    expect(Object.values(useStore.getState().S.sessionTargets)[0].d).toBe(date)
    expect(toasts[0]).toContain('Saved for')
  })

  it('leaves a running workout alone and shows the file instead', async () => {
    useStore.getState().update(s => { s.active = { id: 'a1', d: '2026-01-01', routineId: 'r1', entries: [] } })
    openWorkoutText(answer(['62.5x8']))
    expect(m.started).toEqual([])
    expect(useStore.getState().S.active.id).toBe('a1')
    await show(sheet(close))
    expect(button('Save as next workout')).toBeTruthy()
    expect(button('Start workout')).toBeUndefined()
  })

  it('goes back to the workout when its own file is opened again', () => {
    const file = JSON.stringify({ gymplan: 1, new: 'File test', unit: 'kg', exercises: [{ id: '0025', sets: ['20x10w', '40x8'] }] })
    const sheets = vi.fn(); useUI.setState({ openSheet: sheets })
    openWorkoutText(file)
    const S = useStore.getState().S
    const [id, target] = Object.entries(S.sessionTargets)[0]
    useStore.getState().update(s => { s.active = { id: 'a1', routineIds: [target.rid], entries: [{ id: '0025', sessionTarget: { id }, sets: [{ w: 40, r: 8, done: true }] }] } })
    const before = structuredClone(useStore.getState().S.active)
    openWorkoutText(file)
    expect(sheets).not.toHaveBeenCalled()
    expect(useStore.getState().S.active).toEqual(before)
    expect(useStore.getState().S.routines.filter(r => r.name === 'File test')).toHaveLength(1)
    openWorkoutText(answer(['62.5x8']))
    expect(sheets).toHaveBeenCalledTimes(1)
    expect(useStore.getState().S.active).toEqual(before)
  })

  it('shows a file that does not fit with the reason to copy', async () => {
    openWorkoutText(answer(['60x8-10']))
    expect(m.started).toEqual([])
    await show(sheet(close))
    expect(button('Copy the reason')).toBeTruthy()
  })

  it('keeps a file that arrives before setup is done, and says when one cannot be read', async () => {
    const App = ({ ready }) => { useWorkoutFiles(ready); return null }
    await show(<App ready={false} />)
    await act(async () => { m.file({ text: answer(['62.5x8']) }) })
    expect(m.started).toEqual([])
    await show(<App ready />)
    await act(async () => { await new Promise(r => setTimeout(r, 5)) })
    expect(m.started).toEqual([['r1']])
    m.file({ failed: true })
    expect(toasts.at(-1)).toContain('could not be opened')
  })
})
