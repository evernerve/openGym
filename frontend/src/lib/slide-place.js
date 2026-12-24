// The workout page rises over the screen it was opened from (components/PageSlide.jsx), and opens on
// the exercise it is at. Both happen at once: the scroll is worked out from where things are, which
// while the page is still on its way up is a screen too low, and what is scrolled past has to stay
// hidden above the page from the very frame the scroll lands in.

/** How far the rising page is scrolled, for the clip that hides what is above it (index.css viewup). */
export const followSlide = () => document.documentElement.style.setProperty('--slide-y', window.scrollY + 'px')

/** Runs `place` (measuring, scrolling) with the page where it will end up, then lets it go on rising. */
export function placeUnderSlide(place) {
  const page = document.querySelector?.('#app > .page.vup')
  const rise = page?.getAnimations?.().find(a => a.animationName === 'viewup')
  if (!rise || rise.playState === 'finished') { place(); return }
  const at = rise.currentTime
  rise.currentTime = rise.effect.getComputedTiming().endTime
  try { place() } finally { rise.currentTime = at || 0 }
  followSlide()
}
