// @vitest-environment happy-dom
// An own exercise from an older backup can lack its equipment or muscle. With this app's wording
// switched on, as main.jsx does, that used to take the whole Exercises tab down.
import { afterEach, beforeEach, expect, it } from 'vitest'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { setShownWords } from '../lib/i18n-core.ts'
import { shownWords } from '../lib/en-words.ts'
import { useStore } from '../store/useStore.js'
import Library from './Library.jsx'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
let host, root
beforeEach(() => { setShownWords(shownWords); host = document.createElement('div'); document.body.append(host); root = createRoot(host) })
afterEach(async () => { await act(async () => root.unmount()); host.remove(); setShownWords(null) })
const show = async customEx => {
  useStore.setState(s => ({ S: { ...s.S, customEx } }))
  await act(async () => root.render(<MemoryRouter><Library /></MemoryRouter>))
  return host.textContent
}

it('opens with nothing of your own', async () => { expect(await show([])).toContain('exercises with animations') })
it('opens with an own exercise that has no equipment or muscle', async () => {
  expect(await show([{ id: 'cx1', n: 'Mine', bp: 'chest', custom: true }])).toContain('Mine')
  expect(await show([{ id: 'cx2', n: 'Bare', custom: true }])).toContain('Bare')
})
