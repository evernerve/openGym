import { describe, expect, it } from 'vitest'
import { LOOK_DEFAULT, lookAttrs, lookOf, setLook } from './look.ts'

describe('the layout options', () => {
  it('start with the defaults and keep only what was changed', () => {
    const S: any = {}
    expect(lookOf(S)).toEqual(LOOK_DEFAULT)
    setLook(S, 'corners', 'round')
    setLook(S, 'boxes', false)
    expect(S.look).toEqual({ corners: 'round', boxes: false })
    expect(lookOf(S)).toEqual({ ...LOOK_DEFAULT, corners: 'round', boxes: false })
    expect(lookAttrs(S)['data-corners']).toBe('round')
    expect(lookAttrs(S)['data-boxes']).toBe('off')
  })
  it('ignore a value they do not know', () => {
    expect(lookOf({ look: { corners: 'wavy', bar: 'yes', other: 1 } })).toEqual(LOOK_DEFAULT)
    expect(lookOf({ look: 'x' })).toEqual(LOOK_DEFAULT)
  })
  it('leave Compact without a picture when animations are hidden, until it is chosen', () => {
    expect(lookOf({ gifSize: 'off' }).pic).toBe('off')
    expect(lookOf({ gifSize: 'off', look: { pic: 'large' } }).pic).toBe('large')
  })
})
