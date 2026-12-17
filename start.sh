#!/usr/bin/env sh
# Start Spendly (macOS / Linux): prepares everything, then runs the API and the web app.
# Open http://localhost:5173 and click "Try the demo account". Stop with Ctrl+C.
set -e
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed. Get version 22 or newer at https://nodejs.org" >&2
  exit 1
fi

node scripts/setup.mjs
npm run dev
