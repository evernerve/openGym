# Updating Colossus from inside the app

Settings → About & updates → **Check for updates** asks GitHub for this repository's latest release,
shows what changed, downloads the APK, checks it against its SHA-256 and opens Android's installer.
The first time, Android asks to allow Colossus to install apps. The workouts stay.

The releases are in a private repository, `evernerve/colossus-releases`, because they carry the
licensed exercise animations (NOTICE.md) and Colossus is for private use.

## The token

On GitHub: Settings → Developer settings → Fine-grained tokens → Generate new token. Only select
repositories: `colossus-releases`. Repository permissions: Contents, Read-only. Nothing else. Then in
the app: Settings → About & updates → **GitHub token**. Saving an empty field forgets it.

It is typed into a dialog of the phone's own, so the page never sees it. `GitHubReleasesPlugin` keeps
it encrypted with a key in the Android Keystore, outside the app's backups and Android's, and sends it
to api.github.com for that one repository only.

## What it means for the network

Only the `personal` build has the updater. It is openGym Offline in everything else:

- GitHub hears from the app when **Check for updates** or the update is tapped, never by itself. It
  sees what any website sees (the address of the connection, the app's version), and no training data.
- The page cannot reach the network at all (`PageNetworkPlugin`). Only native code can, and the parts
  that would use it (sync, Coach, webhooks...) are hidden, as in the offline build.
- openGym Offline is guaranteed by Android, as it has no internet permission. This build has the
  permission, so here it is the code that keeps to it. Settings → Network log lists every request.

## Making a release

1. Push the commit to its pull request here and wait for a green **Tests** run.
2. In `colossus-releases`, run the **Release** workflow with the full commit SHA, the next number and what
   changed as `- ` lines. It is kept here as `contrib/colossus-releases/release.yml`.

It builds the `personal` debug APK, checks it (`scripts/android/check-personal.sh`) and publishes it as
`colossus-<openGym version>-<number>`.

- The number must go up. The version code is 100000 + the number, and Android refuses a lower one: a
  test build from the Tests workflow (20059) no longer installs over a release.
- Always the committed `debug.keystore` and the package `com.evernerve.colossus.offline.test`. With
  another key or package Android will not update the app that holds the workouts.
