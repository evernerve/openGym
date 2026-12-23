// What every shared picture of openGym has in common: the two formats, the light and dark looks
// and the logo in the corner. Pure drawing, no DOM: the workout card (lib/workout-card.js, after a
// workout and in History) and Your year (lib/wrapped-cards.js) both paint with it, and
// lib/share-image.js gets the picture out of the app. No exercise picture or clip is ever drawn
// on a card (the licence keeps those inside the app, NOTICE.md).

import { APP_NAME } from './app-name.ts'
import { MARK_BLUE, MARK_BOX, MARK_POLYS } from './brand-mark.js'
import { inkIn } from './accent.js'

// 9:16 for Stories and Reels, 1:1 for a feed or a chat.
export const FORMATS = { story: { width: 1080, height: 1920 }, square: { width: 1080, height: 1080 } }
export const FORMAT_IDS = Object.keys(FORMATS)
export const STYLE_IDS = ['dark', 'light']

/**
 * The colours of a card, the app's own (index.css) in a fixed light or dark look, whatever the
 * app shows right now. `acc` is the accent, as a hex or rgb colour; on light paper a bright accent
 * is too faint to read as text, so text in the accent (`accText`) is the accent darkened there.
 */
// "#rgb", "#rrggbb", "rgb(…)" or "rgba(…)" as [r, g, b, a]; null for anything else.
export function parseColor(value) {
  const s = String(value || '').trim()
  let m = s.match(/^#([0-9a-f]{3,8})$/i)
  if (m) {
    let h = m[1]
    if (h.length === 3 || h.length === 4) h = [...h].map(c => c + c).join('')
    if (h.length !== 6 && h.length !== 8) return null
    const n = i => parseInt(h.slice(i, i + 2), 16)
    return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1]
  }
  m = s.match(/^rgba?\(([^)]+)\)$/i)
  if (!m) return null
  const parts = m[1].split(/[\s,/]+/).filter(Boolean).map(p => (p.endsWith('%') ? parseFloat(p) / 100 : parseFloat(p)))
  if (parts.length < 3 || parts.some(Number.isNaN)) return null
  return [parts[0], parts[1], parts[2], parts.length > 3 ? parts[3] : 1]
}
// CSS color-mix(in srgb, a p%, b): p of `a` over the rest of `b`, as an rgb() string. A canvas
// is handed plain rgb, so the card does not depend on how a WebView parses color-mix().
export function mixColor(a, b, p) {
  const x = parseColor(a)
  const y = parseColor(b)
  if (!x || !y) return x ? a : b
  const ch = i => Math.round(x[i] * p + y[i] * (1 - p))
  return `rgb(${ch(0)}, ${ch(1)}, ${ch(2)})`
}

// The accent as words on a light card: the accent darkened by 38 %, as before, while that reads at
// 4.5:1 on the card's page and tiles; a lighter accent (the brand's #a3e635, a yellow, a pastel of
// the user's own) keeps going down its own hue until it does (lib/accent.js inkIn, 1.4.5).
export function accTextOnLight(a) {
  const mixed = mixColor(a, '#000000', 0.62)
  if (contrast(mixed, '#f2f2f7') >= 4.5 && contrast(mixed, '#ffffff') >= 4.5) return mixed
  const p = parseColor(a)
  const hex = p ? '#' + p.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join('') : null
  return hex ? inkIn(hex, 'light') : mixed
}

export function cardPalette(style, acc = BRAND.green) {
  const light = style === 'light'
  const a = parseColor(acc) ? acc : BRAND.green
  return light
    ? { bg: '#f2f2f7', surface: '#ffffff', tile: '#f2f2f7', label: '#000000', label2: '#6c6c70', acc: a, accText: accTextOnLight(a), sep: '#e5e5ea', light: true }
    : { bg: '#000000', surface: '#1c1c1e', tile: '#2c2c2e', label: '#ffffff', label2: '#98989f', acc: a, accText: a, sep: '#38383a', light: false }
}

export const MARK_ASPECT = MARK_BOX[2] / MARK_BOX[3]
export const BRAND = { green: '#a3e635', blue: MARK_BLUE, ink: '#0c0e12', light: '#eef1f6', dark: '#12151b' }

/** The logo mark (lib/brand-mark.js), `h` high, its left edge at x, centred on y. */
export function drawMark(ctx, x, y, h, color = BRAND.blue) {
  const [bx, by, , bh] = MARK_BOX
  const s = h / bh
  ctx.save()
  ctx.translate(x - bx * s, y - h / 2 - by * s)
  ctx.scale(s, s)
  ctx.fillStyle = color
  for (const p of MARK_POLYS) {
    ctx.beginPath()
    p.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)))
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()
}

// WCAG contrast between two colours, 1 to 21.
function contrast(a, b) {
  const L = (c) => {
    const [r, g, bl] = (parseColor(c) || [0, 0, 0]).map((v) => {
      const x = v / 255
      return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [hi, lo] = [L(a), L(b)].sort((p, q) => q - p)
  return (hi + 0.05) / (lo + 0.05)
}

/**
 * On a coloured card where the brand blue can't be seen (a blue or purple one), the logo sits on
 * its own dark badge. White and pale grey paper keep the official light logo, as in assets/logo.
 */
export function brandNeedsBadge(bg) {
  const c = parseColor(bg || '#000') || [0, 0, 0]
  const [mx, mn] = [Math.max(c[0], c[1], c[2]), Math.min(c[0], c[1], c[2])]
  const sat = mx ? (mx - mn) / mx : 0
  return sat > 0.2 && contrast(BRAND.blue, bg) < 2.2
}

/**
 * The footer every card ends with: the mark and the app's name. `y` is the text's baseline.
 * Drawn left to right whatever the language: it is a logo, and a logo does not mirror.
 */
// `badge`: the lockup on its dark badge whatever the paper, for a card that has no paper of its
// own: a photo behind it, or a see-through PNG laid over one later (TestFlight 11-08: the logo
// on a photo read as see-through). The badge is solid BRAND.ink, never a tint.
export function drawBrand(ctx, { x, y, colors, family, size = 40, badge: forceBadge = false }) {
  const markH = size * 1.2
  const badge = forceBadge || !colors.bg || brandNeedsBadge(colors.bg)
  const onDark = badge || !colors.light
  ctx.direction = 'ltr'
  ctx.textAlign = 'left'
  ctx.font = `700 ${size}px ${family}`
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${(-size * 0.036).toFixed(2)}px`
  const textW = ctx.measureText(APP_NAME).width
  const markW = markH * MARK_ASPECT + size * 0.24
  let lx = x
  if (badge) {
    const padX = size * 0.5, padY = size * 0.28
    ctx.fillStyle = BRAND.ink
    roundRect(ctx, x, y - size * 0.36 - markH / 2 - padY, markW + textW + padX * 2, markH + padY * 2, (markH + padY * 2) / 2)
    ctx.fill()
    lx = x + padX
  }
  drawMark(ctx, lx, y - size * 0.36, markH)
  ctx.fillStyle = onDark ? BRAND.light : BRAND.dark
  ctx.fillText(APP_NAME, lx + markW, y)
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'
}

/** The box the lockup's badge covers for a baseline at `y` and type `size` (as drawBrand draws
 *  it), so layouts can keep everything else clear of it. Its width is an estimate (no canvas). */
export function brandBadgeBox(x, y, size = 40) {
  const markH = size * 1.2, padY = size * 0.28
  const top = y - size * 0.36 - markH / 2 - padY
  return { x, y: top, w: markH * MARK_ASPECT + size * 0.24 + size * 4.3 + size, h: markH + padY * 2 }
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2))
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}

