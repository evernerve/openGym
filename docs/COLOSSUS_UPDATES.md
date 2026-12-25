# Updating Colossus from inside the app

Settings → About & updates → **Check for updates** asks GitHub for this repository's latest release,
shows what changed, downloads the APK, checks it against its SHA-256 and opens Android's installer.
The first time, Android asks to allow Colossus to install apps. The workouts stay.

No GitHub token: the repository is public, so its releases are too.

## What it means for the network

Only the `personal` build has the updater. It is openGym Offline in everything else:

- GitHub hears from the app when **Check for updates** or the update is tapped, never by itself. It
  sees what any website sees (the address of the connection, the app's version), and no training data.
- The page cannot reach the network at all (`PageNetworkPlugin`). Only native code can, and the parts
  that would use it (sync, Coach, webhooks...) are hidden, as in the offline build.
- openGym Offline is guaranteed by Android, as it has no internet permission. This build has the
  permission, so here it is the code that keeps to it. Settings → Network log lists every request.

## Making a release

Public releases were chosen on 2026-12-23. Each carries NOTICE.md and LICENSE: the exercise animations
are licensed, not free.

Run the **Tests** workflow by hand on the branch, with the next number and what changed as `- ` lines:

```bash
gh api -X POST repos/evernerve/openGym/actions/workflows/test.yml/dispatches -f ref=<branch> \
  -f 'inputs[release]=3' -f 'inputs[notes]=- Faster tab switching'
```

When every test has passed, `colossus-release.yml` builds the `personal` debug APK, checks it
(`scripts/android/check-personal.sh`) and publishes it as `colossus-<openGym version>-<number>`.

- The number must go up. The version code is 100000 + the number, and Android refuses a lower one: the
  `opengym-offline-debug-apk` of the Tests workflow (20059) no longer installs over a release.
- Always the committed `debug.keystore` and the package `com.evernerve.colossus.offline.test`. With
  another key or package Android will not update the app that holds the workouts.

## Trying a build without a release

Run the **Tests** workflow by hand without a number and download its `colossus-apk` (kept 7 days, a zip
with the APK in it). It carries the last release's number, so it installs over that release and over
older builds, keeps the workouts, and the next release installs over it. The app shows that release's
version and finds nothing newer until the next one is out.
