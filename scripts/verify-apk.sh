#!/usr/bin/env bash
set -euo pipefail
apk="${1:?Provide the APK path}"
mode="${2:-debug}"
case "$mode" in
  debug) package=com.srtristesad.tetefit.offline.test ;;
  release) package=com.srtristesad.tetefit.offline ;;
  *) echo "Unknown APK verification mode" >&2; exit 2 ;;
esac
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
[[ -n "$sdk" ]] || { echo "Set ANDROID_HOME"; exit 1; }
tools="$(find "$sdk/build-tools" -name aapt2 -type f | sort -V | tail -1)"
[[ -x "$tools" ]] || { echo "Android build tools missing"; exit 1; }
"${tools%/*}/apksigner" verify --verbose "$apk"
badging="$("$tools" dump badging "$apk")"
grep -Fq "package: name='$package'" <<< "$badging"
if [[ "$mode" == release ]]; then
  expected="${3:?Provide expected release version code}"
  grep -Fq "versionCode='$expected'" <<< "$badging"
  if grep -q '^application-debuggable' <<< "$badging"; then
    echo "Release APK is debuggable" >&2; exit 1
  fi
  "${tools%/*}/zipalign" -c -P 16 4 "$apk"
fi
permissions="$("$tools" dump permissions "$apk")"
for p in INTERNET ACCESS_NETWORK_STATE ACCESS_WIFI_STATE REQUEST_INSTALL_PACKAGES; do
  if grep -q "android.permission.$p" <<< "$permissions"; then
    echo "Unexpected network/install permission: $p"
    exit 1
  fi
done
for p in POST_NOTIFICATIONS SCHEDULE_EXACT_ALARM RECEIVE_BOOT_COMPLETED FOREGROUND_SERVICE_MEDIA_PLAYBACK WAKE_LOCK; do
  grep -q "android.permission.$p" <<< "$permissions" || { echo "Missing alarm permission: $p"; exit 1; }
done
manifest="$("$tools" dump xmltree "$apk" --file AndroidManifest.xml)"
for component in 'TeteAlarmPlugin$AlarmReceiver' 'TeteAlarmPlugin$RingService'; do
  grep -Fq "$component" <<< "$manifest" || { echo "Missing native alarm component: $component"; exit 1; }
done
# Confirm that the merged plugin registry does not contain Google's scanner.
plugins="$(unzip -p "$apk" assets/capacitor.plugins.json)"
if grep -qi mlkit <<< "$plugins"; then echo "Unexpected ML Kit plugin"; exit 1; fi
echo "APK signature, package, permissions and plugin registry verified."
