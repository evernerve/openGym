// "Superset" in an exercise's ⋯ menu (components/SupersetSheet.tsx): tick the exercises of this
// workout that belong together, wherever they stand. The ones that join come to stand right
// behind the group, in the order they had.
import { supersetUnits } from './history.ts'

const META = ['sgName', 'sgRest', 'sgGap', 'sgCircuit']
type Active = { entries: any[], cur: number }

/** The indexes of the superset `index` is in, itself included. */
export const supersetOf = (entries: any[], index: number): number[] => supersetUnits(entries).find(u => u.includes(index)) || [index]

/**
 * Makes `picked` one superset with the exercise at `index`, and lets go of who was in it before and
 * is not picked. Changes `active` and returns { indices } (new position -> old index), like the
 * moves in active-workout-order.js, or null when nothing changes.
 */
export function groupSuperset(active: Active, index: number, picked: number[]): { indices: number[] } | null {
  const { entries } = active || {}
  if (!Array.isArray(entries) || !entries[index]) return null
  const before = supersetOf(entries, index)
  const wanted = new Set([index, ...picked].filter(i => entries[i]))
  if (wanted.size === before.length && before.every(i => wanted.has(i))) return null
  const stay = before.filter(i => wanted.has(i))
  const join = entries.map((_, i) => i).filter(i => wanted.has(i) && !before.includes(i))
  const leave = before.filter(i => !wanted.has(i))
  const group = [...stay, ...join]
  const indices = supersetUnits(entries).flatMap(u => (u === before || u.includes(index)
    ? [...group, ...leave]
    : u.filter(i => !wanted.has(i))))
  const current = entries[active.cur]
  let sg = entries[index].sg
  if (!sg) {
    let n = 1
    while (entries.some(e => e.sg === 'sg-w' + n)) n++
    sg = 'sg-w' + n
  }
  // Its name, its rests and its clock sit on every member's `target`: who joins takes them over, who
  // leaves drops them (lib/superset-meta.js).
  const lead = before.map(i => entries[i].target).find(tg => tg && META.some(k => tg[k] != null)) || {}
  const alone = group.length < 2
  for (const i of [...leave, ...join, ...(alone ? group : [])]) {
    const e = entries[i], out = alone || leave.includes(i)
    if (out) delete e.sg; else e.sg = sg
    if (!e.target) continue
    for (const k of META) {
      if (!out && lead[k] != null) e.target[k] = structuredClone(lead[k])
      else delete e.target[k]
    }
    delete e.target.sg
  }
  if (!alone) entries[index].sg = sg
  const next = indices.map(i => entries[i])
  // Another superset may be down to one exercise now. A circuit may be a single one (lib/circuit.js).
  next.forEach((e, i) => {
    if (e.sg && e.sg !== next[i - 1]?.sg && e.sg !== next[i + 1]?.sg && !e.target?.sgCircuit) delete e.sg
  })
  entries.splice(0, entries.length, ...next)
  if (current) active.cur = entries.indexOf(current)
  return { indices }
}
