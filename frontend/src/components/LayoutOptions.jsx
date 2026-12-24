// The layout options (lib/look.ts): a page of Settings, and a sheet over a workout, where every change
// shows behind it at once.
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { t } from '../lib/i18n.js'
import { lookOf, setLook } from '../lib/look.ts'
import { AppPreview, HistoryPreview, WorkoutPreview } from './LayoutPreview.jsx'
import { Button, Row, Section, Segmented, Switch } from './ui.jsx'

export default function LayoutOptions({ workoutFirst = false }) {
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const look = lookOf(S)
  const set = k => v => update(s => { setLook(s, k, v) })
  const sw = (k, icon, tint, title, off) => <Row icon={icon} iconTint={'var(--' + tint + ')'} title={title} subtitle={off || undefined} className={off ? 'dis' : ''}><Switch disabled={!!off} checked={look[k]} onChange={set(k)} /></Row>
  const pick = (k, icon, tint, title, options, off) => <Row icon={icon} iconTint={'var(--' + tint + ')'} title={title} subtitle={off || undefined} className={off ? 'dis' : ''}>
    <Segmented className="seg-inline" value={look[k]} onChange={set(k)} options={options.map(([value, label]) => ({ value, label }))} /></Row>
  // The layout the preview shows is the one in use: the switch above it changes both.
  const now = S.active?.workoutView || S.workoutView
  const view = ['list', 'compact'].includes(now) ? now : 'cards', dense = view === 'compact'
  const inCompact = dense ? '' : t('Only in Compact'), inBoxes = dense ? t('Only in List and Cards') : ''
  const app = <div key="app" className="look-sec"><AppPreview /><Section footer={t('Without boxes, everything sits on the page itself.')}>
    {sw('bigTitle', 'note', 'blue', t('Large titles'))}
    {sw('reach', 'arrowDown', 'green', t('Pull down to reach the top'))}
    {sw('boxes', 'layout', 'blue', t('Boxes around cards'))}
    {sw('lines', 'minus', 'grey', t('Lines between sections'))}
    {pick('corners', 'expand', 'purple', t('Corners'), [['square', t('Square')], ['soft', t('Soft')], ['round', t('Round')]])}
    {pick('space', 'list', 'indigo', t('Spacing'), [['tight', t('Tight')], ['normal', t('Normal')], ['roomy', t('Roomy')]])}
    {sw('listPics', 'image', 'teal', t('Pictures in exercise lists'))}
    {sw('roundPics', 'image', 'teal', t('Round pictures'))}
  </Section></div>
  const workout = <div key="workout" className="look-sec">
    <h2 className="sect-t">{t('Workout')}</h2>
    <div role="group" aria-label={t('Layout')} style={{ marginBottom: 10 }}>
      <Segmented value={view} onChange={v => update(s => { s.workoutView = v; if (s.active) delete s.active.workoutView })}
        options={[{ value: 'cards', label: t('Cards') }, { value: 'list', label: t('List') }, { value: 'compact', label: t('Compact') }]} />
    </div>
    <WorkoutPreview look={look} dense={dense} /><Section>
    {sw('wkBoxes', 'layout', 'blue', t('Boxes around exercises'), inBoxes)}
    {pick('pic', 'image', 'teal', t('Picture by the name'), [['off', t('Off')], ['small', t('Small')], ['large', t('Large')]], inCompact)}
    {sw('nameColor', 'palette', 'purple', t('Exercise names in color'))}
    {sw('last', 'history', 'orange', t('Last time'), inCompact)}
    {sw('plates', 'plate', 'grey', t('Plates under the sets'))}
    {sw('rest', 'timer', 'orange', t('Rest between the sets'), inCompact)}
    {sw('greenSets', 'checkCircle', 'green', t('Green finished sets'), inCompact)}
    {sw('bar', 'gauge', 'blue', t('Progress bar'))}
  </Section></div>
  return <>
    {workoutFirst ? [workout, app] : [app, workout]}
    <div className="look-sec"><h2 className="sect-t">{t('History')}</h2><HistoryPreview /><Section>
      {sw('histStats', 'clock', 'blue', t('Duration, weight and records'))}
      {sw('histEx', 'dumbbell', 'teal', t('Exercises and best sets'))}
    </Section></div>
    {S.look && <Button variant="ghost" onClick={() => update(s => { delete s.look })}>{t('Reset')}</Button>}
  </>
}

export const layoutOptionsSheet = () => useUI.getState().openSheet(close => <>
  <div className="row between" style={{ marginBottom: 12 }}>
    <h3 style={{ margin: 0 }}>{t('Layout options')}</h3>
    <Button size="sm" variant="ghost" onClick={close}>{t('Done')}</Button>
  </div>
  <LayoutOptions workoutFirst />
</>)
