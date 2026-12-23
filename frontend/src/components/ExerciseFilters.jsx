// The filters and the order of the exercise lists (the "Add exercise" page, the Exercises tab), out
// of the way until asked for: two plain icons open them, and only what is chosen shows on the page.
import { useState } from 'react'
import { useUI } from '../store/useUI.js'
import { togglePick } from '../lib/exercises.ts'
import { capFirst } from '../lib/format.ts'
import { t } from '../lib/i18n.js'
import { nameIn } from '../lib/a11y-name.js'
import { menuSheet } from '../sheets.jsx'
import { pickSort } from '../lib/exercise-sort.ts'
import Icon from './Icon.jsx'
import { Button } from './ui.jsx'

// `parts`: [{ value, label, icon }], one choice; '' is all of them. Left out where the page has its
// own. `facetsFor(picks)` gives the types and equipment those picks leave, so no choice is a dead
// end. Every tap filters the list behind at once; Done only closes.
function ExerciseFilters({ close, picks, parts, facetsFor, onChange }) {
  const [p, setP] = useState(picks)
  const { catOpts, catOn, eqOpts, eqOn } = facetsFor(p)
  const set = patch => { const next = { ...p, ...patch }; setP(next); onChange(next) }
  const any = !!p.bp || catOn.length > 0 || eqOn.length > 0
  return <div className="lib-fsheet">
    <h3>{t('Filters')}</h3>
    {parts && <>
      <h4 className="sec">{t('Body part')}</h4>
      <div className="chips wrap" data-filter="part">
        {parts.map(o => <button type="button" key={o.value} className={'chip nocap' + (p.bp === o.value ? ' on' : '')} aria-pressed={p.bp === o.value} onClick={() => set({ bp: o.value })}>{o.icon}{o.label}</button>)}
      </div>
    </>}
    {catOpts.length > 1 && <>
      <h4 className="sec">{t('Exercise type')}</h4>
      <div className="chips wrap" data-filter="type">
        <button type="button" className={'chip nocap' + (!catOn.length ? ' on' : '')} aria-pressed={!catOn.length} onClick={() => set({ cat: [] })}>{t('Any type')}</button>
        {catOpts.map(x => <button type="button" key={x} className={'chip' + (catOn.includes(x) ? ' on' : '')} aria-pressed={catOn.includes(x)} aria-label={nameIn(t('Exercise type'), t(x))} onClick={() => set({ cat: togglePick(p.cat, x) })}>{capFirst(t(x))}</button>)}
      </div>
    </>}
    {eqOpts.length > 1 && <>
      <h4 className="sec">{t('Equipment')}</h4>
      <div className="chips wrap" data-filter="equipment">
        <button type="button" className={'chip nocap' + (!eqOn.length ? ' on' : '')} aria-pressed={!eqOn.length} onClick={() => set({ eq: [] })}>{t('Any equipment')}</button>
        {eqOpts.map(x => <button type="button" key={x} className={'chip' + (eqOn.includes(x) ? ' on' : '')} aria-pressed={eqOn.includes(x)} onClick={() => set({ eq: togglePick(p.eq, x) })}>{capFirst(t(x))}</button>)}
      </div>
    </>}
    <div style={{ height: 16 }} />
    <Button variant="primary" onClick={close}>{t('Done')}</Button>
    {any && <Button variant="ghost" className="dim" style={{ marginTop: 6 }} onClick={() => set({ bp: '', cat: [], eq: [] })}>{t('Clear filters')}</Button>}
  </div>
}
export const exerciseFiltersSheet = props => useUI.getState().openSheet(close => <ExerciseFilters {...props} close={close} />)

const NAMES = { name: () => t('Name'), freq: () => t('Frequency'), last: () => t('Last performed') }
const WAY = {
  name: d => (d ? t('Z to A') : t('A to Z')),
  freq: d => (d ? t('Most often first') : t('Least often first')),
  last: d => (d ? t('Newest first') : t('Oldest first')),
}
/** Name, Frequency, Last performed; the arrow says which way, and a second tap turns it round. */
export const exerciseSortSheet = (sort, onChange) => menuSheet({
  title: t('Sort'),
  items: Object.keys(NAMES).map(by => ({
    label: NAMES[by](), on: sort.by === by,
    icon: (sort.by === by ? sort.desc : by !== 'name') ? 'arrowDown' : 'arrowUp',
    sub: WAY[by](sort.by === by ? sort.desc : by !== 'name'),
    onClick: () => onChange(pickSort(sort, by)),
  })),
})
export const sortName = sort => `${NAMES[sort.by]()}, ${WAY[sort.by](sort.desc)}`

/** The two icons. A dot on one says it is not as it came. */
export function ListTools({ filters, sorted, sort, onFilter, onSort }) {
  return <>
    <button type="button" className={'iconbtn bare' + (filters ? ' dot' : '')} data-list-filter aria-haspopup="dialog" title={t('Filters')}
      aria-label={t('Filters') + (filters ? ` (${filters})` : '')} onClick={onFilter}><Icon name="slider" /></button>
    <button type="button" className={'iconbtn bare' + (sorted ? ' dot' : '')} data-list-sort aria-haspopup="dialog" title={t('Sort')}
      aria-label={t('Sort') + ': ' + sortName(sort)} onClick={onSort}><Icon name="sortLines" /></button>
  </>
}
