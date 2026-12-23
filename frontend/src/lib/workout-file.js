// A workout file or text another app hands to Colossus (Android's "Open with" and "Share",
// WorkoutFilePlugin.java): `cb({ text })` or `cb({ failed: true })`. The plugin keeps one that
// arrived before the page listened, so a cold start is not lost. Resolves to a stop function.
import { MOBILE } from './mobile.js'

export async function onWorkoutFile(cb) {
  if (!MOBILE) return () => {}
  try {
    const { Capacitor, registerPlugin } = await import('@capacitor/core')
    if (Capacitor.getPlatform() !== 'android') return () => {}
    const h = await registerPlugin('WorkoutFile').addListener('open', e => cb(e || {}))
    return () => { try { h?.remove?.() } catch { /* gone already */ } }
  } catch { return () => {} }
}
