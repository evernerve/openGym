import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { BEEP, BEEP_MOMENTS, DEFAULT_SOUND, RECORDINGS, isRestRecording, momentSound, recordingOf, recordingsFor, setMomentSound } from './recordings.ts'

const dir = new URL('../../public/sounds/', import.meta.url)
const file = name => readFileSync(new URL(name, dir))

describe('the recorded sounds', () => {
  it('are exactly the files shipped, each with its source and licence written down', () => {
    const files = readdirSync(dir).filter(f => f.endsWith('.wav')).sort()
    expect(files).toEqual(RECORDINGS.map(r => r.id + '.wav').sort())
    const sources = file('SOURCES.md').toString()
    for (const r of RECORDINGS) {
      const line = sources.split('\n').find(l => l.startsWith(`| \`${r.id}.wav\``))
      expect(line, r.id).toMatch(/freesound\.org.*\| (CC0|CC BY 4\.0) \|$/)
      // a licence that wants the author named: Settings shows it
      expect(!!r.credit, r.id).toBe(line.includes('CC BY'))
    }
  })

  it('are in the one format the locked phone can read too, and as long as they say', () => {
    for (const r of RECORDINGS) {
      const b = file(r.id + '.wav')
      expect(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 12), r.id).toBe('RIFFWAVE')
      const fmt = b.indexOf('fmt ')
      expect([b.readUInt16LE(fmt + 8), b.readUInt16LE(fmt + 10), b.readUInt32LE(fmt + 12), b.readUInt16LE(fmt + 22)], r.id).toEqual([1, 1, 22050, 16])
      const data = b.indexOf('data')
      expect(Math.abs(b.readUInt32LE(data + 4) / 44100 - r.sec), r.id).toBeLessThan(0.06)
    }
  })

  it('have a default and a unique name for every moment', () => {
    for (const m of ['count', 'rest', 'done', 'finish']) {
      expect(recordingOf(DEFAULT_SOUND[m])?.moment).toBe(m)
      const names = recordingsFor(m).map(r => r.name)
      expect(new Set(names).size).toBe(names.length)
    }
    expect(isRestRecording('rest-ship-bell')).toBe(true)
    expect(isRestRecording('done-clack')).toBe(false)
  })
})

describe('the sound picked for a moment', () => {
  it('is the default until one is picked, and again for one this version does not know', () => {
    for (const m of BEEP_MOMENTS) expect(momentSound({}, m)).toBe(DEFAULT_SOUND[m])
    expect(momentSound(undefined, 'done')).toBe('done-happy-chime')
    expect(momentSound({ doneSound: 'done-from-the-future' }, 'done')).toBe('done-happy-chime')
    expect(momentSound({ doneSound: 'finish-tada' }, 'done')).toBe('done-happy-chime')
  })

  it('is stored per moment', () => {
    const s = {}
    setMomentSound(s, 'count', 'count-clave')
    setMomentSound(s, 'finish', BEEP)
    expect([momentSound(s, 'count'), momentSound(s, 'done'), momentSound(s, 'finish')]).toEqual(['count-clave', 'done-happy-chime', BEEP])
  })
})
