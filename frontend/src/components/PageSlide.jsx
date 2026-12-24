// A workout opens like a page pushed up from the bottom and leaves the same way down, as in Strong.
// Only one route is mounted at a time, so the screen being left stays for the slide as a picture of
// itself: a copy of its elements, inert, gone when the slide is over. Opening, it lies under the
// rising workout (index.css .page.vup); leaving, the workout's copy sinks over the screen below.
import { Component } from 'react'

const WORKOUT = '/workout'
const OUT_MS = 300, UP_MS = 380

const still = () => document.documentElement.classList.contains('reduce-motion')
  || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default class PageSlide extends Component {
  // Before React touches the screen: the only moment the old page is still whole.
  getSnapshotBeforeUpdate(prev) {
    const from = prev.path, to = this.props.path
    if (from === to || (from !== WORKOUT && to !== WORKOUT) || still()) return null
    const page = document.querySelector('#app > .page:not(.under)')
    if (!page) return null
    const down = from === WORKOUT
    const box = document.createElement('div')
    box.className = 'slide-copy' + (down ? ' down' : '')
    box.inert = true
    box.setAttribute('aria-hidden', 'true')
    const app = document.createElement('div')
    app.id = 'app'
    app.append(page.cloneNode(true))
    app.firstChild.className = 'page'
    box.append(app)
    // The tabs and the resume bar go with the screen they belong to.
    if (!down) for (const bar of document.querySelectorAll('#tabbar,.resume-bar')) box.append(bar.cloneNode(true))
    return { box, down, y: window.scrollY }
  }
  componentDidUpdate(prev, state, snap) {
    if (prev.path !== this.props.path) this.clear()
    if (!snap) return
    this.box = snap.box
    document.body.append(snap.box)
    snap.box.scrollTop = snap.y
    // A workout opens on the exercise it is at, so it may scroll while it rises.
    if (!snap.down) { document.body.classList.add('slide-up'); this.follow(); window.addEventListener('scroll', this.follow, { passive: true }) }
    this.timer = setTimeout(() => this.clear(), snap.down ? OUT_MS : UP_MS)
  }
  componentWillUnmount() { this.clear() }
  follow = () => document.documentElement.style.setProperty('--slide-y', window.scrollY + 'px')
  clear() { clearTimeout(this.timer); window.removeEventListener('scroll', this.follow); document.documentElement.style.removeProperty('--slide-y'); document.body.classList.remove('slide-up'); this.box?.remove(); this.box = null }
  render() { return null }
}
