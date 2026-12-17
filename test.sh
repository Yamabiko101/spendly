#!/usr/bin/env sh
# Run every test (macOS / Linux).
set -e
cd "$(dirname "$0")"
node scripts/setup.mjs
npm test
