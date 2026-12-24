// The moment a workout is finished, celebrated the way Strong does it: three stars land one after the
// other over the summary while stars and paper rain down the screen. With less motion the stars simply
// stand there. Nothing here can be touched, and the rain takes itself off the page when it is down.
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { slides } from '../lib/slides.js'

const STAR = 'M12 2.2l2.95 6.2 6.8.87-5 4.7 1.27 6.73L12 17.4 5.98 20.7l1.27-6.73-5-4.7 6.8-.87z'
const PIECES = 46
const COLORS = ['var(--yellow)', 'var(--acc)', 'var(--green)', 'var(--pink)', 'var(--orange)', 'var(--purple)']
export const RAIN_MS = 5200

const Star = props => <svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true" {...props}><path d={STAR} /></svg>

const between = (a, b) => a + Math.random() * (b - a)
const piece = i => ({
  star: i % 3 === 0,
  style: {
    left: between(0, 100) + '%', color: COLORS[i % COLORS.length], '--size': between(8, 15) + 'px',
    '--drift': between(-70, 70) + 'px', '--turn': between(-720, 720) + 'deg',
    animationDuration: between(2, 3.2) + 's', animationDelay: between(0.25, 1.3) + 's',
  },
})

export default function FinishParty({ live }) {
  const [moving] = useState(() => !!live && slides())
  const [rain, setRain] = useState(() => (moving ? Array.from({ length: PIECES }, (_, i) => piece(i)) : null))
  useEffect(() => {
    if (!moving) return
    const done = setTimeout(() => setRain(null), RAIN_MS)
    return () => clearTimeout(done)
  }, [moving])
  return <>
    <div className={'fin-stars' + (moving ? ' go' : '')} aria-hidden="true"><Star /><Star /><Star /></div>
    {rain && createPortal(<div className="fin-rain" aria-hidden="true">
      {rain.map((p, i) => (p.star ? <Star key={i} style={p.style} /> : <i key={i} style={p.style} />))}
    </div>, document.body)}
  </>
}
