# Copy for Claude, paste from Claude

The training log stays on the phone. The user carries one workout at a time to Claude, and gets the
next one back as a file or as text. The app sends nothing.

1. History, the **...** on a workout (or Workout options in its sheet), **Copy for Claude**: that one
   workout as text.
2. Paste it in a chat with Claude. The text has no instructions: Claude needs to know this page.
3. Open the `.colossus` file Claude answers with, and the workout starts. Or copy the answer and use
   the paste button beside **Start an empty workout**: the app shows the workout, and
   **Save as next workout** keeps it for whenever you train next (14 days) or for its date.

Settings → Workout → **Buttons for Claude** hides both.

## As a file (Android)

Tap the file, or share it to Colossus: the workout starts at once, without the check-in or weigh-in, whether or not the buttons are shown.

- The file holds the JSON object below and is named like `push-day.colossus`. Text around the object does
  no harm, so sharing Claude's whole answer as text works too. At most 256 KB.
- With a `date` other than today it is saved for that day instead of started.
- Opening the same file again works: a template it made is used again, not made twice, and while
  that workout is running the app goes back to it.
- With another workout already running, or when the file does not fit, the paste sheet opens and shows it;
  the running workout is not touched.
- Android goes by the type another app gives a file, not only by its ending. It knows no type for
  `.colossus`, so most apps call it "a file" (octet-stream), which few apps besides Colossus open. An
  app that calls it text or JSON can still offer others. Android remembers "Always" per type.
- Colossus also takes JSON, plain text and unnamed files. One without a workout in it only says so.
- An app that cannot open the file: save it, then **Paste from Claude → Pick a file**.

`WorkoutFilePlugin.java` reads what Android hands over, `frontend/src/lib/workout-file.js` listens,
and `openWorkoutText` in `ClaudeShare.jsx` starts it.

Code: `frontend/src/lib/claude-share.ts` (both formats), `frontend/src/lib/next-workout.ts` (saving),
`frontend/src/components/ClaudeShare.jsx` (the buttons and the sheet).

## What the copied text holds

```
Colossus workout: Push, 2026-12-22, 62 min, kg
Note: Slept badly
Barbell Bench Press [0025]: 40x5w, 60x8 RIR2, 60x7 F | plan 2x8 at 60 | record | note: grip slipped
```

One workout and nothing else: done sets with warm-ups, what was planned, records, notes, length.

`60x8` is weight x reps in the unit on the first line. `bw` bodyweight, `w` warm-up, `F` to failure,
`RIR2` / `RPE8` effort, `20x8>15x6` a drop set, `L10x8/R10x7` both sides, `[0025]` an exercise id.

## The answer

One JSON object anywhere in the answer:

```json
{"gymplan":1,"template":"Push","unit":"kg","note":"All sets reached 8, so 2.5 kg more.",
 "exercises":[{"id":"0025","rest":150,"sets":["40x5w","62.5x8","62.5x8","62.5x8"]}]}
```

| Field | |
|---|---|
| `gymplan` | always 1 |
| `template` or `new` | the name (or id) of a template the app has, or the name of a new one to make. Never both |
| `unit` | `kg` or `lb`, required |
| `exercises[].id` | an exercise of that template. An id is safest; a name must be the app's own, or with `new` one it can find |
| `exercises[].sets` | `60x8`, `bwx10`, `30s`, `10x30s`; a trailing `w` is a warm-up. 1 to 20, warm-ups first |
| `exercises[].rest` | seconds after each set, 0 to 900, optional |
| `exercises[].optional` | `true` marks the exercise as optional in the template, `false` as a must; left out, it stays as it is |
| `note` | why, shown before saving. Optional |
| `date` | `YYYY-MM-DD`, only for a workout meant for one day |

A `new` name that exists already is taken as that template when it holds exactly these exercises,
and refused when it does not. Exercises left out open as the template has them. Cardio and per-side exercises cannot be set.
Everything is checked before anything is saved: an unknown field, exercise, unit or set refuses the
whole block, and the sheet offers the reasons to copy back. The template, its progression and the
history are never changed. A new plan replaces the one still waiting.

## Analyzing it

- Compare the workout with its plan first, then with the earlier ones pasted in the same chat.
- Go up when every work set reached the top of its reps with effort to spare: the smallest step the
  exercise allows (often 2.5 kg, 1 to 2 kg for dumbbells and small lifts).
- Hold when the reps were mixed. Go down 5 to 10 % after two or three sessions that got worse.
- One bad day with a reason in the notes (sleep, pain) is not a trend. Pain means a change of
  exercise or less load, never more.
- The next workout is usually the template done longest ago. Use the exercises and ids from the last
  time it was pasted. When it never was, ask for it, or make one with `new`.
- When the app refuses a template or an exercise, the reason it copies names the ones it has.
