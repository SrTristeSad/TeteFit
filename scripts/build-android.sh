#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mode="${1:-debug}"
if [[ "$mode" != debug && "$mode" != release ]]; then
  echo "Usage: bash scripts/build-android.sh [debug|release]" >&2
  exit 2
fi
if [[ "$mode" == release ]]; then
  : "${TETEFIT_KEYSTORE:?Set an absolute path to your private keystore}"
  : "${TETEFIT_KEY_ALIAS:?Set the private key alias}"
  : "${TETEFIT_KEYSTORE_PASSWORD:?Set the keystore password in the environment}"
  : "${TETEFIT_VERSION_CODE:?Set an increasing integer version code (at least 58)}"
  [[ "$TETEFIT_KEYSTORE" = /* && -f "$TETEFIT_KEYSTORE" ]] || { echo "Private keystore path invalid" >&2; exit 2; }
  [[ "$TETEFIT_VERSION_CODE" =~ ^[1-9][0-9]{0,9}$ ]] && (( TETEFIT_VERSION_CODE >= 58 && TETEFIT_VERSION_CODE <= 2100000000 )) || { echo "Invalid version code" >&2; exit 2; }
  export TETEFIT_KEY_PASSWORD="${TETEFIT_KEY_PASSWORD:-$TETEFIT_KEYSTORE_PASSWORD}"
fi
if [[ ! -d upstream/.git ]]; then bash scripts/import-upstream.sh; fi
if [[ -n "${TETEFIT_VIDEO_DIR:-}" || -n "${TETEFIT_VIDEO_MAP:-}" ]]; then
  echo "External video library retired; use the original openGym catalogue." >&2
  exit 1
fi
python3 scripts/apply-overlay.py
cd upstream/frontend
npm ci --no-audit --no-fund
# Android-only sync; avoids requiring Xcode/CocoaPods on Linux or Windows.
# A private, licensed 1080px animated WebP set may be supplied locally.
# Never claim 1080px for the public 180px source files.
if [[ -n "${TETEFIT_MEDIA_1080_DIR:-}" ]]; then
  export APP_MEDIA_DIR="$(cd "$TETEFIT_MEDIA_1080_DIR" && pwd)"
  python3 ../../scripts/verify-media-1080.py "$APP_MEDIA_DIR"
  export VITE_CLIP_EXT=webp VITE_BUILTIN_CLIP_PX=1080
else
  unset APP_MEDIA_DIR VITE_CLIP_EXT VITE_BUILTIN_CLIP_PX
  echo "Public non-commercial build: original 180px animations (1080px media not supplied)."
fi
VITE_MOBILE=1 npx vite build
node scripts/check-season-clock.mjs dist
node ../scripts/catalogue/stage-media.mjs dist
npx cap sync android
# Check only the Android bundle; do not require a synced iOS project.
node --input-type=module -e "import {checkCopy} from './scripts/check-mobile-bundle.mjs'; import {checkAppMedia,loadCatalogue} from './scripts/check-app-media.mjs'; const dirs=['dist','android/app/src/main/assets/public']; const db=await loadCatalogue(); const errors=dirs.flatMap(d=>[...checkCopy(d),...checkAppMedia(d,db)]); if(errors.length){console.error(errors.join('\\n'));process.exit(1)}"
cd android
# Use upstream's offline flavour: Android removes INTERNET permission.
if [[ "$mode" == release ]]; then
  bash gradlew -PtetefitPhoneOnly=true :app:assembleOfflineRelease "-PtetefitVersionCode=$TETEFIT_VERSION_CODE"
else
  bash gradlew -PtetefitPhoneOnly=true :app:assembleOfflineDebug
fi
cd ../../..
mkdir -p dist
if [[ "$mode" == release ]]; then
  sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
  [[ -n "$sdk" ]] || { echo "Set ANDROID_HOME" >&2; exit 1; }
  aapt="$(find "$sdk/build-tools" -name aapt2 -type f | sort -V | tail -1)"
  tools="${aapt%/*}"
  unsigned=upstream/frontend/android/app/build/outputs/apk/offline/release/app-offline-release-unsigned.apk
  test -f "$unsigned"
  temp="$(mktemp -d)"
  trap 'rm -rf "$temp"' EXIT
  "$tools/zipalign" -P 16 -f 4 "$unsigned" "$temp/aligned.apk"
  "$tools/apksigner" sign --ks "$TETEFIT_KEYSTORE" --ks-key-alias "$TETEFIT_KEY_ALIAS" \
    --ks-pass env:TETEFIT_KEYSTORE_PASSWORD --key-pass env:TETEFIT_KEY_PASSWORD \
    --out "$temp/TeteFit.apk" "$temp/aligned.apk"
  bash scripts/verify-apk.sh "$temp/TeteFit.apk" release "$TETEFIT_VERSION_CODE"
  mv "$temp/TeteFit.apk" dist/TeteFit.apk
  echo "APK: dist/TeteFit.apk"
else
  apk=upstream/frontend/android/app/build/outputs/apk/offline/debug/app-offline-debug.apk
  test -f "$apk"
  cp "$apk" dist/TeteFit-debug.apk
  bash scripts/verify-apk.sh dist/TeteFit-debug.apk
  echo "APK: dist/TeteFit-debug.apk"
fi
