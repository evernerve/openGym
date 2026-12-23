import { describe, expect, it } from 'vitest'
import { LINE, arrangeMenu, isMenuCustom, menuOff, menuOrder, setMenuLayout } from './menu-layout.ts'

const items = Object.fromEntries(menuOrder({}, 'set').filter(x => x !== LINE).map(id => [id, { id }]))
const ids = (rows: any[]) => rows.map(r => r.id)

describe('the menus of a workout', () => {
  it('starts with what kind of set it is, and leaves copying to the swipe', () => {
    const { top, more } = arrangeMenu({}, 'set', items)
    expect(ids(top)).toEqual(['warmup', 'drop', 'fail', 'effort', 'rest'])
    expect(ids(more)).not.toContain('copy')
    expect(ids(arrangeMenu({}, 'set', items, { keep: ['copy'] }).more)).toContain('copy')
  })
  it('shows a note the set already has, wherever it stands or switched off', () => {
    const S: any = {}
    setMenuLayout(S, 'set', { off: ['note'] })
    expect(ids(arrangeMenu(S, 'set', items).more)).not.toContain('note')
    expect(ids(arrangeMenu(S, 'set', items, { pin: ['note'] }).top)).toContain('note')
  })
  it('follows a moved row, a moved line and a switched-off row', () => {
    const S: any = {}
    setMenuLayout(S, 'set', { order: ['copy', 'drop', LINE, 'warmup'], off: ['tempo'] })
    const { top, more } = arrangeMenu(S, 'set', items)
    expect(ids(top)).toEqual(['copy', 'drop'])
    expect(ids(more)[0]).toBe('warmup')
    expect(ids(more)).not.toContain('tempo')
    expect(ids(more)).toContain('rest')   // not in the saved order: last, never lost
    expect(isMenuCustom(S, 'ex')).toBe(false)
  })
  it('goes back to the defaults, and survives a broken copy', () => {
    const S: any = { menuLayout: { set: { order: 'x', off: 3 } } }
    expect(menuOrder(S, 'set')).toEqual(menuOrder({}, 'set'))
    expect(menuOff(S, 'set')).toEqual(['copy'])
    setMenuLayout(S, 'set', null)
    expect(isMenuCustom(S, 'set')).toBe(false)
  })
})
