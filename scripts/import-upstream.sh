#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
pin=97f0c91925106f505838e22e7cdc9ce49a323deb
if [[ -e upstream ]]; then echo "upstream already exists; refusing to overwrite"; exit 1; fi
git clone --no-checkout https://github.com/DuarteSantos8/openGym.git upstream
git -C upstream checkout --detach "$pin"
echo "Original source checked out in upstream/. Preserve licenses and media terms."
