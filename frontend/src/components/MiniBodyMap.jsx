import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import BodyMap, { useBodyPaths } from './BodyMap.jsx'
import { INERT, MUSCLES, levelsOf, loadOfRoutine } from '../lib/muscles.ts'
import { regionLevel } from '../lib/body-geometry-level.js'

// A thumbnail of what one or more routines hit, for list rows (Plan's routines, the Workout tab).
// Decoration beside the name: the row itself is the button, so the map is hidden from screen
// readers and takes no taps. Nothing at all for a routine that hits nothing yet.
//
// Drawn once as a small picture and kept. As live shapes each map is some 230 paths, and a page
// with one per routine had the phone draw all of them again on every tab change.

const ROW = 46, GAP = 2                            // the row height and gap of .bodymap.bm-mini
const PICS = new Map()                             // look, body and levels -> a drawn canvas
const PICS_MAX = 80
const CLASSES = ['bm-sil', 'bm-m l0', 'bm-m l1', 'bm-m l2', 'bm-m l3', 'bm-m l4']

// Canvas colours come from the same rules as the shapes: one empty path per class, read back.
const readColours = el => [...el.querySelectorAll('path')].map(p => getComputedStyle(p).fill)
const box = v => v.vb.split(/[\s,]+/).map(Number)

/** The canvas for these levels, drawn on first use; null where this engine cannot. */
function picture(g, body, levels, colours, line, dpr, H) {
  const key = [body, dpr, H, line, ...colours, ...MUSCLES.map(m => levels[m] || 0)].join('|')
  const had = PICS.get(key)
  if (had) return had
  const views = [g.front, g.back].map(v => ({ v, b: box(v) }))
  const widths = views.map(({ b }) => H * b[2] / b[3])
  const c = document.createElement('canvas')
  c.width = Math.ceil((widths[0] + GAP + widths[1]) * dpr)
  c.height = Math.ceil(H * dpr)
  // Kept in main memory: a picture this small is cheaper to copy than to hand to the GPU as shapes.
  const x = c.getContext?.('2d', { willReadFrequently: true })
  if (!x || typeof Path2D !== 'function') return null
  views.forEach(({ v, b }, i) => {
    const k = H * dpr / b[3]
    x.setTransform(k, 0, 0, k, (i ? widths[0] + GAP : 0) * dpr - b[0] * k, -b[1] * k)
    x.lineJoin = 'round'; x.lineWidth = 3; x.strokeStyle = line
    const draw = (slug, colour) => { for (const d of v.p[slug] || []) { const p = new Path2D(d); x.fillStyle = colour; x.fill(p); x.stroke(p) } }
    for (const slug of INERT) draw(slug, colours[0])
    for (const slug of MUSCLES) draw(slug, colours[1 + regionLevel(levels, slug, v)])
  })
  if (PICS.size >= PICS_MAX) PICS.delete(PICS.keys().next().value)
  PICS.set(key, c)
  return c
}

// A theme or accent change rewrites attributes on <html>; the maps on screen are drawn again.
const watchers = new Set()
let observer = null
function onLook(fn) {
  watchers.add(fn)
  if (!observer && typeof MutationObserver === 'function') {
    observer = new MutationObserver(() => { for (const f of watchers) f() })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'style', 'class'] })
  }
  return () => { watchers.delete(fn); if (!watchers.size) { observer?.disconnect(); observer = null } }
}

const canDraw = () => typeof Path2D === 'function' && typeof HTMLCanvasElement === 'function'

/** The map as a picture `height` px high (`.bodymap.bm-mini` colours). */
export function BodyPicture({ load, body = 'male', height = ROW }) {
  const paths = useBodyPaths()
  const canvas = useRef(null), probe = useRef(null)
  const [failed, setFailed] = useState(false)
  const levels = useMemo(() => levelsOf(load), [load])
  const g = paths && (paths[body] || paths.male)
  useLayoutEffect(() => {
    if (!g || failed) return
    let last = null
    const paint = () => {
      const el = canvas.current, svg = probe.current
      if (!el || !svg) return
      const pic = picture(g, body, levels, readColours(svg), getComputedStyle(svg.querySelector('path')).stroke, Math.min(3, window.devicePixelRatio || 1), height)
      if (!pic) { setFailed(true); return }
      if (pic === last) return
      last = pic
      el.width = pic.width; el.height = pic.height
      el.style.width = pic.width / pic.height * height + 'px'
      el.getContext('2d', { willReadFrequently: true }).drawImage(pic, 0, 0)
    }
    paint()
    return onLook(paint)
  }, [g, body, levels, failed, height])
  if (failed || !canDraw()) return <BodyMap className="bm-mini" load={load} body={body} />
  return <div className="bodymap bm-mini">
    {g ? <canvas ref={canvas} className="bm-pic" style={{ height }} /> : <div className="bm-ph" style={{ height }} />}
    <svg ref={probe} className="bm-v bm-probe" width="0" height="0">{CLASSES.map(c => <path key={c} className={c} />)}</svg>
  </div>
}

export default function MiniBodyMap({ routines, body, tour }) {
  // Callers build the list afresh on every render, so the load is keyed on the routines in it.
  const load = useMemo(() => loadOfRoutine({ ex: routines.flatMap(r => r?.ex || []) }), routines.concat(Array(8).fill(null)).slice(0, 8)) // eslint-disable-line react-hooks/exhaustive-deps
  if (!Object.values(load).some(v => v > 0)) return null
  return <span className="bm-mini-wrap" aria-hidden="true" data-tour={tour}>
    <BodyPicture load={load} body={body} />
  </span>
}
