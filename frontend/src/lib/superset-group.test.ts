import { describe, expect, it } from 'vitest'
import { groupSuperset, supersetOf } from './superset-group.ts'

const session = (spec: string, cur = 0): any => ({ cur, entries: spec.split(' ').map(x => { const [id, sg] = x.split(':'); return { id, target: {}, ...(sg ? { sg } : {}) } }) })
const read = (a: any) => a.entries.map((e: any) => e.id + (e.sg ? ':' + e.sg : '')).join(' ')

describe('groupSuperset', () => {
  it('joins exercises that do not stand next to each other, behind the one it was asked on', () => {
    const a = session('a b c d', 3)
    expect(groupSuperset(a, 0, [0, 2])).toEqual({ indices: [0, 2, 1, 3] })
    expect(read(a)).toBe('a:sg-w1 c:sg-w1 b d')
    expect(a.entries[a.cur].id).toBe('d')
  })
  it('takes one from before it too, and three at once', () => {
    const a = session('a b c d', 2)
    groupSuperset(a, 2, [0, 3])
    expect(read(a)).toBe('b c:sg-w1 a:sg-w1 d:sg-w1')
    expect(a.entries[a.cur].id).toBe('c')
  })
  it('adds to a superset and takes out of it, under the same id, with its name and rest', () => {
    const a = session('a:x b:x c', 0)
    a.entries.slice(0, 2).forEach((e: any) => { e.target = { sgName: 'Arms', sgRest: 90 } })
    groupSuperset(a, 0, [2])
    expect(read(a)).toBe('a:x c:x b')
    expect(a.entries[1].target).toEqual({ sgName: 'Arms', sgRest: 90 })
    expect(a.entries[2].target).toEqual({})
  })
  it('undoes a superset when nothing else is picked', () => {
    const a = session('a:x b:x c:x')
    groupSuperset(a, 1, [])
    expect(read(a)).toBe('b a c')
    expect(supersetOf(a.entries, 0)).toEqual([0])
  })
  it('leaves no superset of one behind where it took a member from', () => {
    const a = session('a b:x c:x d:y e:y')
    groupSuperset(a, 0, [1])
    expect(read(a)).toBe('a:sg-w1 b:sg-w1 c d:y e:y')
  })
  it('does not reuse an id, and keeps a circuit of one exercise', () => {
    const a = session('a b c:sg-w1')
    a.entries[2].target.sgCircuit = { type: 'emom' }
    groupSuperset(a, 0, [1])
    expect(read(a)).toBe('a:sg-w2 b:sg-w2 c:sg-w1')
  })
  it('changes nothing when the ticks are as they were', () => {
    const a = session('a:x b:x')
    expect(groupSuperset(a, 0, [0, 1])).toBe(null)
  })
})
