// @vitest-environment happy-dom
// The two Claude buttons on the Workout tab: copy in one tap, and an answer pasted back, shown,
// and saved as today's workout, where the tab's own row picks it up.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
const m = vi.hoisted(() => ({ copied: [], started: [] }))
vi.mock('../lib/clipboard.js', () => ({ copyText: async v => { m.copied.push(v); return true } }))
vi.mock('./StartSheets.jsx', () => ({ startOrPreview: ids => m.started.push(ids), startPickerSheet: () => {}, previewSheet: () => {} }))

import Home from '../views/Home.jsx'
import { pasteFromClaudeSheet } from './ClaudeShare.jsx'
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
  useUI.setState({ openSheet: render => { sheet = render; return { close } }, toast: x => toasts.push(x) })
  useStore.setState(s => ({ user: null, S: { ...s.S, unit: 'kg', routines: [{ id: 'r1', name: 'Push', ex: [{ id: '0025', sets: 3, reps: 8, weight: 60 }] }], workouts: [], week: {}, dayPlan: {}, active: null, queue: null, rotation: null, scheduleMode: null, sessionTargets: {} } }))
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host)
})
afterEach(() => { act(() => root.unmount()); host.remove() })

describe('Claude on the Workout tab', () => {
  it('copies in one tap', async () => {
    await show(<Home />)
    await click(button('Copy for Claude'))
    expect(m.copied[0]).toContain('Push [r1]')
    expect(toasts[0]).toContain('Copied')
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
})
