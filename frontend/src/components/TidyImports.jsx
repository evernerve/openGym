// Tidy up imported exercises (lib/tidy-imports.ts): what an import left as exercises of your own,
// each with a proposal. A repeat of a built-in exercise merges into it, a variation keeps its own
// weights and borrows the pictures. Every row can be changed, nothing happens before Apply, and
// Apply saves a backup first. The result offers one Undo for all of it.
import { useMemo, useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { t, tn } from '../lib/i18n.js'
import { EXIDX, isBuiltinEx } from '../lib/exercises.ts'
import { exerciseNameText, todayISO } from '../lib/format.ts'
import { MOBILE, writeBackupNow } from '../lib/mobile.js'
import { shownNameOf } from '../lib/exercise-aliases.js'
import { applyTidy, mergedNames, suggestTidy, tidyConcern, undoTidy, usedIn } from '../lib/tidy-imports.ts'
import { exercisePicker, menuSheet, confirmSheet } from '../sheets.jsx'
import { Button, Row, Section, Switch } from './ui.jsx'
import { Thumb } from './Media.jsx'
import { ShownAs } from './ExerciseAliases.jsx'
import Icon from './Icon.jsx'

const ui = () => useUI.getState()
const toast = m => ui().toast(m)
const builtInName = id => exerciseNameText(EXIDX[id])
const workouts = n => tn('{0} workout', '{0} workouts', n)

// The choices made so far, for a sheet swiped away by accident. Gone with the app.
let draft = null

async function saveBackup() {
  const json = JSON.stringify(useStore.getState().S, null, 2)
  const d = new Date()
  const name = `opengym-backup-before-tidy-${todayISO()}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}.json`
  if (MOBILE) return writeBackupNow(json, name)
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
  return name
}

function concernText(c, row) {
  if (!c) return ''
  if (c.kind === 'history') return t('“{0}” already has {1}. Merging would mix the weights.', builtInName(row.target), workouts(c.workouts))
  if (c.kind === 'shared') return t('“{0}” goes there too. Merging both would mix the weights.', c.name)
  return tn('{0} logged set. It stays in your history.', '{0} logged sets. They stay in your history.', c.sets)
}

function TidyLine({ S, row, rows, onOpen, onKeepName }) {
  const borrowed = row.action === 'merge' || row.action === 'borrow'
  const concern = concernText(tidyConcern(S, row, rows), row)
  const used = usedIn(S, row.id).workouts
  const ex = EXIDX[row.target]
  const named = row.action === 'merge' && row.name.toLowerCase() !== String(ex.n).toLowerCase()
  return <div className="tidy-row" data-tidy={row.id}><button type="button" className="lrow tap" onClick={onOpen}>
    {borrowed ? <Thumb ex={EXIDX[row.target]} /> : <div className="thumb thumb-x"><Icon name={row.action === 'delete' ? 'trash' : 'dumbbell'} /></div>}
    <span className="lrow-m">
      <span className="lrow-t">{row.name}</span>
      {borrowed && <span className="lrow-s">{row.action === 'merge' ? t('Merge') + ': ' + builtInName(row.target) : t('Pictures of “{0}”', builtInName(row.target))}</span>}
      {row.action === 'delete' && <span className="lrow-s">{t('Delete')}</span>}
      <span className="lrow-s dim">{workouts(used)}</span>
      {concern && <span className="lrow-s" style={{ color: 'var(--gold-ink)' }}>{concern}</span>}
    </span>
    <Icon name="chevronRight" className="lrow-c" />
  </button>
    {named && <ShownAs ex={ex} names={[row.name]} picked={row.keepName ? row.name : null} onPick={n => onKeepName(!!n)} />}
  </div>
}

function TidyImports({ close }) {
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const [rows, setRowsNow] = useState(() => {
    const fresh = suggestTidy(S)
    return draft && fresh.length === draft.length && fresh.every((r, i) => r.id === draft[i].id) ? draft : fresh
  })
  const setRows = f => setRowsNow(rs => (draft = f(rs)))
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null)
  // Whatever is chosen for a row, the same again included, settles it.
  const set = (id, patch) => setRows(rs => rs.map(r => (r.id === id ? { ...r, ...patch, check: false } : r)))
  // The name is a choice of its own: it does not settle a row that is still to check.
  const keepName = (id, on) => setRows(rs => rs.map(r => (r.id === id ? { ...r, keepName: on } : r)))
  const merges = rows.filter(r => r.action === 'merge')
  const pick = (row, action) => {
    const p = exercisePicker(ex => {
      if (!isBuiltinEx(ex)) { toast(t('Pick a different exercise.')); return }
      p.close()
      set(row.id, { action, target: ex.id })
    }, { title: action === 'merge' ? t('Merge into…') : t('Borrow pictures from another exercise…'), actionIcon: action === 'merge' ? 'merge' : 'check' })
  }
  const open = row => {
    const name = row.target && builtInName(row.target)
    menuSheet({
      title: row.name,
      items: [
        name && { icon: 'merge', label: t('Merge'), sub: name, on: row.action === 'merge', onClick: () => set(row.id, { action: 'merge' }) },
        name && { icon: 'copy', label: t('Keep separate'), sub: t('Pictures of “{0}”', name), on: row.action === 'borrow', onClick: () => set(row.id, { action: 'borrow' }) },
        { icon: 'magnifier', label: t('Merge into…'), onClick: () => pick(row, 'merge') },
        { icon: 'magnifier', label: t('Borrow pictures from another exercise…'), onClick: () => pick(row, 'borrow') },
        { icon: 'dumbbell', label: t('Leave without a picture'), on: row.action === 'keep', onClick: () => set(row.id, { action: 'keep' }) },
        { icon: 'trash', label: t('Delete'), danger: true, on: row.action === 'delete', onClick: () => set(row.id, { action: 'delete' }) },
      ].filter(Boolean),
    })
  }
  const groups = useMemo(() => [
    [t('Check these'), rows.filter(r => r.check)],
    [t('Merge'), rows.filter(r => !r.check && r.action === 'merge')],
    [t('Keep separate'), rows.filter(r => !r.check && r.action === 'borrow')],
    [t('Leave without a picture'), rows.filter(r => !r.check && r.action === 'keep')],
    [t('Delete'), rows.filter(r => !r.check && r.action === 'delete')],
  ].filter(([, rs]) => rs.length), [rows])
  const unchecked = rows.filter(r => r.check).length

  const apply = async () => {
    setBusy(true)
    let file
    try { file = await saveBackup() }
    catch { setBusy(false); toast(t('The backup could not be saved, so nothing was changed.')); return }
    let result = null
    try { update(s => { result = applyTidy(s, rows) }) }
    catch (e) { setBusy(false); toast(t(e.message)); return }
    setBusy(false)
    draft = null
    setNamesSeen()
    setDone({ ...result, file })
  }
  const ask = () => {
    if (!unchecked) { apply(); return }
    confirmSheet({
      title: t('Check these'),
      message: tn('{0} exercise is still marked to check. It is done as shown.', '{0} exercises are still marked to check. They are done as shown.', unchecked),
      confirmText: t('Save a backup and apply'), onConfirm: apply,
    })
  }

  if (done) return <div data-tidy-done>
    <h3>{t('Tidy up imported exercises')}</h3>
    <div style={{ marginBottom: 6 }}>{t('{0} merged, {1} kept separate, {2} deleted.', done.merged, done.borrowed + done.kept, done.deleted)}</div>
    <div className="muted small" style={{ marginBottom: 14, overflowWrap: 'anywhere' }}>{t('Backup saved: {0}', done.file)}</div>
    <Button variant="primary" onClick={close}>{t('Done')}</Button>
    <div style={{ height: 8 }} />
    <Button variant="ghost" onClick={() => { update(s => undoTidy(s, done.undo)); setDone(null) }}>{t('Undo')}</Button>
  </div>

  return <>
    <h3>{t('Tidy up imported exercises')}</h3>
    <div className="muted small" style={{ marginBottom: 12, lineHeight: 1.4 }}>{t('Each one is matched to a built-in exercise. Tap a row to change it. Nothing happens until you apply.')}</div>
    {merges.length > 1 && <Section>
      <Row title={t('Keep my names')} subtitle={t('Changes all of them at once. You can also choose for each one below.')}>
        <Switch checked={merges.every(r => r.keepName)} onChange={on => setRows(rs => rs.map(r => ({ ...r, keepName: on })))} />
      </Row>
    </Section>}
    {groups.map(([title, rs]) => <Section key={title} title={`${title} (${rs.length})`}>
      {rs.map(r => <TidyLine key={r.id} S={S} row={r} rows={rows} onOpen={() => open(r)} onKeepName={on => keepName(r.id, on)} />)}
    </Section>)}
    <Button variant="primary" disabled={busy || !rows.length} onClick={ask}>{t('Save a backup and apply')}</Button>
  </>
}

export const tidyImportsSheet = () => {
  if (useStore.getState().S.active) { toast(t('Finish your current workout first')); return }
  ui().openSheet(close => <TidyImports close={close} />)
}

// Merges done without choosing the names leave a row in Exercises until they were looked at once,
// here on this device. Afterwards the choice stays on each exercise's own page ("Shown as").
const NAMES_SEEN = 'tidy_names_seen'
const setNamesSeen = () => { try { localStorage.setItem(NAMES_SEEN, '1') } catch { /* asked again, no harm */ } }
export const namesToChoose = S => {
  try { if (localStorage.getItem(NAMES_SEEN)) return 0 } catch { return 0 }
  return mergedNames(S).length
}

function MergedNames({ close }) {
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  return <>
    <h3>{t('Names of merged exercises')}</h3>
    <div className="muted small" style={{ marginBottom: 12, lineHeight: 1.4 }}>{t('Choose the name each one shows.')}</div>
    <Section>
      {mergedNames(S).map(({ ex, names }) => {
        const picked = shownNameOf(ex, S.exShownName, S.exAliases)
        return <div key={ex.id} className="tidy-row" data-names={ex.id}>
          <div className="lrow"><Thumb ex={ex} /><span className="lrow-m"><span className="lrow-t">{exerciseNameText(ex)}</span></span></div>
          <ShownAs ex={ex} names={names} picked={picked} onPick={n => update(s => { s.exShownName = { ...s.exShownName, [ex.id]: n || null } })} />
        </div>
      })}
    </Section>
    <Button variant="primary" onClick={() => { setNamesSeen(); close() }}>{t('Done')}</Button>
  </>
}
export const mergedNamesSheet = () => ui().openSheet(close => <MergedNames close={close} />)
