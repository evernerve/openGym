// The Colossus mark: the head of the statue, a helmet under a crown of five rays, on the 512 grid
// of the app icon. The one source for it: scripts/app-icons.mjs draws every icon file from it,
// components/BrandLogo.jsx and lib/card-draw.js draw it in the app. Plain data, no imports.

const r1 = n => Math.round(n * 10) / 10
const CX = 256, CY = 262, R = 106

const RAYS = [-64, -32, 0, 32, 64].map(deg => {
  const a = deg * Math.PI / 180
  return [[-15, -122], [0, -184], [15, -122]]
    .map(([x, y]) => [r1(CX + x * Math.cos(a) - y * Math.sin(a)), r1(CY + x * Math.sin(a) + y * Math.cos(a))])
})
// Clockwise from the right end of the dome: the cheek, the slit, the visor, and back up.
const FACE = [[362, 344], [318, 418], [282, 418], [282, 314], [334, 280], [334, 250], [178, 250], [178, 280], [230, 314], [230, 418], [194, 418], [150, 344]]
const DOME = Array.from({ length: 65 }, (_, i) => {
  const a = Math.PI + i * Math.PI / 64
  return [r1(CX + R * Math.cos(a)), r1(CY + R * Math.sin(a))]
})

/** The mark as polygons, for what can only fill straight edges. */
export const MARK_POLYS = [...RAYS, [...DOME, ...FACE]]

const line = p => p.map(q => q.join(',')).join('L')
/** The same as SVG path data, its dome a true arc. */
export const MARK_PATH = RAYS.map(p => `M${line(p)}z`).join('')
  + `M${CX - R},${CY}a${R},${R} 0 0 1 ${2 * R},0L${line(FACE)}z`

/** The mark's own box in that grid: x, y, width, height. */
export const MARK_BOX = [90, 78, 332, 340]
export const MARK_BLUE = '#1f8fff'
export const MARK_INK = '#0b1220'
