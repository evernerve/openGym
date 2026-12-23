// @vitest-environment happy-dom
// The tab bar is fixed on screen and re-renders on every store write — once a second for the
// whole of a rest. Its buttons must survive that: a component declared inside the render body is
// a new function each time, which React reads as a different type and rebuilds from scratch.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import TabBar from './TabBar.jsx'
import { DEF, useStore } from '../store/useStore.js'

const where = vi.hoisted(() => ({ loc: { pathname: '/home' } }))
vi.mock('react-router-dom', () => ({
  useNavigate: () => () => {},
  useLocation: () => where.loc,
}))

globalThis.IS_REACT_ACT_ENVIRONMENT = true

let host, root, originalS, originalUser

beforeEach(() => {
  const store = useStore.getState()
  originalS = store.S
  originalUser = store.user
  useStore.setState({ S: JSON.parse(JSON.stringify(DEF)), user: { id: 1, name: 'test' } })
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
  useStore.setState({ S: originalS, user: originalUser })
  where.loc = { pathname: '/home' }
})

const tabs = () => [...host.querySelectorAll('#tabbar button')]

describe('the tab bar across a store write', () => {
  it('keeps the very same buttons instead of rebuilding them every tick', () => {
    act(() => { root.render(<TabBar />) })
    const before = tabs()
    expect(before).toHaveLength(5)

    // What a rest does once a second: S is replaced, so everything reading it re-renders.
    act(() => { useStore.getState().update(s => { s.restSec = 91 }, false) })

    const after = tabs()
    expect(after).toHaveLength(before.length)
    after.forEach((el, i) => expect(el).toBe(before[i]))
  })

  it('still lights the tab for the route it is on, and follows a change of state', () => {
    act(() => { root.render(<TabBar />) })
    expect(tabs().map(b => b.className)).toEqual(['', '', 'on', '', ''])
    where.loc = { pathname: '/profile' }
    act(() => { useStore.getState().update(s => { s.active = { id: 'a', entries: [], cur: 0 } }, false) })
    expect(tabs().map(b => b.className)).toEqual(['on', '', '', '', ''])
  })
})

// Settings → "Show connection status" off (#369, #330): a stuck sync shows as a dot on Profile, the
// tab Settings opens from, and the tab's name says it.
describe('the connection dot on Profile', () => {
  const profile = () => tabs()[0]
  it('is there for a sync problem only while the banner is switched off', () => {
    const original = useStore.getState().sync
    try {
      useStore.setState({ sync: { status: 'error', lastError: { status: 502 }, pending: true } })
      act(() => { root.render(<TabBar />) })
      expect(profile().querySelector('.tab-dot')).toBeNull()
      act(() => { useStore.getState().update(s => { s.connStatus = false }, false) })
      expect(profile().querySelector('.tab-dot')).not.toBeNull()
      expect(profile().getAttribute('aria-label')).toBe('Profile, Connection problem')
      act(() => { useStore.setState({ sync: { status: 'ok', lastError: null, pending: false } }) })
      expect(profile().querySelector('.tab-dot')).toBeNull()
      expect(profile().getAttribute('aria-label')).toBeNull()
    } finally { useStore.setState({ sync: original }) }
  })
})

// One icon per concept, the name under each, and no tab for a module that is off.
describe('the tab icons and labels', () => {
  const icon = el => el.querySelector('svg')?.getAttribute('data-icon')
  const label = el => el.querySelector('span:last-child').textContent
  it('labels every tab and uses one icon per concept', () => {
    act(() => { root.render(<TabBar />) })
    expect(tabs().map(icon)).toEqual(['person', 'history', 'plus', 'dumbbell', 'ruler'])
    expect(tabs().map(label)).toEqual(['Profile', 'History', 'Workout', 'Exercises', 'Measure'])
  })
  it('has no Measure tab with the Body module off', () => {
    act(() => { useStore.getState().update(s => { s.modules = { ...s.modules, body: false } }, false) })
    act(() => { root.render(<TabBar />) })
    expect(tabs().map(label)).toEqual(['Profile', 'History', 'Workout', 'Exercises'])
  })
})

// A screen without a tab of its own keeps the tab it is opened from lit.
describe('the tab a screen without its own lights', () => {
  const lit = () => tabs().filter(b => b.classList.contains('on')).map(b => b.textContent)
  it.each([
    ['/home', 'Workout'], ['/plan', 'Workout'], ['/plan/r/one', 'Workout'], ['/journal', 'History'],
    ['/progress-photos', 'Measure'], ['/measurements', 'Measure'], ['/muscles', 'Exercises'],
    ['/stats', 'Profile'], ['/structural-balance', 'Profile'], ['/tools', 'Profile'], ['/settings', 'Profile'], ['/settings/units', 'Profile'], ['/checkin', 'Profile'],
  ])('%s lights %s', (pathname, tab) => {
    where.loc = { pathname }
    act(() => { root.render(<TabBar />) })
    expect(lit()).toEqual([tab])
  })

  it('Muscles opened from Stats lights Profile, the way its back button goes', () => {
    where.loc = { pathname: '/muscles', state: { from: '/stats' } }
    act(() => { root.render(<TabBar />) })
    expect(lit()).toEqual(['Profile'])
  })
})
