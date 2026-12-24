// Which rows of a list came or went between two renders. The rows carry no ids, so they are compared
// by what they hold; two that look the same are the same to the eye too.
export interface RowChange { at: number, added: number, removed: number }

export function rowChange(before: readonly unknown[], after: readonly unknown[]): RowChange | null {
  if (before.length === after.length) return null
  const key = (v: unknown) => (typeof v === 'string' ? v : JSON.stringify(v))
  const max = Math.min(before.length, after.length)
  // A set added at the end copies the one before it, so the start decides, never the end.
  let at = 0
  while (at < max && key(before[at]) === key(after[at])) at++
  const diff = after.length - before.length
  return { at, added: Math.max(0, diff), removed: Math.max(0, -diff) }
}
