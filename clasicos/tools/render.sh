#!/usr/bin/env bash
# usage: render.sh <book-studio-checkout> <book-dir> <out-dir> [nopdf]
set -euo pipefail
bs="$(cd "$1" && pwd)"; here="$(cd "$(dirname "$0")" && pwd)"
tmp="$(mktemp -d)"
(cd "$bs" && npx esbuild "$here/render.ts" --bundle --platform=node --format=esm \
  --alias:@bs="$bs/src" --alias:@bsroot="$bs" \
  --banner:js="import{createRequire}from'node:module';const require=createRequire(import.meta.url);" \
  --outfile="$tmp/render.mjs" --log-level=error)
cp -r "$bs/node_modules" "$tmp/node_modules" 2>/dev/null || true
node "$tmp/render.mjs" "$2" "$3" "$bs/fonts" "${4:-}"
