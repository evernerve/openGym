// Rows that open and close their own space, as in Strong: an added set (or exercise) pushes what is
// below it down, a removed one lets it slide up. Put inside a list, it watches `rows`, which stand for
// the list's children marked data-slide, one each. Heights are read only when their number changed.
import { Component } from 'react'
import { rowChange } from '../lib/row-change.ts'
import { slides } from '../lib/slides.js'

const TIMING = { duration: 260, easing: 'cubic-bezier(.32,.72,0,1)' }
const drawn = list => [...(list?.children || [])].filter(el => el.hasAttribute('data-slide'))

export default class SlideRows extends Component {
  getSnapshotBeforeUpdate(prev) {
    if (prev.rows.length === this.props.rows.length || !slides()) return null
    return drawn(this.props.of.current).map(el => el.offsetHeight)
  }
  componentDidUpdate(prev, state, heights) {
    const change = heights && rowChange(prev.rows, this.props.rows)
    if (!change) return
    const rows = drawn(this.props.of.current)
    for (const el of rows.slice(change.at, change.at + change.added)) {
      el.animate([{ height: '0px', overflow: 'hidden' }, { height: el.offsetHeight + 'px', overflow: 'hidden' }], TIMING)
    }
    const gone = heights.slice(change.at, change.at + change.removed).reduce((a, h) => a + h, 0)
    const below = rows[change.at] || rows[rows.length - 1]?.nextElementSibling
    // A row that was swiped away has closed its space already: nothing is left to close.
    if (gone > 0 && below) {
      const own = parseFloat(getComputedStyle(below).marginTop) || 0
      below.animate([{ marginTop: own + gone + 'px' }, { marginTop: own + 'px' }], TIMING)
    }
  }
  render() { return null }
}
