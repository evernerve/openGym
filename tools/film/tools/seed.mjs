// The invented profile: the demo build's own twelve weeks, seen in the look new profiles get.
export function seed() {
  const S = JSON.parse(localStorage.gym_state_v1);
  Object.assign(S, { workoutView: 'compact', effort: null, weighIn: false, checkIn: false, showWeightCard: false, restSec: 90, hints: { all: 1 } });
  S.modules = { ...(S.modules || {}), seasonal: false };
  for (const w of S.workouts) for (const e of w.entries) for (const x of e.sets) { delete x.rir; delete x.rpe; }
  localStorage.gym_state_v1 = JSON.stringify(S);
  location.reload();
}
