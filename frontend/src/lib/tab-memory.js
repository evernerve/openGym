// Each tab remembers where you were in it: settings open under Profile are still open after a look at
// Exercises. Tapping the tab you are on goes to its main page (components/TabBar.jsx).
//
// Only one page is mounted and the tabs share one browser history, so a tab keeps its own way in: the
// pages from its root to the one showing. A tab brought back takes the place of the one it replaces in
// the history, so what lies before it there belongs to another tab: Back goes by the tab's own way.
// In memory only: the app starts at its roots.
import { useEffect, useState } from 'react'
import { pathBefore } from './nav.js'
import { tourRunning } from './tour.js'

// A screen without a tab of its own lives in the tab it is opened from (Muscles from both).
const PARENT = {
  plan: 'home', workout: 'home', journal: 'history',
  measurements: 'stats', 'progress-photos': 'stats', 'structural-balance': 'stats', muscles: 'library', community: 'library',
  tools: 'profile', settings: 'profile', checkin: 'profile', trainer: 'profile', assistants: 'profile',
}
export const ROOTS = ['profile', 'history', 'home', 'library', 'stats']
// Not pages to come back to by a tab: the workout has its own bar, the others their own way in and out.
const PASSING = ['workout', 'trainer', 'checkin']

export function tabOf(pathname, state) {
  const cur = pathname.split('/')[1] || 'home'
  if (ROOTS.includes(cur)) return cur
  return cur === 'muscles' && state?.from === '/stats' ? 'stats' : PARENT[cur] || null
}

const ways = new Map()        // tab → [{ path, state }], the root first
const restored = new Set()    // history places a tab was brought back to
let last = null, returning = false
const idxNow = () => { try { return Number(globalThis.history?.state?.idx) || 0 } catch { return 0 } }

/** Every page as it arrives (App.jsx). */
export function noteTab({ pathname, state }, navType) {
  returning = false
  if (navType === 'PUSH') restored.delete(idxNow())
  const tab = tabOf(pathname, state)
  // The tour's own walk is not where you were, and its screens may exist only in its copy.
  if (tourRunning() || !tab || PASSING.includes(pathname.split('/')[1])) { last = null; return }
  const root = '/' + tab
  const way = last === tab && ways.get(tab) || [{ path: root }]
  last = tab
  const at = way.findIndex(p => p.path === pathname)
  if (at >= 0) { ways.set(tab, way.slice(0, at + 1)); return }
  // A row to point out (Settings' search) is for the first visit only.
  const { find, via, ...rest } = state || {}
  ways.set(tab, [...way, { path: pathname, state: Object.keys(rest).length ? rest : undefined }])
}

/** Where a tab opens: { path, state }. `gone(path)`: a page that is switched off by now. */
export function tabTarget(tab, gone = () => false) {
  // The tour points at a tab for its main page.
  if (tourRunning()) return { path: '/' + tab }
  const way = (ways.get(tab) || []).filter(p => !gone(p.path))
  return way.at(-1) || { path: '/' + tab }
}

/** Said right before the tab bar replaces the page, so the page may take up what it kept (useKept). */
export function comeBack(tab, target) {
  if (tourRunning()) return
  restored.add(idxNow())
  returning = true
  last = tab
  const way = ways.get(tab) || []
  ways.set(tab, way.slice(0, way.findIndex(p => p.path === target.path) + 1))
}

const below = () => {
  if (!restored.has(idxNow())) return null
  const way = ways.get(last)
  return way && way.length > 1 ? way.at(-2) : null
}
/** The page Back goes to, null when nothing is known before this one. */
export const backPath = () => below()?.path || pathBefore()
export const canGoBack = () => !!below() || idxNow() > 0
/** Goes there with the router's navigate; false when there is nowhere to go. */
export function goBack(nav) {
  const to = below()
  if (to && to.path !== pathBefore()) nav(to.path, { replace: true, state: to.state })
  else if (idxNow() > 0) nav(-1)
  else return false
  return true
}

/** useState that a tab brought back finds as it was left: a search, a filter, a range. */
const kept = new Map()
export function useKept(key, init) {
  const [v, set] = useState(() => (returning && kept.has(key) ? kept.get(key) : typeof init === 'function' ? init() : init))
  useEffect(() => { kept.set(key, v) }, [key, v])
  return [v, set]
}

export function forgetTabs() { ways.clear(); restored.clear(); kept.clear(); last = null; returning = false }
