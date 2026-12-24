import { describe, expect, it } from 'vitest'
import { LINE, arrangeMenu, arrangeSections, isMenuCustom, menuOff, menuOrder, menuRows, setMenuLayout } from './menu-layout.ts'

const items = Object.fromEntries(menuOrder({}, 'set').filter(x => x !== LINE).map(id => [id, { id }]))
const ids = (rows: any[]) => rows.map(r => r.id)

describe('the menus of a workout', () => {
  it('starts with what kind of set it is, and leaves copying to the swipe', () => {
    const { top, more } = arrangeMenu({}, 'set', items)
    expect(ids(top)).toEqual(['warmup', 'fail', 'drop', 'effort', 'rest'])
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

describe('any other option menu', () => {
  const row = (id: string, more: any = {}) => ({ id, label: id.toUpperCase(), ...more })
  const menu = (own = true) => [
    { items: [row('a'), own && row('b'), row('c')] },
    { more: [{ items: [row('d'), { label: 'Cancel', danger: true }] }] },
    { items: [{ label: 'Delete', danger: true }] },
  ] as any[]
  const labels = (sections: any[]) => sections.map(g => (g.more ? ['more', ...g.more[0].items.map((x: any) => x.label)] : g.items.map((x: any) => x.label)))

  it('is left alone until it is changed, and never offers what deletes', () => {
    expect(arrangeSections({}, 'past', menu())).toEqual(menu())
    expect(menuRows(menu()).map(r => r.id + (r.fold ? '*' : ''))).toEqual(['a', 'b', 'c', 'd*'])
  })
  it('follows the order and the switches, and keeps deleting last', () => {
    const S: any = {}
    setMenuLayout(S, 'past', { order: ['d', 'c', LINE, 'a', 'b'], off: ['b'] }, menuRows(menu()))
    expect(labels(arrangeSections(S, 'past', menu()))).toEqual([['D', 'C'], ['more', 'A', 'Cancel'], ['Delete']])
  })
  it('keeps the place of a row it does not have right now', () => {
    const S: any = {}
    setMenuLayout(S, 'past', { order: ['b', 'a', 'c', LINE, 'd'] }, menuRows(menu()))
    setMenuLayout(S, 'past', { order: ['c', 'a', LINE, 'd'] }, menuRows(menu(false)))
    expect(menuOrder(S, 'past', menuRows(menu()))).toEqual(['b', 'c', 'a', LINE, 'd'])
  })
  it('shows a row it had not when it was changed on its own side of the line', () => {
    const S: any = {}
    setMenuLayout(S, 'past', { order: ['c', 'a', LINE, 'd'] }, menuRows(menu(false)))
    expect(menuOrder(S, 'past', menuRows(menu()))).toEqual(['c', 'a', 'b', LINE, 'd'])
  })
})
