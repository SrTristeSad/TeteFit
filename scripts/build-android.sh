#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ ! -d upstream/.git ]]; then bash scripts/import-upstream.sh; fi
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
# The optional video source must be a local copy with separately confirmed media rights.
# The public build remains offline and contains no remote URLs.
node ../../scripts/prepare-video-library.mjs "$PWD" "${TETEFIT_VIDEO_DIR:-}" "${TETEFIT_VIDEO_MAP:-}"
VITE_MOBILE=1 npx vite build
node scripts/check-season-clock.mjs dist
node ../scripts/catalogue/stage-media.mjs dist
if [[ -n "${TETEFIT_VIDEO_DIR:-}" ]]; then
  node ../../scripts/stage-video-library.mjs "$PWD" "$TETEFIT_VIDEO_DIR"
fi
npx cap sync android
# Check only the Android bundle; do not require a synced iOS project.
node --input-type=module -e "import {checkCopy} from './scripts/check-mobile-bundle.mjs'; import {checkAppMedia,loadCatalogue} from './scripts/check-app-media.mjs'; const dirs=['dist','android/app/src/main/assets/public']; const db=await loadCatalogue(); const errors=dirs.flatMap(d=>[...checkCopy(d),...checkAppMedia(d,db)]); if(errors.length){console.error(errors.join('\\n'));process.exit(1)}"
cd android
# Use upstream's offline flavour: Android removes INTERNET permission.
bash gradlew :app:assembleOfflineDebug
cd ../../..
mkdir -p dist
apk=upstream/frontend/android/app/build/outputs/apk/offline/debug/app-offline-debug.apk
test -f "$apk"
cp "$apk" dist/TeteFit-debug.apk
bash scripts/verify-apk.sh dist/TeteFit-debug.apk
python3 scripts/verify-video-apk.py upstream/frontend dist/TeteFit-debug.apk
echo "APK: dist/TeteFit-debug.apk"
