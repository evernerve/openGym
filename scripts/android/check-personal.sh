#!/usr/bin/env bash
# Checks an APK of Raef's Colossus (flavour "personal", app/build.gradle, docs/COLOSSUS_UPDATES.md)
# is one the phone can install over the last: the package, the committed test key and, for a
# release, its version code. Also that it can update itself and brought nothing from Google Play
# services or Garmin along. Needs ANDROID_HOME.
#
#   scripts/android/check-personal.sh app.apk [release number]
set -euo pipefail
apk=${1:?APK}; build=${2:-}
[ -f "$apk" ] || { echo "no such APK: $apk"; exit 2; }
ks="$(dirname "$0")/../../frontend/android/app/debug.keystore"
bt=$(ls -d "${ANDROID_HOME:?set ANDROID_HOME}"/build-tools/* | sort -V | tail -1)

fail=0
no() { echo "$apk: $1"; fail=1; }
badging=$("$bt/aapt2" dump badging "$apk")
grep -q "^package: name='com.evernerve.colossus.offline.test'" <<<"$badging" || no "not the package on the phone (com.evernerve.colossus.offline.test)"
if [ -n "$build" ]; then
  grep -q "versionCode='$((100000 + build))'" <<<"$badging" || no "its version code is not $((100000 + build))"
fi
for p in INTERNET REQUEST_INSTALL_PACKAGES; do
  grep -q "uses-permission: name='android.permission.$p'" <<<"$badging" || no "does not ask for $p, so it cannot update itself"
done
manifest=$("$bt/aapt2" dump xmltree --file AndroidManifest.xml "$apk")
if grep -qE 'com\.google\.(android\.gms|mlkit|firebase)|com\.garmin' <<<"$manifest"; then no "the manifest names Google Play services or Garmin"; fi
if unzip -p "$apk" assets/capacitor.plugins.json | grep -c mlkit >/dev/null; then no "capacitor.plugins.json still lists the ML Kit plugin"; fi

want=$(keytool -list -v -keystore "$ks" -storepass android -alias androiddebugkey 2>/dev/null | sed -n 's/.*SHA256: //p' | head -1 | tr -d ':' | tr 'A-F' 'a-f')
got=$("$bt/apksigner" verify --print-certs "$apk" | sed -n 's/.*certificate SHA-256 digest: //p' | sort -u)
[ -n "$want" ] && [ "$want" = "$got" ] || no "not signed with frontend/android/app/debug.keystore"

[ "$fail" = 0 ] && echo "$apk: installs over the Colossus on the phone and updates itself"
exit "$fail"
