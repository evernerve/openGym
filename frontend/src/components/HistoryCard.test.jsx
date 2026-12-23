// @vitest-environment happy-dom
// A workout's card in History keeps the name of an exercise that was deleted since.
import { afterEach, describe, expect, it } from 'vitest'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import HistoryCard from './HistoryCard.jsx'
import { useStore } from '../store/useStore.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
let root, host
const show = entries => {
  host = document.createElement('div')
  root = createRoot(host)
  act(() => root.render(<HistoryCard w={{ id: 'w1', d: '2026-11-27', name: 'Push', entries, prs: [] }} onOpen={() => {}} />))
  return [...host.querySelectorAll('.hcard-e')].map(e => e.textContent)
}
afterEach(() => act(() => root.unmount()))
const sets = [{ w: 20, r: 8, done: true }]

describe('the exercises on a History card', () => {
  it('names a deleted exercise as it was called, not as an unknown one', () => {
    expect(show([{ id: '0025', sets }, { id: 'gone', n: 'Crunch (Flying)', sets }])).toEqual(['1 × barbell bench press', '1 × Crunch (Flying)'])
  })
  it('says unknown only when no name was left', () => {
    expect(show([{ id: 'gone', sets }])).toEqual(['1 × Unknown exercise'])
  })
})

describe('the records on a History card', () => {
  it('counts them in a workout imported from another app', () => {
    const w = { id: 'iw1', d: '2026-11-27', name: 'Push', entries: [{ id: '0025', sets }], prs: [] }
    useStore.setState({ S: { ...useStore.getState().S, workouts: [w] } })
    host = document.createElement('div')
    root = createRoot(host)
    act(() => root.render(<HistoryCard w={w} onOpen={() => {}} />))
    expect(host.querySelector('.hcard-n').textContent).toContain('1 PR')
  })
})
