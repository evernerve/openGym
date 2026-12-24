// A running workout is a card over the app, as in Strong and as DB Navigator's: pulled by its header it
// follows the finger down and shows the screen below, and let go it goes on down, or springs back.
//
// The screen below is the page the Minimize button goes to, mounted underneath for as long as the finger
// needs it: App.jsx does that for the edge swipe back, and this asks for it with the same event. Landing
// presses that button, so whatever it does besides stays in one place.
import { BACK_PREVIEW_EVENT } from './edge-swipe-back.js'
import { slides } from './slides.js'

const SLOP = 10, FLICK = 0.5, FRACTION = 0.22
const MS = 300, EASE = 'cubic-bezier(.32,.72,0,1)'

/** Whether a card let go at `dy` with speed `v` (px per ms) goes down. */
export const goesDown = (dy, v, height) => (v > FLICK ? dy > SLOP : v > -FLICK && dy > height * FRACTION)

export function installWorkoutDrag(win = window) {
  const doc = win.document
  const tell = detail => win.dispatchEvent(new win.CustomEvent(BACK_PREVIEW_EVENT, { detail }))
  let g = null, landing = false
  const onStart = e => {
    if (landing) return
    g = null
    const button = e.touches.length === 1 && slides() && e.target.closest?.('#app > .page .whdr') && !doc.querySelector('#modal-root.open')
      && doc.querySelector('#app > .page:not(.under) [data-minimize]')
    if (!button || e.target.closest('.chips')) return
    const t = e.touches[0]
    g = { button, path: button.dataset.minimize, x: t.clientX, y: t.clientY, dy: 0, lastY: t.clientY, lastT: e.timeStamp, v: 0, page: null }
    doc.addEventListener('touchmove', onMove, { passive: false })
  }
  const stop = () => { g = null; doc.removeEventListener('touchmove', onMove) }
  const onMove = e => {
    if (!g) return
    const t = e.touches[0], dy = t.clientY - g.y
    if (!g.page) {
      if (Math.abs(dy) < SLOP && Math.abs(t.clientX - g.x) < SLOP) return
      if (dy < SLOP || Math.abs(t.clientX - g.x) > dy || !e.cancelable) { stop(); return }
      doc.activeElement?.blur?.()
      g.y = t.clientY
      g.page = doc.querySelector('#app > .page:not(.under)')
      // What is scrolled past stays hidden: the card starts at the screen's own edge.
      g.page.style.setProperty('--card-top', -g.page.getBoundingClientRect().top + 'px')
      g.page.classList.add('wk-drag')
      g.page.style.transition = 'none'
      tell({ path: g.path })
    }
    if (e.timeStamp > g.lastT) { g.v = (t.clientY - g.lastY) / (e.timeStamp - g.lastT); g.lastY = t.clientY; g.lastT = e.timeStamp }
    e.preventDefault()
    g.dy = Math.max(0, t.clientY - g.y)
    g.page.style.transform = `translateY(${g.dy}px)`
    const under = doc.querySelector('#app > .page.under')
    if (under) under.style.visibility = 'visible'
  }
  const onEnd = e => {
    const d = g
    stop()
    if (!d?.page) return
    const down = e.type === 'touchend' && goesDown(d.dy, d.v, win.innerHeight)
    landing = true
    d.page.style.transition = `transform ${MS}ms ${EASE}`
    d.page.style.transform = down ? 'translateY(100vh)' : 'translateY(0)'
    setTimeout(() => {
      landing = false
      if (down && d.button.isConnected) {
        tell({ commit: d.path })
        d.button.click()
        return
      }
      d.page.classList.remove('wk-drag')
      d.page.style.transform = d.page.style.transition = ''
      d.page.style.removeProperty('--card-top')
      tell({ path: null })
    }, MS)
  }
  doc.addEventListener('touchstart', onStart, { passive: true })
  doc.addEventListener('touchend', onEnd)
  doc.addEventListener('touchcancel', onEnd)
  return () => {
    stop()
    doc.removeEventListener('touchstart', onStart)
    doc.removeEventListener('touchend', onEnd)
    doc.removeEventListener('touchcancel', onEnd)
  }
}
