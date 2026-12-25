// What the layout options do, shown on made-up screens (components/LayoutOptions.jsx). They use the
// app's own class names, so index.css draws them exactly as it draws the real ones; nothing in them
// can be tapped or is read out.
import { t, exerciseNameClass, exerciseNameFor } from '../lib/i18n.js'
import { exOr } from '../lib/exercises.ts'
import { Thumb } from './Media.jsx'
import HistoryCard from './HistoryCard.jsx'
import Icon from './Icon.jsx'

const BENCH = '0025', INCLINE = '0047'
const Frame = ({ children }) => <div className="look-pv" inert aria-hidden="true"><div className="look-pv-in">{children}</div></div>
const Row = ({ icon, tint, title }) => <div className="lrow">
  <span className="lrow-i" style={{ '--tint': `var(--${tint})` }}><Icon name={icon} /></span>
  <span className="lrow-m"><span className="lrow-t">{title}</span></span><Icon name="chevron" className="lrow-c" />
</div>
const Pick = ({ id }) => <div className="item"><Thumb ex={exOr(id)} /><span className="grow"><span className={'tt ' + exerciseNameClass(exOr(id))}>{exerciseNameFor(exOr(id))}</span></span></div>

export const AppPreview = () => <Frame>
  <div className="card"><div className="muted small">{t('Workouts')}</div><div className="big">24</div></div>
  <div className="sect"><div className="sect-b"><Row icon="history" tint="blue" title={t('History')} /><Row icon="trophy" tint="orange" title={t('Records')} /></div></div>
  <div className="list pick-list"><Pick id={BENCH} /><Pick id={INCLINE} /></div>
</Frame>

const Cell = ({ cls, v, plain }) => <div className={'stp ' + cls + (plain ? ' plain' : '')}>
  {!plain && <button tabIndex={-1}><Icon name="minus" /></button>}
  <span className="val"><span className="num">{v}</span></span>
  {!plain && <button tabIndex={-1}><Icon name="plus" /></button>}
</div>

function Exercise({ id, look, dense, pic, plain, sets }) {
  const ex = exOr(id), still = pic === 'small' || pic === 'large'
  return <section className="wl-unit">
    <div className="row between exhd" style={{ marginBottom: 8 }}>
      {still && <span className={'wthumb' + (dense ? ' dense' : '') + (pic === 'large' ? ' large' : '')}><Thumb ex={ex} /></span>}
      <div className={exerciseNameClass(ex)} style={{ flex: 1, minWidth: 0, fontSize: 'var(--fs-body)', fontWeight: 600 }}>{exerciseNameFor(ex)}</div>
      <span className="iconbtn"><Icon name="more" /></span>
    </div>
    {look.last && !plain && <div className="refline small dim">{t('Last time') + ': ' + sets.map(s => s.last).join(', ')}</div>}
    <div className="card wk-sets" style={{ marginTop: dense ? 0 : 12, marginBottom: 0 }}>
      {sets.map((s, i) => <div key={i}>
        <div className={'setrow' + (s.done ? ' done' : '')}>
          <span className="n">{i + 1}</span>
          {plain && look.last && <span className="lastv">{s.last}</span>}
          <Cell cls="w" v={s.w} plain={plain} /><Cell cls="r" v={s.r} plain={plain} />
          <span className={'chk' + (s.done ? ' on' : '')}>{s.done && <Icon name="check" />}</span>
        </div>
        {look.plates && i === 0 && <div className="plateline"><Icon name="plate" /><span>{t('{0} per side', s.plates)}</span></div>}
        {look.rest && <div className="setrest-idle"><span>2:00</span></div>}
      </div>)}
    </div>
  </section>
}

export const WorkoutPreview = ({ look, dense, pic, plain }) => <Frame>
  {look.bar && <div className="wprog"><i style={{ width: '33%' }} /></div>}
  <div className={'workout-list' + (dense ? ' dense' : '')}>
    <Exercise id={BENCH} look={look} dense={dense} pic={pic} plain={plain} sets={[{ w: 60, r: 8, last: '57.5 × 8', done: true, plates: '20' }, { w: 60, r: 8, last: '57.5 × 7' }]} />
    <Exercise id={INCLINE} look={look} dense={dense} pic={pic} plain={plain} sets={[{ w: 40, r: 10, last: '40 × 9', plates: '10' }]} />
  </div>
</Frame>

const DONE = { id: 'preview', d: '2026-01-15', start: 1, end: 3900001, entries: [
  { id: BENCH, sets: [{ w: 60, r: 8, done: true }, { w: 60, r: 8, done: true }] },
  { id: INCLINE, sets: [{ w: 40, r: 10, done: true }] },
] }
export const HistoryPreview = () => <Frame><HistoryCard w={DONE} onOpen={() => {}} onMenu={() => {}} /></Frame>
