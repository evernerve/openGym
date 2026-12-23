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

Raef chose public releases on 2026-12-23. Each carries NOTICE.md and LICENSE: the exercise animations
are licensed, not free.

1. Push the commit to its pull request and wait for a green **Tests** run.
2. Tag it with the next number, with what changed as `- ` lines in the tag's message, and push the tag:

   ```bash
   git tag -a colossus-1.4.7-3 -m "- Faster tab switching" && git push origin colossus-1.4.7-3
   ```

The tag is openGym's version from `package.json`, then the release number. `colossus-release.yml` builds
the `personal` debug APK, checks it (`scripts/android/check-personal.sh`) and publishes it.

- The number must go up. The version code is 100000 + the number, and Android refuses a lower one: a
  test build from the Tests workflow (20059) no longer installs over a release.
- Always the committed `debug.keystore` and the package `com.evernerve.colossus.offline.test`. With
  another key or package Android will not update the app that holds the workouts.
