#!/usr/bin/env bash
# usage: preview.sh <slug>... : fetch (cached in $CACHE) and convert, print the chapter list
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"; cache="${CACHE:-/tmp/clasicos-cache}"; mkdir -p "$cache/b"
for s in "$@"; do
  pg=$(python3 -I -c "import json,sys;print(next(w['pg'] for w in json.load(open('$here/catalog.json'))['works'] if w['slug']=='$s'))")
  [ -f "$cache/pg$pg.html" ] || curl -sSL -m 120 -o "$cache/pg$pg.html" "https://www.gutenberg.org/cache/epub/$pg/pg$pg-images.html"
  rm -rf "$cache/b/$s"; python3 -I "$here/tools/convert.py" "$here/catalog.json" "$s" "$cache/pg$pg.html" "$cache/b/$s"
done
