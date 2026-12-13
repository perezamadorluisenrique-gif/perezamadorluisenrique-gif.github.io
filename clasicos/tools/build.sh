#!/usr/bin/env bash
# Builds the EPUB and PDF of every work (or the slugs given) into clasicos/files/ and records facts in clasicos/built.json.
# usage: tools/build.sh <book-studio-checkout> [slug...]      (needs python3, node, curl and `npm ci` done in the checkout)
set -euo pipefail
bs="$(cd "$1" && pwd)"; shift
here="$(cd "$(dirname "$0")/.." && pwd)"; cache="${CACHE:-/tmp/clasicos-cache}"; mkdir -p "$cache" "$here/files"
slugs=("$@"); [ ${#slugs[@]} -eq 0 ] && mapfile -t slugs < <(python3 -I -c "import json;print('\n'.join(w['slug'] for w in json.load(open('$here/catalog.json'))['works']))")

for s in "${slugs[@]}"; do
  CACHE="$cache" "$here/tools/preview.sh" "$s" | cut -c1-90
  out="$cache/out/$s"; rm -rf "$out"
  node_info=$(bash "$here/tools/render.sh" "$bs" "$cache/b/$s" "$out" | tail -1)
  cp "$out/book.epub" "$here/files/$s.epub"; cp "$out/book.pdf" "$here/files/$s.pdf"
  python3 -I - "$here/built.json" "$s" "$node_info" <<'P'
import json,sys,os
f,slug,info=sys.argv[1:4]
d=json.load(open(f)) if os.path.exists(f) else {}
d[slug]=json.loads(info)
json.dump(d,open(f,'w'),ensure_ascii=False,indent=1,sort_keys=True)
P
done
