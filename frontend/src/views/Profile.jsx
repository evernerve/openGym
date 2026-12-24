// Profile: how far you have come, how this week or month looks, a line and a tip for the day, then the cards
// that used to fill Home (components/PageLayout.jsx, page 'home', so an arrangement made before
// carries over) and the way to Tools, the Coach and Settings.
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { streakInfo } from '../lib/streak.ts'
import { StreakFlame, StreakMeta, StreakParty } from '../components/Streak.jsx'
import { StreakRuleWelcome } from '../components/StreakRule.jsx'
import { todayISO } from '../lib/format.ts'
import { t, tn, getLang, baseLang } from '../lib/i18n.js'
import { calendarSheet } from '../sheets.jsx'
import Icon from '../components/Icon.jsx'
import CardHead from '../components/CardHead.jsx'
import BodyWeightCard from '../components/BodyWeightCard.jsx'
import { weekTally } from '../lib/queue.ts'
import { WeeklySetsHomeLine } from '../components/WeeklySets.jsx'
import { RecapHomeCard } from '../components/Recap.jsx'
import { useConnectionTrouble } from '../components/SyncBanner.jsx'
import { SeasonDeco } from '../components/Seasonal.jsx'
import { WrappedHomeCard } from '../components/WrappedEntry.jsx'
import { DeloadCard } from '../components/DeloadCard.jsx'
import RecoveryHint from '../components/RecoveryHint.jsx'
import { ChallengesCard } from '../components/Challenges.jsx'
import { MeasurementsCard } from '../components/MeasurementsCard.jsx'
import { isOn } from '../lib/modules.js'
import { coachAvailable } from '../lib/coach.js'
import { DEMO } from '../lib/demo.js'
import { MOBILE } from '../lib/mobile.js'
import { Row, Section } from '../components/ui.jsx'
import { NumbersCard, PeriodToggle, WorkoutBarsCard, MusclesCard, QuoteCard, TipCard } from '../components/ProfileCards.jsx'
import { readPeriod, writePeriod } from '../lib/profile-summary.ts'
import { Arranged, CustomizeLink } from '../components/PageLayout.jsx'

export default function Profile() {
  const nav = useNavigate()
  const S = useStore(s => s.S)
  const user = useStore(s => s.user)
  const config = useStore(s => s.config)
  const coachMode = useStore(s => s.coachLocal?.mode)
  // The banner switched off and the sync stuck: a dot on the gear (Settings → Show connection status).
  const trouble = useConnectionTrouble()
  // This calendar week's workouts over the weekdays with a plan, or, in a coach week, the queue's
  // sessions and your own days together (lib/queue.js weekTally).
  const tally = weekTally(S, todayISO())
  const { done: doneThisWeek, planned: plannedPerWeek } = tally
  // The streak with its best run and freezes (lib/streak.js), read back from the workouts.
  const todayKey = todayISO()
  const streak = useMemo(() => streakInfo(S, todayKey), [S.workouts, S.weekStart, S.streakRule, S.recoverySessions, S.recoveryStreak, S.activities, S.activityStreak, todayKey]) // eslint-disable-line react-hooks/exhaustive-deps
  // The week or the month, for the numbers, the bars and the muscles together.
  const [period, setPeriod] = useState(readPeriod)
  const pickPeriod = p => { writePeriod(p); setPeriod(p) }
  const english = baseLang(getLang()) === 'en'
  // Settings → Modules (lib/modules.js): what a module switched off hides here.
  const on = id => isOn(S, id)
  const showCoach = on('coach') && coachAvailable(config, user, { demo: DEMO, mobile: MOBILE, coachMode })

  return <div className="narrow profile">
    <div className="hdr tab-hdr">
      <SeasonDeco spot="header-bats" />
      <div><h1>{user ? t('Hi {0}', user.name) : t('Profile')}</h1><div className="sub">{tn('{0} workout total', '{0} workouts total', S.workouts.length)}</div></div>
      <button className="iconbtn" data-tour="settings-gear" onClick={() => nav('/settings')} aria-label={trouble ? t('Settings') + ', ' + t('Connection problem') : t('Settings')}><Icon name="gear" />{trouble && <span className="tab-dot" aria-hidden="true" />}</button>
    </div>

    {/* December and January: the year in openGym is ready (lib/wrapped.js homeCardYear). */}
    {on('motivation') && <WrappedHomeCard S={S} />}

    {/* A new profile picks how forgiving its streak is, once, right under the plan it starts with
        (components/StreakRule.jsx). */}
    {on('motivation') && S.streakRuleAsk === true && !S.streakRule && <StreakRuleWelcome />}

    {/* The streak opens its calendar from its text (CardHead open); the weekly-sets line and the
        party banner are buttons of their own beside it, not inside a card that is a button. */}
    {/* The cards below the plan are yours to arrange: Customize at the end of the page
        (components/PageLayout.jsx). Each keeps its own rule for when it has something to say. */}
    {S.workouts.length > 0 && <PeriodToggle period={period} onChange={pickPeriod} />}
    <Arranged page="home" S={S} items={[
      // What you have done so far, and this week or month of it (components/ProfileCards.jsx).
      { id: 'numbers', node: <NumbersCard S={S} streak={streak} tally={tally} period={period} /> },
      { id: 'weeks', node: <WorkoutBarsCard S={S} period={period} planned={plannedPerWeek} /> },
      { id: 'weekmuscles', node: <MusclesCard S={S} period={period} onOpen={() => nav('/stats?section=lifts')} /> },
      // One of each a day (lib/daily-lines.ts). English only.
      { id: 'quote', node: english && <QuoteCard /> },
      { id: 'tip', node: english && <TipCard /> },
      // Monday: Your week; the 1st: Your month (lib/recap.js). Off in Settings → Look & Home.
      { id: 'recap', node: <RecapHomeCard S={S} /> },
      // What has rested and what is still recovering, kindly (lib/recovery-hint.js).
      { id: 'recovery', node: on('health') && <RecoveryHint S={S} /> },
      // A deload week now or next, or a lighter week suggested (lib/deload-cycle.js).
      { id: 'deload', node: <DeloadCard S={S} /> },
      // This month's three challenges and how far you are (lib/challenges.js).
      { id: 'challenges', node: <ChallengesCard S={S} /> },
      // Jump to the gym check-in cards (QR membership codes). Shown here as a quick tap on
      // arrival at the gym; folds away per user via the "Gym check-in" switch in Settings.
      { id: 'checkin', node: on('checkin') && (
        <div className="card tap-host checkin-card">
          <CardHead icon="qr" tint="var(--blue)" eyebrow={t('At the gym')} title={t('Check in')} open={{ onClick: () => nav('/checkin') }}
            action={<Icon name="chevronRight" className="chev" />} />
        </div>
      ) },
      { id: 'bodyweight', node: on('body') && <BodyWeightCard S={S} /> },
      // The measurements you track, last reading and a small line each (components/MeasurementsCard.jsx).
      { id: 'measurements', node: on('body') && <MeasurementsCard S={S} /> },
      { id: 'streak', node: on('motivation') ? <div className="card tap-host streak-card">
      <SeasonDeco spot="home-streak" />
      {/* in season, a Santa hat on the flame (components/Seasonal.jsx) */}
      <CardHead className="streak-head" glyph={<span className="streak-flame-wrap"><StreakFlame lit={streak.current > 0} /><SeasonDeco spot="streak-flame" /></span>}
        title={t('{0} week streak', streak.current)} open={{ onClick: () => calendarSheet(), haspopup: 'dialog' }}
        sub={<>{doneThisWeek}{plannedPerWeek ? ' / ' + plannedPerWeek : ''} {t('this week')} · {tn('{0} workout total', '{0} workouts total', S.workouts.length)}</>}
        action={<Icon name="calendar" className="chev" style={{ fontSize: 'var(--fs-title3)' }} />} />
      {(streak.best > 0 || streak.freezes > 0) && <div className="muted small card-head-indent streak-meta-line"><StreakMeta info={streak} /></div>}
      <StreakParty S={S} info={streak} tally={tally} />
      {/* Settings → Look & Home → Weekly sets on Home (lib/muscle-targets.js): the muscle with
          the most room this week, one tap from the Stats card. */}
      {/* Straight to Stats → Lifts, where the card is, not to the top of Overview (P5 deep link). */}
      {S.homeMuscleSets === true && <WeeklySetsHomeLine S={S} onOpen={() => nav('/stats?section=lifts')} />}
    </div>
      // Motivation off: no streak card, but the weekly sets line it carried keeps a card of its own.
      : S.homeMuscleSets === true && <div className="card wsets-solo"><WeeklySetsHomeLine S={S} onOpen={() => nav('/stats?section=lifts')} /></div> },
    ]} />
    <Section className="profile-links">
      <Row icon="calculator" title={t('Tools')} accessory="chevron" onClick={() => nav('/tools')} />
      {showCoach && <Row icon="sparkles" title={t('Coach')} accessory="chevron" onClick={() => nav('/coach')} />}
      {!DEMO && !(MOBILE && !user) && <Row icon="chat" title="Claude, ChatGPT, Gemini" accessory="chevron" onClick={() => nav('/assistants')} />}
    </Section>
    <CustomizeLink page="home" />
  </div>
}
