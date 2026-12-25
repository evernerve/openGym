// The order of the set menu and of the exercise's ⋯ menu in a workout, which each person can
// change (components/MenuLayoutSheet.jsx): what is above the line shows at once, what is below it
// folds under More, and what is switched off is not in the menu. Remove is always there, last.
// Every other option menu (History, Exercises, Plan, the workout's own, ...) can be changed the same way
// from the gear in its corner. Its rows are not listed here: the menu says what it has (menuRows), and
// what it does not have today keeps its place for when it does.
// Saved as S.menuLayout = { set: { order, off }, ex: { order, off }, ... }; nothing saved = the defaults.
export const LINE = '|'
export type MenuKind = string
export interface MenuRow { id: string, label: string, fold: boolean }

const DEFAULTS: Record<string, { order: string[], off: string[] }> = {
  // Copying is a swipe to the right, so the menu leaves it out until it is switched on.
  set: { order: ['warmup', 'fail', 'drop', 'effort', 'rest', LINE, 'note', 'film', 'burst', 'tempo', 'tag', 'copy'], off: ['copy'] },
  ex: { order: ['note', 'warmup', 'rest', 'swap', 'pairNext', 'settings', LINE, 'history', 'coach', 'keepWarmups', 'plates', 'info', 'youtube', 'routine', 'up', 'down', 'current', 'film', 'optional', 'noProg'], off: [] },
}

const list = (v: any): string[] | null => (Array.isArray(v) ? v.filter((x: any) => typeof x === 'string') : null)

/** The menus of a workout, whose rows are listed above. */
export const isWorkoutMenu = (kind: MenuKind) => Object.hasOwn(DEFAULTS, kind)

const baseOrder = (rows: MenuRow[]) => [...rows.filter(r => !r.fold), { id: LINE }, ...rows.filter(r => r.fold)].map(r => r.id)

/** Every row of a menu in the person's order, the line among them. A row that is new since they changed it goes last, or in another menu to its own side of the line. */
export function menuOrder(S: any, kind: MenuKind, rows: MenuRow[] = []): string[] {
  const all = DEFAULTS[kind]?.order || baseOrder(rows)
  const saved = list(S?.menuLayout?.[kind]?.order)
  if (!saved) return [...all]
  const kept = [...new Set(saved.filter(x => all.includes(x)))]
  if (!kept.includes(LINE)) kept.push(LINE)
  const fresh = all.filter(x => !kept.includes(x))
  if (isWorkoutMenu(kind)) return [...kept, ...fresh]
  const cut = kept.indexOf(LINE), above = all.indexOf(LINE)
  return [...kept.slice(0, cut), ...fresh.filter(x => all.indexOf(x) < above), ...kept.slice(cut), ...fresh.filter(x => all.indexOf(x) > above)]
}

export const menuOff = (S: any, kind: MenuKind): string[] => list(S?.menuLayout?.[kind]?.off) || DEFAULTS[kind]?.off || []

export const isMenuCustom = (S: any, kind: MenuKind) => !!S?.menuLayout?.[kind]

/** `shown` in its new order, with the rows the menu does not have today left where they were. */
function keepAway(saved: string[] | null, shown: string[]): string[] {
  const here = new Set(shown), queue = [...shown]
  const out = (saved || []).flatMap(id => (here.has(id) ? queue.splice(0, 1) : [id]))
  return [...out, ...queue]
}

/** Save one change to a menu, keeping the other half as it stands. */
export function setMenuLayout(S: any, kind: MenuKind, change: { order?: string[], off?: string[] } | null, rows: MenuRow[] = []) {
  const next = { ...(S.menuLayout || {}) }
  if (change) {
    const order = change.order || menuOrder(S, kind, rows)
    next[kind] = { off: [...menuOff(S, kind)], ...change, order: isWorkoutMenu(kind) ? order : keepAway(list(S.menuLayout?.[kind]?.order), order) }
  }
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

type Section = { title?: string, items?: any[], more?: Section[], label?: string }
const flat = (sections: Section[], fold = false): any[] => (sections || []).flatMap(g => (g.more ? flat(g.more, true) : (g.items || []).filter(Boolean).map(it => ({ it, fold }))))

/** What a menu lets people arrange: all but what deletes or cancels something, which stays put. */
export const menuRows = (sections: Section[]): MenuRow[] =>
  flat(sections).filter(({ it }) => it.id && !it.danger).map(({ it, fold }) => ({ id: it.id, label: it.label, fold }))

/** A menu's sections in the person's order; untouched while they changed nothing. */
export function arrangeSections(S: any, kind: MenuKind, sections: Section[]): Section[] {
  if (!isMenuCustom(S, kind)) return sections
  const all = flat(sections), byId = Object.fromEntries(all.filter(({ it }) => it.id && !it.danger).map(({ it }) => [it.id, it]))
  const off = menuOff(S, kind), order = menuOrder(S, kind, menuRows(sections)), cut = order.indexOf(LINE)
  const pick = (ids: string[]) => ids.filter(id => !off.includes(id)).map(id => byId[id]).filter(Boolean)
  const fixed = (fold: boolean) => all.filter(x => x.fold === fold && (x.it.danger || !x.it.id)).map(x => x.it)
  return [{ items: pick(order.slice(0, cut)) }, { more: [{ items: [...pick(order.slice(cut + 1)), ...fixed(true)] }] }, { items: fixed(false) }]
}
