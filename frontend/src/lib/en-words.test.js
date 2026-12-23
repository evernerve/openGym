import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { enWords, shownWords } from './en-words.ts'
import { t, tn, setShownWords, _setLangState } from './i18n-core.ts'

describe('the words English shows', () => {
  beforeEach(() => setShownWords(shownWords))
  afterEach(() => setShownWords(null))
  it('is only on where the app sets it', () => {
    setShownWords(null)
    expect(t('Routines')).toBe('Routines')
  })
  it('calls a routine a template', () => {
    expect(enWords('New routine')).toBe('New template')
    expect(enWords('Routines')).toBe('Templates')
    expect(enWords('Your weekly routine')).toBe('Your weekly plan')
    expect(enWords('Start')).toBe('Start')
  })
  it('leaves the names people gave alone, and other languages too', () => {
    expect(t('Routine removed: {0}', 'Morning routine')).toBe('Template removed: Morning routine')
    expect(tn('{0} routine', '{0} routines', 2)).toBe('2 templates')
    _setLangState('de', { Routines: 'Routinen' }, null, null, true, false)
    expect(t('Routines')).toBe('Routinen')
    _setLangState('en', {}, null, null, true, false)
  })
})
