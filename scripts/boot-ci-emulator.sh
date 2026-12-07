#!/usr/bin/env bash
# Boot only the fresh CI device. Report startup failure instead of waiting for a dead emulator.
set -euo pipefail
[[ "${CI:-}" == true && "${ANDROID_SERIAL:-}" == emulator-5554 ]] || { echo "CI emulator required" >&2; exit 2; }
: "${ANDROID_AVD_HOME:?Set the AVD directory}"
out=android-startup-report
mkdir -p "$out"
emu="$ANDROID_HOME/emulator/emulator"
"$emu" -list-avds | tee "$out/avds.txt"
grep -Fxq tetefit-ci "$out/avds.txt"
adb start-server
"$emu" -avd tetefit-ci -port 5554 -no-window -no-audio -no-snapshot -no-boot-anim -gpu swiftshader_indirect > "$out/emulator.txt" 2>&1 &
pid=$!
cleanup() {
  adb -s "$ANDROID_SERIAL" emu kill >/dev/null 2>&1 || true
  kill "$pid" >/dev/null 2>&1 || true
}
trap cleanup EXIT
ready=false
for ((i=0; i<120; i++)); do
  if ! kill -0 "$pid" 2>/dev/null; then
    echo "Emulator exited before Android booted" >&2
    cat "$out/emulator.txt" >&2
    exit 1
  fi
  state="$(timeout 5s adb -s "$ANDROID_SERIAL" get-state 2>/dev/null || true)"
  if [[ "$state" == device ]]; then
    boot="$(timeout 5s adb -s "$ANDROID_SERIAL" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r' || true)"
    if [[ "$boot" == 1 ]]; then ready=true; break; fi
  fi
  sleep 5
done
if [[ "$ready" != true ]]; then
  echo "Android boot did not complete" >&2
  tail -n 100 "$out/emulator.txt" >&2
  exit 1
fi
bash scripts/test-android-startup.sh dist/TeteFit-debug.apk "$out"
