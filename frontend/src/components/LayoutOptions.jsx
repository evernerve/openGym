// The layout options (lib/look.ts): a page of Settings, and a sheet over a workout, where every change
// shows behind it at once.
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { t } from '../lib/i18n.js'
import { lookOf, setLook } from '../lib/look.ts'
import { workoutControls } from '../lib/workout-controls.js'
import { AppPreview, HistoryPreview, WorkoutPreview } from './LayoutPreview.jsx'
import { Button, Row, Section, Segmented, Switch } from './ui.jsx'

export default function LayoutOptions({ workoutFirst = false }) {
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const look = lookOf(S)
  const set = k => v => update(s => { setLook(s, k, v) })
  const sw = (k, icon, tint, title) => <Row icon={icon} iconTint={'var(--' + tint + ')'} title={title}><Switch checked={look[k]} onChange={set(k)} /></Row>
  const pick = (k, icon, tint, title, options) => <Row icon={icon} iconTint={'var(--' + tint + ')'} title={title}>
    <Segmented className="seg-inline" value={look[k]} onChange={set(k)} options={options.map(([value, label]) => ({ value, label }))} /></Row>
  // The layout the preview shows is the one in use: the switch above it changes both.
  const now = S.active?.workoutView || S.workoutView
  const view = ['list', 'compact'].includes(now) ? now : 'cards', dense = view === 'compact'
  // Cards and List can play the whole animation over an exercise, which Compact cannot; the two still
  // sizes are the same in all three (lib/look.ts `pic`, with gifSize saying still or animation).
  const pic = dense || S.gifSize === 'mini' ? look.pic : S.gifSize === 'off' ? 'off' : 'full'
  const setPic = v => update(s => {
    if (dense) { setLook(s, 'pic', v); return }
    s.gifSize = v === 'full' || v === 'off' ? v : 'mini'
    // "Off" here hides the stills of Cards and List only; Compact keeps the one it has.
    setLook(s, 'pic', v === 'small' || v === 'large' ? v : look.pic)
  })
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
    <WorkoutPreview look={look} dense={dense} pic={pic} plain={dense || !workoutControls(S).steppers} /><Section>
    {sw('wkBoxes', 'layout', 'blue', t('Boxes around exercises'))}
    <Row icon="image" iconTint="var(--teal)" title={t('Picture by the name')}>
      <Segmented className="seg-inline" value={!dense && pic === 'off' && S.gifSize === 'mini' ? 'small' : pic} onChange={setPic}
        options={[['off', t('Off')], ['small', t('Small')], ['large', t('Large')], ...(dense ? [] : [['full', t('Full')]])].map(([value, label]) => ({ value, label }))} /></Row>
    {sw('nameColor', 'palette', 'purple', t('Exercise names in color'))}
    {/* Compact never has them; without them Cards and List have the Last time column, too. */}
    {!dense && <Row icon="plusCircle" iconTint="var(--green)" title={t('Weight and reps buttons')}>
      <Switch checked={workoutControls(S).steppers} onChange={v => update(s => { s.wc = { ...workoutControls(s), steppers: v } })} /></Row>}
    {sw('last', 'history', 'orange', t('Last time'))}
    {sw('plates', 'plate', 'grey', t('Plates under the sets'))}
    {sw('rest', 'timer', 'orange', t('Rest between the sets'))}
    {sw('greenSets', 'checkCircle', 'green', t('Green finished sets'))}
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
