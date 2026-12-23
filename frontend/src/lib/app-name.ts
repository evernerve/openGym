// This app is Colossus, a private version of openGym. The texts and their translations are shared
// with openGym, so the name is swapped as a text is shown and never in the keys.
export const APP_NAME = 'Colossus'
// Its own folder in Documents: openGym clears old copies out of Documents/openGym, and two apps
// must not tidy up after each other.
export const BACKUP_DIR = APP_NAME

// Texts about openGym itself keep its name: who made it, the store and watch versions, its
// community and donation pages, its licensed drawings, and what another app calls it.
const ABOUT_OPENGYM = /App Store|Google Play|Play Store|opengym\.ch|GitHub|Discord|Garmin|Zepp|Apple Watch|Watch app|Wear OS|watch|wrist|openNutrition|sister|Support openGym|openGym is free|openGym animation|openGym green|normal openGym|Duarte/

/** `v`, the text to show, with this app's name in it; `key` is the English source string. */
export function withAppName(v: string, key: string): string {
  if (!v.includes('openGym') || ABOUT_OPENGYM.test(key)) return v
  return v
    .replace(/\b([dD])['’]openGym/g, (_, d: string) => (d === 'D' ? 'De ' : 'de ') + APP_NAME)   // fr, ca
    .replace(/\b([qQ]u)['’]openGym/g, (_, q: string) => q + 'e ' + APP_NAME)                    // fr
    .replace(/openGym/g, APP_NAME)
}
