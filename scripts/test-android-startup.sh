#!/usr/bin/env bash
# Fresh CI emulator only. Never clears or replaces a real user's installation.
set -euo pipefail
apk="${1:?Provide the experimental APK path}"
serial="${ANDROID_SERIAL:-}"
[[ "${CI:-}" == true && "$serial" =~ ^emulator-[0-9]+$ ]] || { echo "Fresh CI emulator required" >&2; exit 2; }
adb_cmd=(adb -s "$serial")
pkg=com.srtristesad.tetefit.offline.test
out="${2:-android-startup-report}"
mkdir -p "$out"
capture() {
  "${adb_cmd[@]}" exec-out screencap -p > "$out/screen.png" || true
  "${adb_cmd[@]}" logcat -d -b crash > "$out/crash.txt" || true
  "${adb_cmd[@]}" shell dumpsys activity activities > "$out/activities.txt" || true
}
trap capture EXIT
[[ "$("${adb_cmd[@]}" shell getprop ro.kernel.qemu | tr -d '\r')" == 1 ]] || { echo "Not an emulator" >&2; exit 2; }
if "${adb_cmd[@]}" shell pm list packages "$pkg" | tr -d '\r' | grep -Fxq "package:$pkg"; then
  echo "Expected a fresh emulator without TeteFit installed" >&2; exit 2
fi
bash scripts/verify-apk.sh "$apk"
"${adb_cmd[@]}" install "$apk"
"${adb_cmd[@]}" shell svc wifi disable
"${adb_cmd[@]}" shell svc data disable
"${adb_cmd[@]}" shell input keyevent 82
"${adb_cmd[@]}" logcat -c
"${adb_cmd[@]}" shell am start -W -n "$pkg/ch.duartesantos.opengym.MainActivity" | tee "$out/launch.txt"
grep -q 'Status: ok' "$out/launch.txt"
ready=false
for attempt in $(seq 1 15); do
  if timeout 15s "${adb_cmd[@]}" shell uiautomator dump /sdcard/tetefit-startup.xml >/dev/null 2>&1 &&
      "${adb_cmd[@]}" pull /sdcard/tetefit-startup.xml "$out/ui.xml" >/dev/null 2>&1; then
    if grep -Fq 'Seus treinos, agenda e hist' "$out/ui.xml" &&
       grep -Fq 'somente neste celular' "$out/ui.xml"; then
      ready=true
      break
    fi
  fi
  sleep 3
done
[[ "$ready" == true ]] || { echo "Offline onboarding did not become visible" >&2; exit 1; }
"${adb_cmd[@]}" shell pidof "$pkg" | grep -Eq '[0-9]+'
sleep 5
"${adb_cmd[@]}" shell pidof "$pkg" | grep -Eq '[0-9]+'
"${adb_cmd[@]}" logcat -d -b crash > "$out/crash.txt"
if grep -Fq "$pkg" "$out/crash.txt"; then
  echo "Application crash detected" >&2; exit 1
fi
echo "TeteFit offline onboarding rendered on a fresh Android emulator."
