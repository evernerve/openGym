// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { MenuLayout } from './MenuLayoutSheet.jsx'
import { useStore } from '../store/useStore.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
let host, root
beforeEach(async () => { host = document.body.appendChild(document.createElement('div')); root = createRoot(host); await act(async () => root.render(<MenuLayout kind="set" close={() => {}} />)) })
afterEach(async () => { await act(async () => root.unmount()); host.remove() })
const press = name => act(async () => { host.querySelector(`[aria-label="${name}"]`).click() })
const names = () => [...host.querySelectorAll('.lay-name')].map(x => x.textContent)

it('moves a row over the line, switches one off, and resets', async () => {
  expect(names().indexOf('Note')).toBe(names().indexOf('More') + 1)
  await press('Move Note up')
  expect(names().indexOf('Note')).toBe(names().indexOf('More') - 1)
  await press('Tempo')
  expect(useStore.getState().S.menuLayout.set.off).toEqual(['copy', 'tempo'])
  await act(async () => { [...host.querySelectorAll('button')].find(b => b.textContent === 'Reset').click() })
  expect(useStore.getState().S.menuLayout.set).toBeUndefined()
})
