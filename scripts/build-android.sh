#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ ! -d upstream/.git ]]; then bash scripts/import-upstream.sh; fi
python3 scripts/apply-overlay.py
cd upstream/frontend
npm ci --no-audit --no-fund
# Android-only sync; avoids requiring Xcode/CocoaPods on Linux or Windows.
VITE_MOBILE=1 npx vite build
node scripts/check-season-clock.mjs dist
node ../scripts/catalogue/stage-media.mjs dist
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
echo "APK: dist/TeteFit-debug.apk"
