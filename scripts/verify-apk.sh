#!/usr/bin/env bash
set -euo pipefail
apk="${1:?Provide the APK path}"
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
[[ -n "$sdk" ]] || { echo "Set ANDROID_HOME"; exit 1; }
tools="$(find "$sdk/build-tools" -name aapt2 -type f | sort -V | tail -1)"
[[ -x "$tools" ]] || { echo "Android build tools missing"; exit 1; }
"${tools%/*}/apksigner" verify --verbose "$apk"
badging="$("$tools" dump badging "$apk")"
grep -q "package: name='com.srtristesad.tetefit.offline.test'" <<< "$badging"
permissions="$("$tools" dump permissions "$apk")"
for p in INTERNET ACCESS_NETWORK_STATE ACCESS_WIFI_STATE REQUEST_INSTALL_PACKAGES; do
  if grep -q "android.permission.$p" <<< "$permissions"; then
    echo "Unexpected network/install permission: $p"
    exit 1
  fi
done
grep -q "android.permission.POST_NOTIFICATIONS" <<< "$permissions"
# Confirm that the merged plugin registry does not contain Google's scanner.
plugins="$(unzip -p "$apk" assets/capacitor.plugins.json)"
if grep -qi mlkit <<< "$plugins"; then echo "Unexpected ML Kit plugin"; exit 1; fi
echo "APK signature, package, permissions and plugin registry verified."
