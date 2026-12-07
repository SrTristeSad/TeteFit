#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ ! -d upstream/.git ]]; then bash scripts/import-upstream.sh; fi
python3 scripts/apply-overlay.py
cd upstream/frontend
npm ci
npm run build:mobile
cd android
# Use upstream's offline flavour: Android removes INTERNET permission.
bash gradlew assembleOfflineDebug
echo "APK: upstream/frontend/android/app/build/outputs/apk/offline/debug/"
