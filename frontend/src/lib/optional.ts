// An exercise marked optional in its template or in the workout: done when there is time, and not
// missed when it is left out. The mark sits with the plan (`optional: true` on the routine's exercise,
// which becomes the workout entry's `target`); without it an exercise is a must.
export const isOptional = (entry: any): boolean => entry?.target?.optional === true

/** Marks exercise `idx` of the running workout, and its place in the template it came from. Drafts. */
export function setOptional(S: any, idx: number, on: boolean): void {
  const entry = S.active?.entries?.[idx]
  if (!entry) return
  const mark = (x: any) => { if (on) x.optional = true; else delete x.optional }
  entry.target = { ...(entry.target || {}) }
  mark(entry.target)
  const slots = (entry.rid && (S.routines || []).find((r: any) => r?.id === entry.rid)?.ex || []).filter((x: any) => x?.id === entry.id)
  // An exercise the template holds twice: the first in the workout is the first in the template.
  const nth = S.active.entries.slice(0, idx).filter((e: any) => e?.id === entry.id && e.rid === entry.rid).length
  const slot = slots[Math.min(nth, slots.length - 1)]
  if (slot) mark(slot)
}
