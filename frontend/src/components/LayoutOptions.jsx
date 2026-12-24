// The layout options (lib/look.ts): a page of Settings, and a sheet over a workout, where every change
// shows behind it at once.
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { t } from '../lib/i18n.js'
import { lookOf, setLook } from '../lib/look.ts'
import { Button, Row, Section, Segmented, Switch } from './ui.jsx'

export default function LayoutOptions({ workoutFirst = false }) {
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const look = lookOf(S)
  const set = k => v => update(s => { setLook(s, k, v) })
  const sw = (k, icon, tint, title) => <Row icon={icon} iconTint={'var(--' + tint + ')'} title={title}><Switch checked={look[k]} onChange={set(k)} /></Row>
  const pick = (k, icon, tint, title, options) => <Row icon={icon} iconTint={'var(--' + tint + ')'} title={title}>
    <Segmented className="seg-inline" value={look[k]} onChange={set(k)} options={options.map(([value, label]) => ({ value, label }))} /></Row>
  const app = <Section key="app" footer={t('Without boxes, everything sits on the page itself.')}>
    {sw('boxes', 'layout', 'blue', t('Boxes around cards'))}
    {sw('lines', 'minus', 'grey', t('Lines between sections'))}
    {pick('corners', 'expand', 'purple', t('Corners'), [['square', t('Square')], ['soft', t('Soft')], ['round', t('Round')]])}
    {pick('space', 'list', 'indigo', t('Spacing'), [['tight', t('Tight')], ['normal', t('Normal')], ['roomy', t('Roomy')]])}
    {sw('listPics', 'image', 'teal', t('Pictures in exercise lists'))}
    {sw('roundPics', 'image', 'teal', t('Round pictures'))}
  </Section>
  const workout = <Section key="workout" title={t('Workout')}>
    {sw('wkBoxes', 'layout', 'blue', t('Boxes around exercises'))}
    {pick('pic', 'image', 'teal', t('Picture by the name'), [['off', t('Off')], ['small', t('Small')], ['large', t('Large')]])}
    {sw('nameColor', 'palette', 'purple', t('Exercise names in color'))}
    {sw('last', 'history', 'orange', t('Last time'))}
    {sw('plates', 'plate', 'grey', t('Plates under the sets'))}
    {sw('rest', 'timer', 'orange', t('Rest between the sets'))}
    {sw('greenSets', 'checkCircle', 'green', t('Green finished sets'))}
    {sw('bar', 'gauge', 'blue', t('Progress bar'))}
  </Section>
  return <>
    {workoutFirst ? [workout, app] : [app, workout]}
    <Section title={t('History')}>
      {sw('histStats', 'clock', 'blue', t('Duration, weight and records'))}
      {sw('histEx', 'dumbbell', 'teal', t('Exercises and best sets'))}
    </Section>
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
