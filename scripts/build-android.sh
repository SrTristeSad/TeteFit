#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ ! -d upstream/.git ]]; then bash scripts/import-upstream.sh; fi
python3 scripts/apply-overlay.py
cd upstream/frontend
npm ci
# Android-only sync; avoids requiring Xcode/CocoaPods on Linux or Windows.
VITE_MOBILE=1 npx vite build
node scripts/check-season-clock.mjs dist
node ../scripts/catalogue/stage-media.mjs dist
npx cap sync android
node scripts/check-mobile-bundle.mjs
cd android
# Use upstream's offline flavour: Android removes INTERNET permission.
bash gradlew assembleOfflineDebug
echo "APK: upstream/frontend/android/app/build/outputs/apk/offline/debug/"
