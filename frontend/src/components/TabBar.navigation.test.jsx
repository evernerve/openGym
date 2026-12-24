// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import TabBar from './TabBar.jsx'
import { closeTour, startTour } from '../lib/tour.js'
import { backPath, forgetTabs, goBack, noteTab } from '../lib/tab-memory.js'
import { DEF, useStore } from '../store/useStore.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

let host, root, router, originalS, originalUser
beforeEach(() => {
  const store = useStore.getState()
  originalS = store.S
  originalUser = store.user
  useStore.setState({ S: JSON.parse(JSON.stringify(DEF)), user: { id: 'test', name: 'test' } })
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
  router = createMemoryRouter([{ path: '*', element: <TabBar /> }], { initialEntries: ['/home'] })
  act(() => root.render(<RouterProvider router={router} />))
})
afterEach(() => {
  act(() => root.unmount())
  router.dispose()
  host.remove()
  useStore.setState({ S: originalS, user: originalUser })
})
const tap = async label => {
  const button = [...host.querySelectorAll('button')].find(b => b.textContent === label)
  expect(button).toBeTruthy()
  await act(async () => button.click())
}
const go = async to => { await act(async () => router.navigate(to)) }

describe('root tab history', () => {
  it('does not accumulate a back stack when switching tabs repeatedly', async () => {
    for (let i = 0; i < 3; i++) {
      for (const label of ['History', 'Profile', 'Exercises', 'Workout']) await tap(label)
    }
    await tap('History')
    expect(router.state.location.pathname).toBe('/history')
    await go(-1)
    expect(router.state.location.pathname).toBe('/history')
  })

  it('ignores a tap on the current root, but clears a tab query when returning to its root', async () => {
    const key = router.state.location.key
    await tap('Workout')
    expect(router.state.location.key).toBe(key)
    await go('/profile?x=1')
    await tap('Profile')
    expect(router.state.location.pathname).toBe('/profile')
    expect(router.state.location.search).toBe('')
  })

  it('still pushes a detail page and returns to the tab it opened from', async () => {
    await tap('History')
    await go('/journal')
    await go(-1)
    expect(router.state.location.pathname).toBe('/history')
    await go('/settings/workout')
    await go(-1)
    expect(router.state.location.pathname).toBe('/history')
  })

  it('opens a different tab root from a nested page of the active tab', async () => {
    await go('/plan/r/one')
    await tap('Workout')
    expect(router.state.location.pathname).toBe('/home')
    expect(router.state.historyAction).toBe('REPLACE')
  })
})

describe('a tab remembers its page (lib/tab-memory.js)', () => {
  // As App.jsx notes them; the browser's own history index stands still here, as it does for replaces.
  let off
  beforeEach(() => {
    forgetTabs()
    noteTab(router.state.location, 'POP')
    off = router.subscribe(s => noteTab(s.location, s.historyAction))
  })
  afterEach(() => { off(); forgetTabs() })
  const at = () => router.state.location.pathname

  it('comes back to the settings page it was left on, and a second tap goes to its main page', async () => {
    await tap('Profile')
    await go('/settings')
    await go('/settings/layout')
    await tap('Exercises')
    expect(at()).toBe('/library')
    await tap('Profile')
    expect(at()).toBe('/settings/layout')
    await tap('Profile')
    expect(at()).toBe('/profile')
    await tap('Exercises')
    await tap('Profile')
    expect(at()).toBe('/profile')
  })

  it('goes back by its own pages, not by those of the tab before', async () => {
    await tap('Profile')
    await go('/settings')
    await go('/settings/layout')
    await tap('Exercises')
    await tap('Profile')
    expect(backPath()).toBe('/settings')
    await act(async () => { goBack((to, o) => router.navigate(to, o)) })
    expect(at()).toBe('/settings')
    expect(backPath()).toBe('/profile')
  })

  it('never comes back to a running workout, or to a page whose module is off', async () => {
    await go('/workout')
    await tap('History')
    await tap('Workout')
    expect(at()).toBe('/home')
    await tap('Stats')
    await go('/measurements')
    await tap('History')
    act(() => useStore.setState(s => ({ S: { ...s.S, modules: { ...(s.S.modules || {}), body: false } } })))
    await tap('Stats')
    expect(at()).toBe('/stats')
  })
  it('opens a tab on its main page while the tour runs, which leaves the memory alone', async () => {
    await tap('Profile')
    await go('/settings')
    await tap('Exercises')
    act(() => startTour())
    await tap('Profile')
    expect(at()).toBe('/profile')
    await tap('Stats')
    act(() => closeTour())
    await tap('Profile')
    expect(at()).toBe('/settings')
  })
})
