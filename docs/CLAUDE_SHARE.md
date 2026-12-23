# Copy for Claude, paste from Claude

The training log stays on the phone. Two buttons on the Workout tab carry it to Claude and back, and
the clipboard is the only connection: the app sends nothing.

1. **Copy for Claude** copies, in one tap, the last workout and what is needed to judge it, as text.
2. Paste it in a chat with Claude. The text ends with how to answer, so any chat can do it.
3. Copy Claude's answer, whole, tap **Paste from Claude** and paste it there. The app shows the workout.
4. **Save as next workout** puts it on the Workout tab for whenever you train next (14 days), or
   on its date. **Start workout** saves it and starts it.

Settings → Workout → **Buttons for Claude** hides both buttons.

## As a file (Android)

Claude can also hand over a file. Tap it and choose Colossus, or share it to Colossus: the workout
starts at once, without the check-in or weigh-in, whether or not the buttons are shown.

- The file holds the JSON object below and is named like `push-day.json`. Text around the object does
  no harm, so sharing Claude's whole answer as text works too. At most 256 KB.
- With a `date` other than today it is saved for that day instead of started.
- Opening the same file again works: a template it made is used again, not made twice, and while
  that workout is running the app goes back to it.
- With another workout already running, or when the file does not fit, the paste sheet opens and shows it;
  the running workout is not touched.
- Android offers Colossus for every JSON, plain text and unnamed file, because apps label the same
  file differently. One without a workout in it only says so.
- An app that cannot open the file: save it, then **Paste from Claude → Pick a file**.

`WorkoutFilePlugin.java` reads what Android hands over, `frontend/src/lib/workout-file.js` listens,
and `openWorkoutText` in `ClaudeShare.jsx` starts it.

Code: `frontend/src/lib/claude-share.ts` (both formats), `frontend/src/lib/next-workout.ts` (saving),
`frontend/src/components/ClaudeShare.jsx` (the buttons and the sheet).

## What the copied text holds

At most about 14,000 characters; it looks back over fewer sessions when it would be longer.

- **LAST WORKOUT**: every done set with warm-ups, what was planned, records, notes, length.
- **EARLIER SESSIONS**: up to five earlier sessions of each exercise in the last workout and the
  templates, work sets only, newest first.
- **TEMPLATES**: up to ten, with ids; the one planned next is marked.
- **RECENT WORKOUTS** and **BODY WEIGHT**, then **HOW TO ANSWER**.

`60x8` is weight x reps in the unit named at the top. `bw` bodyweight, `w` warm-up, `F` to failure,
`RIR2` / `RPE8` effort, `20x8>15x6` a drop set, `L10x8/R10x7` both sides, `[0025]` an exercise id.

## The answer

One JSON object anywhere in the answer:

```json
{"gymplan":1,"template":"r1","unit":"kg","note":"All sets reached 8, so 2.5 kg more.",
 "exercises":[{"id":"0025","rest":150,"sets":["40x5w","62.5x8","62.5x8","62.5x8"]}]}
```

| Field | |
|---|---|
| `gymplan` | always 1 |
| `template` or `new` | the id of a template, or the name of a new one to make. Never both |
| `unit` | `kg` or `lb`, required |
| `exercises[].id` | an exercise of that template. With `new`, an id or a plain name |
| `exercises[].sets` | `60x8`, `bwx10`, `30s`, `10x30s`; a trailing `w` is a warm-up. 1 to 20, warm-ups first |
| `exercises[].rest` | seconds after each set, 0 to 900, optional |
| `note` | why, shown before saving. Optional |
| `date` | `YYYY-MM-DD`, only for a workout meant for one day |

A `new` name that exists already is taken as that template when it holds exactly these exercises,
and refused when it does not. Exercises left out open as the template has them. Cardio and per-side exercises cannot be set.
Everything is checked before anything is saved: an unknown field, exercise, unit or set refuses the
whole block, and the sheet offers the reasons to copy back. The template, its progression and the
history are never changed. A new plan replaces the one still waiting.

## Analyzing it

- Compare the last workout with its plan first, then with the earlier sessions of each exercise.
- Go up when every work set reached the top of its reps with effort to spare: the smallest step the
  exercise allows (often 2.5 kg, 1 to 2 kg for dumbbells and small lifts).
- Hold when the reps were mixed. Go down 5 to 10 % after two or three sessions that got worse.
- One bad day with a reason in the notes (sleep, pain) is not a trend. Pain means a change of
  exercise or less load, never more.
- The next workout is the template marked "planned next", else the one done longest ago.
