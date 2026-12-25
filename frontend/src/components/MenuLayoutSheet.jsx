// Which rows an option menu shows, and in what order (lib/menu-layout.ts).
// The line is a row of the list like the others: drag it, and what is below it folds under More.
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { t } from '../lib/i18n.js'
import { LINE, isMenuCustom, menuOff, menuOrder, setMenuLayout } from '../lib/menu-layout.ts'
import { useListReorder } from '../lib/use-list-reorder.js'
import Icon from './Icon.jsx'
import { Button, Switch } from './ui.jsx'

const LABELS = {
  set: () => ({
    warmup: t('Warm-up set'), fail: t('Failure'), drop: t('Drop set'), effort: t('How hard it felt'),
    rest: t('Rest after this set'), note: t('Note'), film: t('Film this set'), burst: t('Rest-pause burst'),
    tempo: t('Tempo'), tag: t('Colour tag'), copy: t('Copy this set'),
  }),
  ex: () => ({
    note: t('Add note'), warmup: t('Add warm-up set'), rest: t('Rest timer'), swap: t('Swap exercise'),
    pairNext: t('Superset'), settings: t('Exercise settings'), history: t('History'), coach: t('Ask the Coach'),
    keepWarmups: t('Keep these warm-ups'), plates: t('Plate loading'), info: t('How to do it'), youtube: t('Watch on YouTube'),
    routine: t('Update routine'), up: t('Move up'), down: t('Move down'),
    current: t('Set current'), film: t('Film a set'), optional: t('Optional exercise'), noProg: t('Don’t count for progression'),
  }),
}

export function MenuLayout({ kind, rows = [], close }) {
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const order = menuOrder(S, kind, rows), off = menuOff(S, kind)
  const labels = LABELS[kind]?.() || Object.fromEntries(rows.map(x => [x.id, x.label]))
  const move = (from, to) => {
    if (to < 0 || to >= order.length) return
    const next = [...order]
    next.splice(to, 0, ...next.splice(from, 1))
    update(s => { setMenuLayout(s, kind, { order: next }, rows) })
  }
  const r = useListReorder(order.length, move)
  return <>
    <h3>{t('Customize')}</h3>
    <div className="muted small" style={{ marginBottom: 10 }}>{t('Drag to change the order. What is below “More” is folded away, and what you switch off is gone from the menu.')}</div>
    <div className="sect-b lay-list menu-lay" ref={r.listRef}>
      {order.map((id, i) => {
        const line = id === LINE, name = line ? t('More') : labels[id]
        return <div key={id} data-reorder-row data-reorder-key={id} style={r.rowStyle(i)} {...r.press(i)}
          className={'lay-row' + (line ? ' lay-line' : off.includes(id) ? ' off' : '') + (r.held(i) ? ' held' : '')}>
          <div className="lay-top">
            <button type="button" className="lay-grip" aria-label={t('Move {0}', name)} title={t('Drag to reorder')} {...r.handle(i)}><Icon name="grip" /></button>
            <span className="lay-name">{name}</span>
            <span className="lay-move">
              <button type="button" className="vh" aria-label={t('Move {0} up', name)} disabled={i === 0} onClick={() => move(i, i - 1)}><Icon name="chevronUp" /></button>
              <button type="button" className="vh" aria-label={t('Move {0} down', name)} disabled={i === order.length - 1} onClick={() => move(i, i + 1)}><Icon name="chevronDown" /></button>
            </span>
            {line ? <Icon name="chevronDown" /> : <Switch checked={!off.includes(id)} aria-label={name}
              onChange={v => update(s => { setMenuLayout(s, kind, { off: v ? off.filter(x => x !== id) : [...off, id] }, rows) })} />}
          </div>
        </div>
      })}
    </div>
    <div style={{ height: 14 }} />
    <Button variant="primary" onClick={close}>{t('Done')}</Button>
    {isMenuCustom(S, kind) && <><div style={{ height: 8 }} /><Button onClick={() => update(s => { setMenuLayout(s, kind, null) })}>{t('Reset')}</Button></>}
  </>
}

export const menuLayoutSheet = (kind, rows) => useUI.getState().openSheet(close => <MenuLayout kind={kind} rows={rows} close={close} />)
