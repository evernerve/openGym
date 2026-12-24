// @vitest-environment happy-dom
// A workout's card in History keeps the name of an exercise that was deleted since.
import { afterEach, describe, expect, it, vi } from 'vitest'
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

describe('holding a History card', () => {
  afterEach(() => { vi.useRealTimers(); document.body.innerHTML = '' })
  const fire = (el, type) => act(() => { el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, button: 0 })) })

  it('opens the options and picks none of them when the finger lifts over one', () => {
    vi.useFakeTimers()
    const picked = vi.fn(), opened = vi.fn()
    const option = document.createElement('button')
    option.addEventListener('click', picked)
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    const onMenu = vi.fn(() => document.body.append(option))
    act(() => root.render(<HistoryCard w={{ id: 'w1', d: '2026-11-27', name: 'Push', entries: [], prs: [] }} onOpen={opened} onMenu={onMenu} />))
    const card = host.querySelector('.tap-main')
    fire(card, 'pointerdown')
    act(() => vi.advanceTimersByTime(2000))
    expect(onMenu).toHaveBeenCalledTimes(1)
    // held on for as long as it takes to read them, then let go: the tap lands on the option
    fire(card, 'pointerup')
    fire(option, 'click')
    expect(picked).not.toHaveBeenCalled()
    expect(opened).not.toHaveBeenCalled()
    // the next tap is a real choice, right away
    fire(option, 'pointerdown')
    fire(option, 'pointerup')
    fire(option, 'click')
    expect(picked).toHaveBeenCalledTimes(1)
  })

  it('a release that taps nothing does not eat a later tap', () => {
    vi.useFakeTimers()
    const opened = vi.fn()
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    act(() => root.render(<HistoryCard w={{ id: 'w1', d: '2026-11-27', name: 'Push', entries: [], prs: [] }} onOpen={opened} onMenu={() => {}} />))
    const card = host.querySelector('.tap-main')
    fire(card, 'pointerdown')
    act(() => vi.advanceTimersByTime(500))
    fire(card, 'pointerup')
    act(() => vi.advanceTimersByTime(500))
    fire(card, 'click')
    expect(opened).toHaveBeenCalledTimes(1)
  })
})
