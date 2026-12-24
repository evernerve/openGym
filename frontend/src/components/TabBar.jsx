import { useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { t } from '../lib/i18n.js'
import Icon from './Icon.jsx'
import { useConnectionTrouble } from './SyncBanner.jsx'
import { retapTab } from '../lib/scroll-top.js'
import { comeBack, tabOf, tabTarget } from '../lib/tab-memory.js'
import { isOn } from '../lib/modules.js'

// Module scope, not TabBar's render body. Declared inside it, `Tab` was a new function on every
// render, so React saw a different component type each time and threw the button away and built a
// fresh one — on a bar that is fixed on screen, and once a second for the whole of a rest. The
// state it took with it is the DOM node itself: focus, the :active tint, any in-flight transition.
function Tab({ active, icon, label, onClick, dot, tour, ...rest }) {
  return (
    <button className={active ? 'on' : ''} onClick={onClick} data-tour={tour} aria-label={dot ? label + ', ' + t('Connection problem') : undefined} {...rest}>
      <span className="tab-ic"><Icon name={icon} />{dot && <span className="tab-dot" aria-hidden="true" />}</span><span>{label}</span>
    </button>
  )
}

// How long a press on Workout is held before it opens the picker instead (#930).
export const START_HOLD_MS = 450

// The pages of a module that can be switched off while its tab still remembers them.
const MODULE_OF = { '/community': 'community', '/measurements': 'body', '/progress-photos': 'body' }

/** Five tabs: Profile, History, Workout, Exercises, Stats. Workout is /home, where the app opens. */
export default function TabBar({ onPick }) {
  const nav = useNavigate()
  const hold = useRef(null)
  const loc = useLocation()
  const S = useStore(s => s.S)
  const user = useStore(s => s.user)
  const isGuest = useStore(s => s.isGuest())
  // With the connection banner switched off, a sync problem shows as a dot on Profile, the tab
  // Settings lives under (#369, #330).
  const trouble = useConnectionTrouble()
  if (!user && !isGuest) return null
  const here = tabOf(loc.pathname, loc.state)
  const on = k => here === k
  const gone = path => !!MODULE_OF[path] && !isOn(S, MODULE_OF[path])

  // Root tabs are peers, not another level to unwind with Android Back. A tab opens on the page it
  // was left on (lib/tab-memory.js). The one you are on goes to its main page, and from there to
  // the top of it (lib/scroll-top.js).
  const switchTab = tab => {
    const root = '/' + tab
    if (!on(tab)) {
      const to = tabTarget(tab, gone)
      comeBack(tab, to)
      nav(to.path, { replace: true, state: to.state })
    } else if (loc.pathname !== root || loc.search) nav(root, { replace: true })
    else retapTab(root)
  }
  // Read by App.jsx: the page comes back scrolled to where it was.
  const back = tab => (on(tab) ? undefined : tabTarget(tab, gone).path)
  const toWorkout = () => {
    // The press was held: the picker is open already, and this click is its release.
    if (hold.current === 'fired') { hold.current = null; return }
    switchTab('home')
  }
  // A long press on Workout opens the start picker (#930). Only with no workout running.
  const holdStart = () => {
    if (S.active || !onPick) return
    clearTimeout(hold.current)
    hold.current = setTimeout(() => {
      hold.current = 'fired'
      try { navigator.vibrate?.(10) } catch { /* no vibration here */ }
      onPick()
    }, START_HOLD_MS)
  }
  const holdEnd = () => { if (hold.current !== 'fired') { clearTimeout(hold.current); hold.current = null } }

  return (
    <nav id="tabbar">
      <Tab active={on('profile')} data-to={back('profile')} icon="person" label={t('Profile')} dot={trouble} onClick={() => switchTab('profile')} tour="tab-profile" />
      <Tab active={on('history')} data-to={back('history')} icon="history" label={t('History')} onClick={() => switchTab('history')} tour="tab-history" />
      <Tab active={on('home')} data-to={back('home')} icon="plus" label={t('Workout')} onClick={toWorkout} tour="tab-workout"
        onPointerDown={holdStart} onPointerUp={holdEnd} onPointerLeave={holdEnd} onPointerCancel={holdEnd}
        onContextMenu={e => { if (!S.active && onPick) e.preventDefault() }} />
      <Tab active={on('library')} data-to={back('library')} icon="dumbbell" label={t('Exercises')} onClick={() => switchTab('library')} tour="tab-library" />
      <Tab active={on('stats')} data-to={back('stats')} icon="chart" label={t('Stats')} onClick={() => switchTab('stats')} tour="tab-stats" />
    </nav>
  )
}
