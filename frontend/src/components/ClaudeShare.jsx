// Copy for Claude, paste from Claude (lib/claude-share.ts, docs/CLAUDE_SHARE.md): two buttons on the
// Workout tab. Copy puts the last workout, its history and the routines on the clipboard as text in
// one tap; Paste opens a box that takes Claude's answer, shows the workout in it, and saves it as the
// next one only when the user says so. Nothing is sent anywhere by the app.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { t } from '../lib/i18n.js'
import { copyText } from '../lib/clipboard.js'
import { exerciseNameText, fmtDate, fmtNum, todayISO } from '../lib/format.ts'
import { exOr } from '../lib/exercises.ts'
import { applyClaudePlan, isRunning, problemsText, readClaudeAnswer, textForClaude } from '../lib/claude-share.ts'
import { onWorkoutFile } from '../lib/workout-file.js'
import { beginWorkout } from '../sheets.jsx'
import { startOrPreview } from './StartSheets.jsx'
import { Button } from './ui.jsx'

const ui = () => useUI.getState()
const toast = m => ui().toast(m)
const copy = async (text, done) => toast(await copyText(text) ? done : t('Could not copy'))

const rowText = r => (r.w ? fmtNum(r.w) + ' × ' : '') + (r.sec != null ? r.sec + ' s' : r.r)

const MAX_FILE = 256 * 1024
const isForToday = target => !!target.until || target.d === todayISO()

function Preview({ result }) {
  const { routine, target, created } = result
  return <div data-claude-preview>
    <h4 className="sec">{routine.name}{target.until ? '' : ' · ' + fmtDate(target.d)}</h4>
    {target.note && <div className="muted small" style={{ marginBottom: 10, lineHeight: 1.4 }}>{target.note}</div>}
    <div className="list" style={{ marginBottom: 12 }}>
      {target.ex.map((e, i) => <div key={i} className="item"><div className="grow">
        <div className="tt">{exerciseNameText(exOr(e.id))}</div>
        {e.rows.some(r => r.warmup) && <div className="ss dim">{t('Warm-up')}: {e.rows.filter(r => r.warmup).map(rowText).join(', ')}</div>}
        <div className="ss">{e.rows.filter(r => !r.warmup).map(rowText).join(', ')} {target.unit}</div>
      </div></div>)}
    </div>
    {created && <div className="dim small" style={{ marginBottom: 12, lineHeight: 1.4 }}>{t('Added as a new routine. Nothing you already have is touched.')}</div>}
  </div>
}

function PasteFromClaude({ close, given = '' }) {
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const [text, setText] = useState(given)
  const plan = useMemo(() => (text.trim() ? readClaudeAnswer(text) : null), [text])
  // Tried on a copy: what the preview shows is what Save does.
  const result = useMemo(() => (plan ? applyClaudePlan(structuredClone(S), plan) : null), [plan, S])
  const save = start => {
    let saved
    update(s => { saved = applyClaudePlan(s, plan) })
    if (!saved || saved.problems) return
    close()
    if (start) startOrPreview([saved.routine.id])
    else toast(t('Saved. It’s ready on the Workout tab.'))
  }
  const forToday = result?.target && isForToday(result.target)
  const file = useRef(null)
  const onFile = async e => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      if (f.size > MAX_FILE) throw new Error('too big')
      setText(await f.text())
    } catch { toast(t('This file could not be opened.')) }
  }
  return <>
    <h3>{t('Paste from Claude')}</h3>
    <textarea className="input" rows={plan ? 2 : 5} autoCapitalize="off" autoCorrect="off" spellCheck={false} value={text}
      onChange={e => setText(e.target.value)} aria-label={t('Paste from Claude')} placeholder={t('Copy Claude’s answer and paste it here.')} style={{ marginBottom: 12 }} />
    {!plan && <><input ref={file} type="file" accept=".json,.txt,.md,application/json,text/plain" hidden onChange={onFile} />
      <Button icon="folder" onClick={() => file.current?.click()}>{t('Pick a file')}</Button><div style={{ height: 12 }} /></>}
    {text.trim() && !plan && <div className="small" role="alert" style={{ color: 'var(--gold-ink)', lineHeight: 1.4 }}>{t('There is no workout in this text. Copy Claude’s whole answer.')}</div>}
    {result?.problems && <>
      <div className="small" role="alert" style={{ color: 'var(--gold-ink)', marginBottom: 12, lineHeight: 1.4 }}>{t('This workout doesn’t fit yet. Copy the reason and send it to Claude.')}</div>
      <Button icon="copy" onClick={() => copy(problemsText(result.problems), t('Copied. Now paste it in your chat with Claude.'))}>{t('Copy the reason')}</Button>
    </>}
    {result?.target && <>
      <Preview result={result} />
      <Button variant="primary" icon="check" onClick={() => save(false)}>{t('Save as next workout')}</Button>
      {forToday && !S.active && <><div style={{ height: 8 }} /><Button variant="tinted" icon="play" onClick={() => save(true)}>{t('Start workout')}</Button></>}
    </>}
  </>
}

export const pasteFromClaudeSheet = (given = '') => ui().openSheet(close => <PasteFromClaude close={close} given={given} />)

/**
 * A workout opened from a file or shared to the app: it runs at once, with no check-in or weigh-in
 * in between (the workout itself takes both later). One for another day is saved for that day; with a workout already running, or when it does
 * not fit, the sheet shows it instead, and nothing is replaced. The running workout's own file goes
 * back to it.
 */
export function openWorkoutText(text) {
  const { S, update } = useStore.getState()
  let plan = readClaudeAnswer(text)
  const fits = p => !!applyClaudePlan(structuredClone(S), p).target
  // A rotation or a coach week decides what is next: this one was opened to train now, so today.
  if (plan && !plan.date && !fits(plan) && fits({ ...plan, date: todayISO() })) plan = { ...plan, date: todayISO() }
  // Opened again while it runs: back to it, as it stands. beginWorkout resumes, it never replaces.
  if (plan && S.active && isRunning(S, plan)) { ui().closeAll(); beginWorkout([], null); return }
  if (!plan || !fits(plan) || S.active) { pasteFromClaudeSheet(text); return }
  let saved
  update(s => { saved = applyClaudePlan(s, plan) })
  if (!saved?.target) return
  // Whatever sheet was left open would lie over the workout.
  if (isForToday(saved.target)) { ui().closeAll(); beginWorkout([saved.routine.id], null) }
  else toast(t('Saved for {0}.', fmtDate(saved.target.d)))
}

/** Listens for those for the whole app; one that arrives before the app is set up waits. */
export function useWorkoutFiles(ready) {
  const isReady = useRef(ready)
  const waiting = useRef(null)
  isReady.current = ready
  useEffect(() => {
    let stop = null, gone = false
    onWorkoutFile(e => {
      if (e.failed) { toast(t('This file could not be opened.')); return }
      const text = String(e.text || '')
      if (isReady.current) openWorkoutText(text); else waiting.current = text
    }).then(f => { if (gone) f(); else stop = f })
    return () => { gone = true; stop?.() }
  }, [])
  useEffect(() => {
    if (!ready || waiting.current == null) return
    const text = waiting.current
    waiting.current = null
    setTimeout(() => openWorkoutText(text), 0)
  }, [ready])
}

/** The Workout tab's row: copy in one tap, paste in a sheet. */
export function ClaudeRow() {
  // Settings → Workout: both can be put away; a file still opens.
  const shown = useStore(s => s.S.claudeButtons !== false)
  if (!shown) return null
  const copyLog = () => copy(textForClaude(useStore.getState().S), t('Copied. Now paste it in your chat with Claude.'))
  return <div className="row" style={{ gap: 8, margin: '0 0 14px' }}>
    <Button size="sm" variant="tinted" icon="copy" style={{ flex: 1 }} onClick={copyLog}>{t('Copy for Claude')}</Button>
    <Button size="sm" variant="tinted" icon="clipboard" style={{ flex: 1 }} onClick={() => pasteFromClaudeSheet()}>{t('Paste from Claude')}</Button>
  </div>
}
