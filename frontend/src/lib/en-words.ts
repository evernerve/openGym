// The words English shows for the texts in the code. The source strings are the keys of every
// language pack and are shared with openGym, so a word renamed for this app is swapped as a text is
// shown and never in the keys. Other languages keep their own word for it.
//
// Only the text itself: names and numbers are filled in afterwards, so a routine somebody called
// "Morning routine" keeps its name.
import { withAppName } from './app-name.ts'

const cache = new Map<string, string>()
export function enWords(s: string): string {
  let v = cache.get(s)
  if (v === undefined) {
    v = !/routine/i.test(s) ? s
      : s.replace(/weekly routine/g, 'weekly plan').replace(/Routine/g, 'Template').replace(/routine/g, 'template')
    cache.set(s, v)
  }
  return v
}

/** What the app shows for a text: this app's name in every language, its own words in English. */
export const shownWords = (text: string, key: string, english: boolean): string =>
  withAppName(english ? enWords(text) : text, key)
