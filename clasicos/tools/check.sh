#!/usr/bin/env bash
# Runs EPUBCheck 5.2.1 and Ace by DAISY (Book Studio's own scripts) on clasicos/files/*.epub and records the
# result with the EPUB's sha256 in built.json, so the site test can tell a checked file from a changed one.
# usage: tools/check.sh <book-studio-checkout>      (needs Java and a Chromium: CHROMIUM=... if not in /opt/pw-browsers)
set -uo pipefail
bs="$(cd "$1" && pwd)"; here="$(cd "$(dirname "$0")/.." && pwd)"
cd "$bs"
bash scripts/epubcheck.sh "$here/files" | tee "$here/.epubcheck.log"
bash scripts/ace.sh "$here/files" | tee "$here/.ace.log"
python3 -I - "$here" <<'P'
import json,sys,re,hashlib,os
here=sys.argv[1]
b=json.load(open(f'{here}/built.json'))
ec=open(f'{here}/.epubcheck.log').read(); ac=open(f'{here}/.ace.log').read()
for slug in b:
    f=f'/files/{slug}.epub'
    b[slug]['epubcheck']=bool(re.search(re.escape(f)+r" passed with no messages",ec))
    b[slug]['ace']=bool(re.search(re.escape(f)+r" passed",ac))
    b[slug]['sha256']=hashlib.sha256(open(f'{here}{f}','rb').read()).hexdigest()
json.dump(b,open(f'{here}/built.json','w'),ensure_ascii=False,indent=1,sort_keys=True)
bad=[s for s,v in b.items() if not (v['epubcheck'] and v['ace'])]
print('checked',len(b),'EPUBs; failing:',bad or 'none')
sys.exit(1 if bad else 0)
P
rc=$?; rm -f "$here/.epubcheck.log" "$here/.ace.log"; exit $rc
