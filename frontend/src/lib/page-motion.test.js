import { expect, it } from 'vitest'
import { pageMotion } from './page-motion.js'

it('slides a settings page in from the right and its parent back in from the left', () => {
  expect(pageMotion('/settings', '/settings/workout', 'PUSH')).toBe('push')
  expect(pageMotion('/settings/workout', '/settings', 'POP')).toBe('pop')
})

it('brings a tab from the side it has in the bar', () => {
  expect(pageMotion('/history', '/library', 'PUSH')).toBe('next')
  expect(pageMotion('/stats', '/home', 'PUSH')).toBe('prev')
  expect(pageMotion('/settings/workout', '/history', 'PUSH')).toBe('next')   // from inside another tab
  expect(pageMotion('/history', '/settings/workout', 'POP')).toBe('prev')
})

it('slides any other page by where it lies in the history, and a fresh load not at all', () => {
  expect(pageMotion(null, '/settings', 'POP')).toBe('none')
  expect(pageMotion('/profile', '/settings', 'PUSH')).toBe('push')
  expect(pageMotion('/settings', '/profile', 'PUSH')).toBe('pop')
  expect(pageMotion('/settings/workout', '/settings/data', 'PUSH')).toBe('push')
  expect(pageMotion('/settings/account', '/settings', 'PUSH')).toBe('pop')
})

// Settings → Reminders on Android in the light theme (Discord, 1.4.3): the page that slid in kept
// its slide's background and edge shadow for as long as it stayed open, a shadowed box inset by
// #app's padding and only as tall as its rows. The page itself keeps its class (`vpush`) after
// the slide, so whatever only belongs to the slide lives in the keyframes, which end with it.
it('a page that slid in keeps no background or shadow once the slide is over', async () => {
  const { readFileSync } = await import('node:fs')
  const { resolve } = await import('node:path')
  const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const rules = [...css.matchAll(/([^{}]*\.page\.v(?:push|pop)[^{}]*)\{([^{}]*)\}/g)]
  expect(rules.length).toBeGreaterThan(0)
  for (const [, selector, body] of rules) {
    expect(body, selector.trim()).not.toMatch(/(^|;)\s*(background|box-shadow)/)
  }
  // Not even while it slides (TestFlight 1.4.4 build 45): the page sits inside #app's side padding,
  // so a background or shadow on it showed as an inset box for the length of the slide.
  for (const name of ['viewpush', 'viewpush-rtl']) {
    const frames = css.match(new RegExp('@keyframes ' + name + '\\{(.*?\\})\\}'))?.[1] || ''
    expect(frames, name).toMatch(/transform/)
    expect(frames, name).not.toMatch(/box-shadow|background/)
  }
})

it('a workout rises over any screen, and leaves the one below in place', () => {
  expect(pageMotion('/home', '/workout', 'PUSH')).toBe('up')
  expect(pageMotion('/workout', '/history', 'POP')).toBe('none')
  expect(pageMotion(null, '/workout', 'POP')).toBe('none')
})
