// @vitest-environment happy-dom
// The bar back to a running workout: on every screen but the workout's own, with its running time.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import ResumeBar from './ResumeBar.jsx'
import { DEF, useStore } from '../store/useStore.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
let host, root, router
const bar = () => host.querySelector('.resume-bar')
const active = patch => act(() => { useStore.getState().update(s => { s.active = patch && { id: 'a', name: 'Push', entries: [], cur: 0, start: Date.now() - 754_000, ...patch } }, false) })
beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 9, 5, 18, 0, 0))
  useStore.setState({ S: JSON.parse(JSON.stringify(DEF)) })
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host)
  router = createMemoryRouter([{ path: '*', element: <ResumeBar /> }], { initialEntries: ['/history'] })
  act(() => root.render(<RouterProvider router={router} />))
})
afterEach(() => { act(() => root.unmount()); router.dispose(); host.remove(); vi.useRealTimers() })

it('is there only while a workout runs, and leads back to it', () => {
  expect(bar()).toBe(null)
  active({})
  expect(bar().textContent).toBe('Push12:34')
  expect(bar().getAttribute('aria-label')).toBe('Resume, Push')
  expect(document.body.classList.contains('has-resume')).toBe(true)
  act(() => { vi.advanceTimersByTime(2000) })
  expect(bar().textContent).toBe('Push12:36')
  act(() => bar().click())
  expect(router.state.location.pathname).toBe('/workout')
  expect(bar()).toBe(null)
  expect(document.body.classList.contains('has-resume')).toBe(false)
})

it('has no clock for a past workout being edited', () => {
  active({ editingWorkoutId: 'w1' })
  expect(bar().textContent).toBe('PushEdit workout')
})
