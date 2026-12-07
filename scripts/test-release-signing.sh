#!/usr/bin/env bash
# CI-only release smoke test. Never distribute the APK or retain this signing key.
set -euo pipefail
cd "$(dirname "$0")/.."
[[ "${CI:-}" == true ]] || { echo "This test is for disposable CI runners only" >&2; exit 2; }
umask 077
temp="$(mktemp -d)"
trap 'rm -rf "$temp"; rm -f dist/TeteFit.apk' EXIT
export TETEFIT_KEYSTORE="$temp/smoke.p12"
export TETEFIT_KEY_ALIAS=smoke
export TETEFIT_KEYSTORE_PASSWORD="$(openssl rand -hex 24)"
export TETEFIT_KEY_PASSWORD="$TETEFIT_KEYSTORE_PASSWORD"
export TETEFIT_VERSION_CODE=58
keytool -genkeypair -keystore "$TETEFIT_KEYSTORE" -storetype PKCS12 \
  -alias "$TETEFIT_KEY_ALIAS" -keyalg RSA -keysize 3072 -validity 2 \
  -dname "CN=TeteFit CI disposable test" -storepass:env TETEFIT_KEYSTORE_PASSWORD \
  -keypass:env TETEFIT_KEY_PASSWORD -noprompt
bash scripts/build-android.sh release
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
aapt="$(find "$sdk/build-tools" -name aapt2 -type f | sort -V | tail -1)"
signer="${aapt%/*}/apksigner"
# Use the SDK verifier API instead of parsing version-dependent CLI labels.
apksig_jar="${aapt%/*}/lib/apksigner.jar"
[[ -f "$apksig_jar" ]] || { echo "Android SDK apksigner.jar missing" >&2; exit 1; }
mkdir -p "$temp/classes"
javac -cp "$apksig_jar" -d "$temp/classes" scripts/ApkSigningFingerprint.java
fingerprint() {
  java -cp "$temp/classes:$apksig_jar" ApkSigningFingerprint "$1"
}
keytool -exportcert -keystore "$TETEFIT_KEYSTORE" -alias "$TETEFIT_KEY_ALIAS" \
  -storepass:env TETEFIT_KEYSTORE_PASSWORD -file "$temp/expected.der"
expected="$(sha256sum "$temp/expected.der" | cut -d ' ' -f 1)"
cert="$(fingerprint dist/TeteFit.apk)"
[[ "$cert" =~ ^[0-9a-f]{64}$ && "$cert" == "$expected" ]] || { echo "Release signer does not match the disposable keystore" >&2; exit 1; }
# Check a second, higher version built from the already-staged assets.
# Gradle reuses the build; no second npm install or media staging.
(
  cd upstream/frontend/android
  bash gradlew -PtetefitPhoneOnly=true :app:assembleOfflineRelease -PtetefitVersionCode=59
)
unsigned=upstream/frontend/android/app/build/outputs/apk/offline/release/app-offline-release-unsigned.apk
"${aapt%/*}/zipalign" -P 16 -f 4 "$unsigned" "$temp/next-aligned.apk"
"$signer" sign --ks "$TETEFIT_KEYSTORE" --ks-key-alias "$TETEFIT_KEY_ALIAS" \
  --ks-pass env:TETEFIT_KEYSTORE_PASSWORD --key-pass env:TETEFIT_KEY_PASSWORD \
  --out "$temp/next.apk" "$temp/next-aligned.apk"
bash scripts/verify-apk.sh "$temp/next.apk" release 59
next="$(fingerprint "$temp/next.apk")"
[[ "$cert" == "$next" ]] || { echo "Signing certificate changed" >&2; exit 1; }
echo "Release versions 58 and 59 share the same package and signing certificate."
echo "CI-only APKs and key discarded; installation and data migration require device tests."
