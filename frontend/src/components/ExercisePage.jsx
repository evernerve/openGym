// One exercise's page: About, History, Charts and Records, the four tabs of the redesign (step 4).
// It took the place of two sheets, the details (one long column with every setting in it) and the
// history. What sets the exercise up (names, unit, plates, copy, merge, delete) is in its ⋯ menu.
// Still a sheet, so it opens over a running workout without leaving it: exerciseDetailSheet and
// exerciseHistorySheet in sheets.jsx open it on About and on History.
import { Fragment, useMemo, useState } from 'react'
import { useStore } from '../store/useStore.js'
import { isAssisted, isCardio, isCustomEx } from '../lib/exercises.ts'
import { exerciseHistory, HISTORY_SESSIONS } from '../lib/exercise-history.js'
import { modeOf, setLabel } from '../lib/history.ts'
import { best1RM, estimate1RM, formulaOf, FORMULA_NAMES, REP_CAP } from '../lib/onerm.ts'
import { relativeSeries } from '../lib/relative-strength.js'
import { liveRecordsOn, repRecordTable, savedEntryRecords } from '../lib/set-records.js'
import { currentDbLoad, canHaveStack, dbLoadFor, isBellEx, withDbLoad } from '../lib/dumbbells.ts'
import { isGymSplit, onlyPlace, placesOf } from '../lib/gym-split.js'
import { exView } from '../lib/ex-unit.js'
import { speedUnitOf } from '../lib/speed.js'
import { mergePreview } from '../lib/exercise-merge.js'
import { youtubeSearchUrl } from '../lib/youtube.js'
import { openExternal } from './CustomMedia.jsx'
import { fmtDate, fmtNum, fmtVol, fmtWeight } from '../lib/format.ts'
import { isoRun } from '../lib/bidi.js'
import { descFor, exerciseNameClass, exerciseNameFor, getLang, instrFor, instrTranslated, t, tn, useLang } from '../lib/i18n.js'
import Media from './Media.jsx'
import LineChart from './LineChart.jsx'
import { RecordBadge } from './SetRecord.jsx'
import ExerciseAliasesEditor from './ExerciseAliases.jsx'
import OwnExerciseMedia from './OwnExerciseMedia.jsx'
import CommunityBits from './CommunityBits.jsx'
import { FormVideosSection } from './SetVideo.jsx'
import { StrengthLevelBlock } from './StrengthLevel.jsx'
import { nfcExerciseSheet, useNfcSupported } from './Nfc.jsx'
import Icon from './Icon.jsx'
import { Button, Segmented, Stepper } from './ui.jsx'
import { useUI } from '../store/useUI.js'
import {
  addToRoutineSheet, BarWeightEditor, customExSheet, DbLoadPicker, deleteCustomEx, detailTags, duplicateExercise,
  ExUnitRow, FavButton, GymSplitRow, menuSheet, mergeExerciseFlow, StackEditor,
} from '../sheets.jsx'

const FIX_URL = 'https://github.com/DuarteSantos8/openGym/issues/new?template=exercise.yml&exercise='
const openSheet = render => useUI.getState().openSheet(render)

export default function ExercisePage({ ex, close, tab: first = 'about' }) {
  useLang() // the description and steps arrive in their own chunk the first time a sheet asks
  const [tab, setTab] = useState(first)
  // Every number in the exercise's own weight unit (#657).
  const full = exView(useStore(s => s.S), ex.id)
  // An exercise kept per gym (#988) can show one gym or brand at a time, or all of them.
  const places = useMemo(() => (isGymSplit(full, ex.id) ? placesOf(full, ex.id) : []), [full.workouts, full.exGym, ex.id])
  const [place, setPlace] = useState('')
  const placeOn = places.some(p => p.key === place) ? place : ''
  const st = useMemo(() => onlyPlace(full, ex.id, placeOn), [full, ex.id, placeOn])
  const [limit, setLimit] = useState(HISTORY_SESSIONS)
  // Once per log change: the page re-renders on every store tick while a session runs, and
  // LineChart drops its hover whenever `points` changes identity.
  const h = useMemo(() => exerciseHistory(st, ex.id, { limit }), [st.workouts, ex.id, st.volumeWarmups, limit])
  const nfcOK = useNfcSupported()
  return <div className="expage">
    <div className="row between" style={{ gap: 8, alignItems: 'flex-start' }}>
      <h3 className={'exdetail-name ' + exerciseNameClass(ex)}>{exerciseNameFor(ex)}</h3>
      <div className="row expage-btns">
        <FavButton id={ex.id} />
        <button type="button" className="iconbtn" data-tour="ex-unit" aria-label={t('More')} aria-haspopup="dialog"
          onClick={() => exerciseMenu(ex, close, { nfcOK })}><Icon name="more" /></button>
      </div>
    </div>
    <Segmented className="seg-range expage-tabs" value={tab} onChange={setTab} options={[
      { value: 'about', label: t('About') },
      { value: 'history', label: t('History') },
      { value: 'charts', label: t('Charts') },
      { value: 'records', label: t('Records') },
    ]} />
    {tab !== 'about' && places.length > 1 && <div className="chips" style={{ marginBottom: 8 }}>
      <button type="button" className={'chip nocap' + (!placeOn ? ' on' : '')} aria-pressed={!placeOn} onClick={() => setPlace('')}>{t('All gyms')}</button>
      {places.map(p => <button key={p.key} type="button" className={'chip nocap' + (placeOn === p.key ? ' on' : '')} aria-pressed={placeOn === p.key} onClick={() => setPlace(p.key)}>
        <Icon name="mapPin" />{p.label || t('My gym')}</button>)}
    </div>}
    {tab === 'about' && <About ex={ex} />}
    {tab === 'history' && <History ex={ex} st={st} h={h} onMore={() => setLimit(n => n + 20)} />}
    {tab === 'charts' && <Charts ex={ex} st={st} h={h} />}
    {tab === 'records' && <Records ex={ex} st={st} h={h} />}
  </div>
}

/* ============================ the ⋯ menu ============================ */
function exerciseMenu(ex, close, { nfcOK }) {
  const st = useStore.getState().S
  const own = isCustomEx(ex)
  // Merge into… is offered for your own exercise, or a catalogue one with something logged or
  // planned to move.
  const canMerge = !ex.missing && (own || (() => { const p = mergePreview(st, ex.id, null); return p.workouts + p.routines > 0 })())
  const hasSetup = modeOf({ id: ex.id }) === 'reps' || isBellEx(ex)
  menuSheet({
    custom: 'exercise', title: exerciseNameFor(ex), titleClass: exerciseNameClass(ex),
    items: [
      { id: 'add', icon: 'plusCircle', label: t('Add to my plan'), onClick: () => addToRoutineSheet(ex) },
      own && { id: 'edit', icon: 'pencil', label: t('Edit'), onClick: () => { close(); customExSheet(ex) } },
      hasSetup && { id: 'setup', icon: 'scale', label: t('Weight and equipment'), onClick: () => openSheet(() => <Setup ex={ex} />) },
      { id: 'names', icon: 'note', label: t('Other names'), onClick: () => openSheet(() => <Names ex={ex} />) },
      // The same exercise on another machine or at another gym, with a history of its own
      // (lib/exercise-copy.ts): it opens in the edit form, ready for its own name.
      !ex.missing && { id: 'copy', icon: 'copy', label: own ? t('Duplicate') : t('Make a custom copy'), onClick: () => { close(); duplicateExercise(ex) } },
      // A sticker on the machine that jumps to this exercise in a workout (components/Nfc.jsx).
      nfcOK && !ex.missing && { id: 'nfc', icon: 'nfc', label: t('Write NFC sticker for this exercise'), onClick: () => nfcExerciseSheet(ex) },
      // The catalogue is community-edited (catalogue/README.md): a wrong muscle or a clumsy step is
      // one tap from an issue that already names the exercise.
      !own && !ex.missing && { id: 'fix', icon: 'pencil', label: t('Suggest a fix for this exercise'), onClick: () => openExternal(FIX_URL + encodeURIComponent(ex.id + ', ' + ex.n)) },
      // What makes this exercise go away comes last. Both ask first.
      canMerge && { id: 'merge', icon: 'merge', label: t('Merge into…'), onClick: () => mergeExerciseFlow(ex, close) },
      own && { icon: 'trash', label: t('Delete exercise'), danger: true, onClick: () => deleteCustomEx(ex, close) },
    ].filter(Boolean),
  })
}

const SheetHead = ({ ex, title }) => <>
  <h3 style={{ marginBottom: 2 }}>{title}</h3>
  <div className={'muted small ' + exerciseNameClass(ex)} style={{ marginBottom: 12 }}>{exerciseNameFor(ex)}</div>
</>

function Names({ ex }) {
  return <><SheetHead ex={ex} title={t('Other names')} /><ExerciseAliasesEditor ex={ex} /></>
}

function Setup({ ex }) {
  const st = useStore(s => s.S)
  return <>
    <SheetHead ex={ex} title={t('Weight and equipment')} />
    {modeOf({ id: ex.id }) === 'reps' && <>
      <ExUnitRow ex={ex} />
      <GymSplitRow ex={ex} />
      <h4 className="sec">{t('Plate loading')}</h4>
      <BarWeightEditor ex={ex} extra={t('You still log the total weight. This only feeds the plate line under each set.')} />
      {canHaveStack(ex) && <><h4 className="sec">{t('Weight stack')}</h4><StackEditor ex={ex} /></>}
    </>}
    {/* The exercise's own default meaning of its weight (S.dbLoad), stamped like the loading
        above. A routine can still pick its own on the exercise's settings. */}
    {isBellEx(ex) && <>
      <h4 className="sec">{t('Weight means')}</h4>
      <DbLoadPicker ex={ex} value={dbLoadFor(st, ex.id)}
        onChange={v => useStore.getState().update(s => { s.dbLoad = withDbLoad(s.dbLoad, ex.id, v) })} />
    </>}
  </>
}

/* ============================ About ============================ */
function About({ ex }) {
  const [showOther, setShowOther] = useState(false)
  const steps = instrFor(ex)
  return <>
    <Media ex={ex} />
    <div className="row" style={{ gap: 6, flexWrap: 'wrap', margin: '10px 0' }}>
      {detailTags(ex).map(tg => {
        if (tg.other) {
          if (!showOther) return <button key={tg.key} type="button" className="tag" onClick={() => setShowOther(true)}>{tg.label}</button>
          return [
            ...tg.other.map((m, i) => <span key={tg.key + '-o-' + i} className="tag dim">{m.label} {m.pct}</span>),
            <button key={tg.key + '-close'} type="button" className="tag" onClick={() => setShowOther(false)} aria-label={t('Close')}>×</button>,
          ]
        }
        return <span key={tg.key} className={'tag' + (tg.acc ? ' acc' : '')}>{tg.icon && <Icon name={tg.icon} />}{tg.label}</span>
      })}
    </div>
    {descFor(ex) && <div className="exnote">{descFor(ex)}</div>}
    {steps.length > 0 && <><h4 className="sec">{t('How to')}{getLang() !== 'en' && !instrTranslated(ex) && <span className="dim" style={{ textTransform: 'none', letterSpacing: 0 }}> · {t('instructions in English')}</span>}</h4><ol className="steps-list">{steps.map((s, i) => <li key={i}>{s}</li>)}</ol></>}
    {/* A YouTube search for the exercise, opened after the tap and only then (lib/youtube.js). A
        video link of the exercise's own stays first, in the media above. */}
    {youtubeSearchUrl(ex) && <Button variant="ghost" icon="play" style={{ marginTop: 6 }} onClick={() => openExternal(youtubeSearchUrl(ex))}>{t('Watch on YouTube')}</Button>}
    {/* Your own photo or video on a built-in exercise (#259, #534): shown instead of the animation
        or beside it, private to your account (components/OwnExerciseMedia.jsx). */}
    <OwnExerciseMedia ex={ex} />
    <FormVideosSection exId={ex.id} />
    {/* The community library: where a copy came from, and tips from people on this server. */}
    <CommunityBits ex={ex} />
  </>
}

const Nothing = () => <div className="empty"><div className="ico"><Icon name="history" /></div>{t('No sessions logged yet')}</div>
const unitOf = (h, st) => h.metric === 'weight' ? st.unit : h.metric === 'reps' ? t('reps') : h.metric === 'sec' ? 's' : h.metric === 'm' ? 'm' : t('min')

/* ============================ History ============================ */
function History({ ex, st, h, onMore }) {
  if (!h.total) return <Nothing />
  const unit = unitOf(h, st), formula = formulaOf(st)
  // The trophies each set of a session earned, against the sessions before it.
  const recsOf = s => {
    if (!liveRecordsOn(st)) return []
    const wk = st.workouts.find(x => x.id != null && x.id === s.id)
    return wk && s.mode === 'reps' ? savedEntryRecords(st, wk, { id: ex.id, sets: s.sets }, { as: currentDbLoad(st, ex.id), formula }) : []
  }
  const tail = s => [
    s.volume > 0 && t('Volume') + ' ' + fmtVol(s.volume, st.unit),
    s.e1rm != null && t('Est. 1RM') + ' ' + fmtNum(s.e1rm) + ' ' + st.unit,
  ].filter(Boolean).join(' · ')
  return <>
    <div className="muted small" style={{ marginBottom: 10 }}>{tn('{0} session', '{0} sessions', h.total)}</div>
    <div className="list">
      {h.sessions.map(s => {
        const recs = recsOf(s)
        // The session badge summarizes the same records as its set trophies. Keep the
        // metric-based marker for modes without set records and when they are turned off.
        const pr = liveRecordsOn(st) && s.mode === 'reps' ? recs.some(kinds => kinds.length > 0) : s.pr
        return <div key={s.id} className="item" style={{ alignItems: 'flex-start' }}>
          <div className="grow">
            <div className="tt">{fmtDate(s.d, true)} {pr && <span className="pr"><Icon name="trophy" />PR</span>}</div>
            <div className="ss">{s.sets.map((x, j) => <Fragment key={j}>{j > 0 && '  ·  '}{setLabel(ex.id, x, s.target, speedUnitOf(st))}{recs[j]?.length > 0 && <RecordBadge kinds={recs[j]} assisted={isAssisted(ex.id)} />}</Fragment>)}</div>
            {tail(s) && <div className="small dim" style={{ marginTop: 3 }}>{tail(s)}</div>}
          </div>
          {s.value != null && s.value > 0 && <b className="accent nocap" style={{ whiteSpace: 'nowrap' }}>{fmtNum(s.value)} {unit}</b>}
        </div>
      })}
    </div>
    {h.sessions.length < h.total && <Button style={{ marginTop: 10 }} onClick={onMore}>{t('Show more')}</Button>}
  </>
}

/* ============================ Charts ============================ */
// Every curve the log has for it, one under the other: nothing to switch between.
function Charts({ ex, st, h }) {
  const formula = formulaOf(st)
  // Against body weight, as in Stats: the estimated 1RM (body weight included for bodyweight and
  // assisted work) as a % of the body weight then. Only for rep work, and only once two sessions
  // have a body weight to compare with. The 1RM estimate refuses sets above ~12 reps (lib/onerm.js
  // REP_CAP), so a calf raise done for 15-20 follows the heaviest set instead, when that varies.
  // An assistance machine has no 1RM either, and is always the heaviest set.
  const { pts: rel, top: relTop } = useMemo(() => {
    if (h.metric !== 'weight' && h.metric !== 'reps') return { pts: [], top: false }
    const toPct = p => ({ t: p.t, d: p.d, y: p.y * 100, assisted: p.assisted })
    const est = relativeSeries(st, ex.id, { basis: 'e1rm', formula })
    if (est.length >= 2) return { pts: est.map(toPct), top: est.some(p => p.assisted) }
    const top = relativeSeries(st, ex.id, { basis: 'top', formula })
    const varies = top.length >= 2 && top.some(p => Math.abs(p.y - top[0].y) > 1e-9)
    return varies ? { pts: top.map(toPct), top: true } : { pts: [], top: false }
  }, [st.workouts, st.bodyweight, st.dbLoad, ex.id, h.metric, formula])
  if (!h.total) return <Nothing />
  const unit = unitOf(h, st)
  const max = pts => Math.max(0, ...pts.map(p => p.y))
  const charts = [
    h.metric === 'weight' && h.e1rmPoints.length > 0 && { key: 'e1rm', title: t('Est. 1RM'), pts: h.e1rmPoints, unit: st.unit, best: max(h.e1rmPoints) },
    { key: 'top', title: h.metric === 'reps' ? t('Max reps') : h.metric === 'weight' ? t('Top set') : t('Sessions'), pts: h.points, unit, best: h.best },
    h.volumePoints.length > 0 && { key: 'volume', title: t('Volume'), pts: h.volumePoints, unit: st.unit, best: max(h.volumePoints) },
    h.metric === 'weight' && h.repPoints.length > 0 && { key: 'reps', title: t('Max reps'), pts: h.repPoints, unit: t('reps'), best: max(h.repPoints) },
    rel.length >= 2 && { key: 'bodyweight', title: t('Bodyweight'), pts: rel, unit: '% BW', best: max(rel),
      note: relTop ? t('Heaviest set as a share of body weight, per workout') : t('Estimated 1RM as a share of body weight, per workout') },
  ].filter(c => c && c.pts.length > 0)
  return charts.map(c => <section key={c.key} className="expage-chart" data-chart={c.key}>
    <div className="row between" style={{ alignItems: 'baseline', gap: 8 }}>
      <h4>{c.title}</h4>
      <div className="small muted">{t('Best:')} <b className="accent">{fmtNum(c.best)} {c.unit}</b></div>
    </div>
    <div className="chart"><LineChart points={c.pts} h={130} unit={c.unit} ariaLabel={exerciseNameFor(ex) + ', ' + c.title} /></div>
    {c.note && <div className="small dim">{c.note}</div>}
  </section>)
}

/* ============================ Records ============================ */
function Records({ ex, st, h }) {
  // Records per rep count (gm-live 1.4.5, lib/set-records.js): the heaviest for 1 to 12 reps with
  // its date, and greyed beside it what the best estimated 1RM says is possible for that many.
  const repTable = h.metric === 'weight' ? repRecordTable(st, ex.id, { as: currentDbLoad(st, ex.id), formula: formulaOf(st) }) : []
  const unit = unitOf(h, st)
  const top = pts => pts.reduce((a, p) => (!a || p.y > a.y ? p : a), null)
  const best = h.prId != null ? h.points.find(p => p.y === h.best) : null
  const e1 = h.metric === 'weight' ? top(h.e1rmPoints) : null
  const vol = top(h.volumePoints), reps = h.metric === 'weight' ? top(h.repPoints) : null
  const rows = [
    e1 && { key: 'e1rm', label: t('Est. 1RM'), val: fmtNum(e1.y) + ' ' + st.unit, d: e1.d },
    best && { key: 'top', label: h.metric === 'reps' ? t('Max reps') : h.metric === 'weight' ? t('Top set') : t('Best'), val: (h.metric === 'weight' ? fmtWeight(h.best, st.unit) : fmtNum(h.best) + ' ' + unit), d: best.d },
    vol && { key: 'volume', label: t('Volume'), val: fmtVol(vol.y, st.unit), d: vol.d },
    reps && { key: 'reps', label: t('Max reps'), val: fmtNum(reps.y) + ' ' + t('reps'), d: reps.d },
  ].filter(Boolean)
  return <>
    {!h.total && <Nothing />}
    {rows.length > 0 && <div className="list expage-recs">{rows.map(r => <div key={r.key} className="item" data-record={r.key}>
      <div className="grow"><div className="tt">{r.label}</div><div className="ss">{fmtDate(r.d, true)}</div></div>
      <b className="nocap" style={{ whiteSpace: 'nowrap' }}>{r.val}</b>
    </div>)}</div>}
    {repTable.length > 0 && <RepRecords rows={repTable} unit={st.unit} assisted={isAssisted(ex.id)} />}
    {/* Beginner to Elite for the main lifts, from the best estimated 1RM against body weight
        (lib/strength-level.js). Hidden without a weigh-in. */}
    <StrengthLevelBlock exId={ex.id} />
    {/* No one-rep max on an assistance machine: the load is the help you were given, so the
        calculator would answer "your 1RM is 23 kg" about a number that gets smaller as you get
        stronger (issue #232). Cardio has none for the same kind of reason. */}
    {!isCardio(ex) && !isAssisted(ex) && <OneRM ex={ex} />}
  </>
}

// Rows with nothing logged and nothing estimated stay out; "possible" is shown only where it is
// more than what you have done.
function RepRecords({ rows, unit, assisted }) {
  const shown = rows.filter(r => r.best || r.possible)
  if (!shown.length) return null
  return <>
    <h4 className="sec">{t('Rep records')}</h4>
    <table className="reptable">
      <thead><tr><th scope="col">{t('Reps')}</th><th scope="col">{t('Best')}</th><th scope="col">{!assisted && t('Possible')}</th></tr></thead>
      <tbody>{shown.map(r => <tr key={r.r}>
        <th scope="row">{r.r}</th>
        <td>{r.best ? <><b>{fmtNum(r.best.w)} {unit}</b> <span className="dim">{fmtDate(r.best.d, true)}</span></> : <span className="dim">–</span>}</td>
        <td className="dim">{!assisted && r.possible && (!r.best || r.possible > r.best.w) ? isoRun(`${r.r} × ${fmtNum(r.possible)} ${unit}`) : ''}</td>
      </tr>)}</tbody>
    </table>
    {!assisted && shown.some(r => r.possible) && <div className="small dim" style={{ marginTop: 4 }}>{t('Possible: what your best estimated 1RM says you could do for that many reps.')}</div>}
  </>
}

// Estimated 1RM for one exercise (issue #18): what the log already implies, plus a calculator
// for a set you have not done, so the number is reachable before there is any history.
function OneRM({ ex }) {
  const st = exView(useStore(s => s.S), ex.id)
  const best = best1RM(st, ex.id)
  const [w, setW] = useState(best ? best.w : (st.exWeights[ex.id] || {}).w || 20)
  const [r, setR] = useState(best ? best.r : 5)
  const est = estimate1RM(w, r, formulaOf(st))
  return <>
    <h4 className="sec">{t('Estimated 1RM')}</h4>
    {best && <div className="small" style={{ marginBottom: 8 }}>
      {t('From your log:')} <b className="accent">{fmtNum(best.est)} {st.unit}</b>
      <span className="dim"> · {t('{0} × {1} on {2}', fmtWeight(best.w, st.unit), best.r, fmtDate(best.d, true))}</span>
    </div>}
    <div className="row cfgrow" style={{ marginBottom: 10 }}>
      <Stepper label={t('Weight ({0})', st.unit)} of={t('Estimated 1RM')} value={w} step={2.5} onChange={setW} />
      <Stepper label={t('Reps')} of={t('Estimated 1RM')} value={r} step={1} decimal={false} onChange={setR} />
    </div>
    <div className="row between" style={{ marginBottom: 4 }}>
      <span className="muted small">{t('Estimate')}</span>
      <b className="accent" style={{ fontSize: 'var(--fs-title3)' }}>{est === null ? '–' : fmtNum(est) + ' ' + st.unit}</b>
    </div>
    <div className="small dim">{est === null
      ? t('Enter a weight and 1–{0} reps. Beyond that it’s basically guesswork.', REP_CAP)
      : formulaOf(st) === 'weighted'
        ? t('A blend of seven formulas: calculated from one set, not a tested max.')
        : t('{0} formula: calculated from one set, not a tested max.', FORMULA_NAMES[formulaOf(st)])}</div>
  </>
}
