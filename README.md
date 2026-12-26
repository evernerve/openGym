<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/media/hero-dark.webp">
    <img src="docs/media/hero-light.webp" width="100%" alt="Colossus. A little more than last time. Three phones show the charts of a lift, a workout with a ticked set and its rest, and a finished workout with three stars.">
  </picture>
</p>

<p align="center">
  <a href="docs/media/film.mp4"><b>Watch the film</b></a> ·
  <a href="https://github.com/evernerve/openGym/releases/latest">Get the APK</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#build-it-yourself">Build it</a>
</p>

Colossus is a workout log for Android, based on [openGym](https://github.com/DuarteSantos8/openGym) by Duarte Santos.

## Why

You are standing at the bar and the only question is what you lifted last time. Most apps answer it
three taps deep, behind an account. Colossus puts last time beside today, in every row, and then gets
out of the way.

## Demo

<a href="docs/media/film.mp4"><img src="docs/media/loop.webp" width="100%" alt="A small blue plate slides onto a loaded barbell: 75 last time, 77.5 today. Then a set is ticked and the rest runs, and typing 80 puts 25 and 5 on each side."></a>

**[Watch the 36-second film](docs/media/film.mp4)** (1080p, 60 fps, no sound)

<img src="docs/media/store/1.webp" width="32%" alt="A little more than last time."> <img src="docs/media/store/2.webp" width="32%" alt="Lift. Tick. Rest."> <img src="docs/media/store/3.webp" width="32%" alt="Type 80. Load 25 and 5.">
<img src="docs/media/store/4.webp" width="32%" alt="Five records on a Monday."> <img src="docs/media/store/5.webp" width="32%" alt="Watch it climb."> <img src="docs/media/store/6.webp" width="32%" alt="No account. No cloud. Just lift.">

The screens are the real app, filmed in a browser with an invented training history. The barbell is a 3D model.
The licensed exercise pictures are left out of every image here.

## What it does

- **Last time, in every row.** The table shows what you did in the same set last time. A tap takes it over.
- **Tick, and the rest starts.** It runs as a bar under the set it follows, and ends with a sound you choose from 39 recordings.
- **Change one, change the rest.** A new weight or rep count carries on to the open sets below it.
- **The plates, worked out.** 80 kg reads "25 + 5 per side on a 20 kg bar".
- **Supersets by ticking.** Tick the exercises you do back to back. The app brings them together.
- **One page per exercise.** About, history, charts and records.
- **Yours to arrange.** Themes, layouts, the order of every menu, and titles you can pull down to your thumb.
- **A proper ending.** Three stars, confetti and a map of what you trained.

## How it works

Colossus changes the part you touch. openGym's engine underneath decides the next weight, the plates and the records.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/media/diagrams/engine-dark.webp">
  <img src="docs/media/diagrams/engine-light.webp" width="100%" alt="New in Colossus: one-page workout, supersets by ticking, exercise page, workouts from Claude. From openGym: progression rules, plates and warm-ups, 5,632 exercises, history and records.">
</picture>

### What to lift next

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/media/diagrams/next-dark.webp">
  <img src="docs/media/diagrams/next-light.webp" width="100%" alt="After 77.5 kg for 4 sets of 8: every rep done gives 80 kg, one or two misses stay at 77.5 kg, a third miss in a row goes back to 70 kg.">
</picture>

### Workouts from Claude

Copy a workout, talk it over in a chat, and open the answer as the next one. The format is in
[docs/CLAUDE_SHARE.md](docs/CLAUDE_SHARE.md).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/media/diagrams/claude-dark.webp">
  <img src="docs/media/diagrams/claude-light.webp" width="100%" alt="The copied workout goes to a Claude chat, the answer comes back as a .colossus file, the app checks it, and then the workout starts. If something does not fit, the app gives reasons to copy back.">
</picture>

### Where your data is

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/media/diagrams/privacy-dark.webp">
  <img src="docs/media/diagrams/privacy-light.webp" width="100%" alt="The log stays on the phone. The app's page cannot load anything from the network. A workout goes to Claude only when you copy and paste it, and GitHub is asked for a new version only when you tap Check.">
</picture>

## Get it

Android 7 or newer: download the APK from the [latest release](https://github.com/evernerve/openGym/releases/latest)
and open it. Later versions install from Settings, About & updates
([how updates work](docs/COLOSSUS_UPDATES.md)). It installs beside openGym and starts empty; a backup file brings your
workouts over.

## Build it yourself

React 19, Vite and Zustand, wrapped with Capacitor. Node 22.

```bash
cd frontend
npm ci
VITE_DEMO=1 npm run dev   # in the browser, with twelve weeks of sample training
npm test                  # the frontend suite
```

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) is the map of the code and [docs/MOBILE.md](docs/MOBILE.md) covers the
Android build. The server, watch and iPhone parts of openGym are still in this repository but are not part of Colossus;
[openGym's own README](https://github.com/DuarteSantos8/openGym#readme) describes them.

The film, the pictures and the diagrams are made by the scripts in [tools/film](tools/film).

## Licence and credits

Colossus is a modified version of [openGym](https://github.com/DuarteSantos8/openGym) 1.4.7, © 2026 Duarte Santos, and
like it is licensed under the [GNU AGPL v3.0](LICENSE). It is not published by, or connected with, openGym's author. If
you want a gym tracker you can host yourself, with iPhone and watch apps, get openGym.

The exercise pictures and animations are © Aliaksandr Makatserchyk, [Gym visual](https://gymvisual.com/), and are **not**
covered by the AGPL. The body diagram comes from [MuscleMap](https://github.com/melihcolpan/MuscleMap) by Melih Colpan
(MIT). Sounds, exercise text and everything else: [NOTICE.md](NOTICE.md).
