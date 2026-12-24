// A finger held on a row (the same hold as lib/use-list-reorder.js: HOLD_MS, within SLOP px) runs
// `onHold({ pointerId, x, y })`. The tap the release would fire is dropped; scrolling and short taps stay as they were.
// `skip` is a selector for controls inside the row that keep their own press.
import { useCallback, useEffect, useRef } from 'react'
import { HOLD_MS, SLOP } from './use-list-reorder.js'
import { vibrate } from './sound.js'

// What a hold opened lies under the finger that is still down, so letting go would tap whatever is
// there now: an option of the menu, not the row that was held. That one tap is dropped, wherever on
// the page it lands, and the phone's long-press menu with it. A new press counts as always.
const AFTER_UP = 400
let dropping = null
export function dropReleaseTap() {
  dropping?.()
  let timer = null
  const eat = e => { e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'click') end() }
  const up = () => { clearTimeout(timer); timer = setTimeout(end, AFTER_UP) }
  const on = [['click', eat], ['contextmenu', eat], ['pointerup', up], ['pointercancel', up], ['pointerdown', () => end()]]
  function end() {
    clearTimeout(timer)
    for (const [type, fn] of on) window.removeEventListener(type, fn, true)
    dropping = null
  }
  for (const [type, fn] of on) window.addEventListener(type, fn, true)
  dropping = end
}

// `drag`: the held finger goes on to drag something. A touch scroll can only be stopped by a listener
// that was there when the finger came down, so the row gets one of its own (`ref`).
export function useHold(onHold, skip = '', { drag = false } = {}) {
  const wait = useRef(null)
  const swallow = useRef(0)
  const cancel = () => { if (wait.current) { clearTimeout(wait.current.timer); wait.current = null } }
  useEffect(() => cancel, [])
  const off = useRef(null)
  const ref = useCallback(el => {
    off.current?.()
    off.current = null
    if (!el) return
    const stop = e => { if (Date.now() < swallow.current && e.cancelable) e.preventDefault() }
    el.addEventListener('touchmove', stop, { passive: false })
    off.current = () => el.removeEventListener('touchmove', stop)
  }, [])
  if (!onHold) return {}
  return {
    ...(drag ? { ref } : {}),
    onPointerDown: e => {
      cancel()
      swallow.current = 0
      if ((e.button != null && e.button !== 0) || (skip && e.target?.closest?.(skip))) return
      const h = { pointerId: e.pointerId, x: e.clientX, y: e.clientY }
      h.timer = setTimeout(() => {
        wait.current = null
        swallow.current = Date.now() + 60000   // until the next press: the finger may stay down
        dropReleaseTap()
        vibrate(12)
        onHold({ pointerId: h.pointerId, x: h.x, y: h.y })
      }, HOLD_MS)
      wait.current = h
    },
    onPointerMove: e => {
      const h = wait.current
      if (h && Math.hypot(e.clientX - h.x, e.clientY - h.y) > SLOP) cancel()
    },
    onPointerUp: () => { cancel(); if (swallow.current) swallow.current = Date.now() + 400 },
    onPointerCancel: cancel,
    // A long press must not open the phone's text selection or picture menu.
    onContextMenu: e => { if (wait.current) e.preventDefault() },
  }
}
