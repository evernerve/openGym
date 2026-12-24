/* How a page arrives, like Settings on the iPhone: going one level deeper (a settings page from
   Settings) slides it in from the right, going back up slides the parent in from the left. A tab
   comes from the side it has in the bar, and any other page goes by where it lies in the history.
   Only a fresh load is simply there. Read at mount, from the path it replaces. */
import { ROOTS, tabOf } from './tab-memory.js'

export function pageMotion(from, to, navType) {
  if (!from || from === to) return 'none'
  // A workout rises over the screen it was opened from, and sinks off the one below, which is
  // simply there (components/PageSlide.jsx).
  if (to === '/workout') return 'up'
  if (from === '/workout') return 'none'
  const deeper = to.startsWith(from.endsWith('/') ? from : from + '/')
  const upper = from.startsWith(to.endsWith('/') ? to : to + '/')
  if (deeper && navType !== 'POP') return 'push'
  if (upper) return 'pop'
  const a = ROOTS.indexOf(tabOf(from)), b = ROOTS.indexOf(tabOf(to))
  if (a >= 0 && b >= 0 && a !== b) return b > a ? 'next' : 'prev'
  if (ROOTS.includes(to.slice(1))) return 'pop'
  return navType === 'POP' ? 'pop' : 'push'
}
