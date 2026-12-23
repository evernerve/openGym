// The order of the set menu and of the exercise's ⋯ menu in a workout, which each person can
// change (components/MenuLayoutSheet.jsx): what is above the line shows at once, what is below it
// folds under More, and what is switched off is not in the menu. Remove is always there, last.
// Saved as S.menuLayout = { set: { order, off }, ex: { order, off } }; nothing saved = the defaults.
export const LINE = '|'
export type MenuKind = 'set' | 'ex'

const DEFAULTS: Record<MenuKind, { order: string[], off: string[] }> = {
  // Copying is a swipe to the right, so the menu leaves it out until it is switched on.
  set: { order: ['warmup', 'drop', 'fail', 'effort', 'rest', LINE, 'note', 'film', 'burst', 'tempo', 'tag', 'copy'], off: ['copy'] },
  ex: { order: ['note', 'warmup', 'rest', 'swap', 'pairNext', 'settings', LINE, 'history', 'coach', 'keepWarmups', 'plates', 'info', 'youtube', 'routine', 'pairPrev', 'up', 'down', 'current', 'film', 'noProg'], off: [] },
}

const list = (v: any): string[] | null => (Array.isArray(v) ? v.filter((x: any) => typeof x === 'string') : null)

/** Every row of a menu in the person's order, the line among them. A row that is new since they changed it goes last. */
export function menuOrder(S: any, kind: MenuKind): string[] {
  const all = DEFAULTS[kind].order
  const saved = list(S?.menuLayout?.[kind]?.order)
  if (!saved) return [...all]
  const kept = [...new Set(saved.filter(x => all.includes(x)))]
  if (!kept.includes(LINE)) kept.push(LINE)
  return [...kept, ...all.filter(x => !kept.includes(x))]
}

export const menuOff = (S: any, kind: MenuKind): string[] => list(S?.menuLayout?.[kind]?.off) || DEFAULTS[kind].off

export const isMenuCustom = (S: any, kind: MenuKind) => !!S?.menuLayout?.[kind]

/** Save one change to a menu, keeping the other half as it stands. */
export function setMenuLayout(S: any, kind: MenuKind, change: { order?: string[], off?: string[] } | null) {
  const next = { ...(S.menuLayout || {}) }
  if (change) next[kind] = { order: menuOrder(S, kind), off: [...menuOff(S, kind)], ...change }
  else delete next[kind]
  S.menuLayout = next
}

/**
 * The rows to draw. `items` has a row, a list of rows or nothing for each id. `pin` lists ids whose
 * row holds something of this set already (a note, a video): those show at once wherever they stand.
 * `keep` lists ids the defaults may not leave out (Copy, with swiping turned off).
 */
export function arrangeMenu(S: any, kind: MenuKind, items: Record<string, any>, { pin = [], keep = [] }: { pin?: string[], keep?: string[] } = {}) {
  const off = isMenuCustom(S, kind) ? menuOff(S, kind) : menuOff(S, kind).filter(id => !keep.includes(id))
  const top: any[] = [], more: any[] = [], pinned: any[] = []
  let below = false
  for (const id of menuOrder(S, kind)) {
    if (id === LINE) { below = true; continue }
    const rows = [items[id]].flat().filter(Boolean)
    if (below && pin.includes(id)) pinned.push(...rows)
    else if (!off.includes(id)) (below ? more : top).push(...rows)
  }
  return { top: [...top, ...pinned], more }
}
