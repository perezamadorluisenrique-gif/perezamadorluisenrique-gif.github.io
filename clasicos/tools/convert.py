#!/usr/bin/env python3
"""Project Gutenberg HTML -> Book Studio notes (one Markdown note per chapter plus a manifest).

usage: convert.py <catalog.json> <slug> <pg.html> <out-dir>

Everything between the PG header and footer is converted; chapters start at the
heading level that repeats (h2 by default, `split` in the catalog overrides).
"""
import json, re, sys, os, html
from html.parser import HTMLParser

SKIP_CLASS = ("pagenum", "pageno", "page-number", "pgpage", "mynote-hidden")
BLOCKS = {"p", "div", "blockquote", "li", "pre", "section", "figure", "figcaption", "td", "th", "tr", "table", "ul", "ol", "dd", "dt", "dl", "center"}
STANZA = {"stanza", "estrofa", "verse", "strophe", "lg", "linegroup", "stz", "lgc"}
VOID = {"br", "hr", "img", "meta", "link", "input"}


def esc(t):
    t = t.replace("\\", "\\\\")
    t = re.sub(r"([*_`\[\]$~|<>])", r"\\\1", t)
    return t


class Conv(HTMLParser):
    def __init__(self, verse=False, para_re=None, para_level=2):
        super().__init__(convert_charrefs=True)
        self.verse = verse
        self.para_re = para_re
        self.para_level = para_level
        self.items = []  # ("h", level, text) | ("p", text) | ("q", text) | ("hr",)
        self.stack = []  # (tag, skip, kind)
        self.buf = []
        self.skip = 0
        self.in_body = False
        self.stanza = None
        self.heading = None
        self.quote = 0
        self.links = 0
        self.linktext = 0

    # -- helpers
    def push(self, s):
        if self.skip or not self.in_body:
            return
        self.buf.append(s)

    def flush(self):
        raw = "".join(self.buf)
        self.buf = []
        if self.heading is not None:
            lvl = self.heading
            self.heading = None
            txt = re.sub(r"\s+", " ", raw.replace("\x00", " ")).strip()
            txt = re.sub(r"\s*[\\]+$", "", txt)
            if txt:
                self.items.append(("h", lvl, txt))
            return
        lines = [re.sub(r"[ \t\r\f\v]+", " ", l).strip() for l in raw.split("\x00")]
        lines = [l for l in lines if l]
        if not lines:
            return
        # a block made only of internal links is a table of contents
        total = sum(len(l) for l in lines)
        if self.links and self.linktext >= 0.6 * max(total, 1) and total < 4000:
            self.links = 0; self.linktext = 0
            return
        self.links = 0; self.linktext = 0
        if len(lines) > 1 and not self.verse:
            lines = [" ".join(lines)]  # hard-wrapped prose, not verse
        joined = " ".join(lines)
        if self.para_re and len(joined) < 110 and re.search(self.para_re, joined, re.I):
            self.items.append(("h", self.para_level, joined.replace("*", "").strip()))
            return
        m = re.fullmatch(r"\\?#(.+?)\\?#", lines[0]) if len(lines) == 1 else None
        if m:
            self.items.append(("h", 9, m.group(1).strip()))
            return
        txt = "\\\n".join(lines) if len(lines) > 1 else lines[0]
        if self.stanza is not None:
            self.stanza.append(txt)
            return
        self.items.append(("q" if self.quote else "p", txt))

    # -- parser events
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        cls = a.get("class", "") or ""
        if tag == "body":
            self.in_body = True
        if tag in VOID:
            if tag == "br":
                self.push("\x00")
            elif tag == "hr" and not self.skip and self.in_body:
                self.flush()
                self.items.append(("hr",))
            return
        style = a.get("style", "") or ""
        skip = ("visibility: hidden" in style or "visibility:hidden" in style or "display:none" in style.replace(" ", "")) or any(c in cls for c in SKIP_CLASS) or "pg-boilerplate" in cls or tag in ("script", "style", "head", "svg", "table")
        if tag == "table":
            skip = True
        self.stack.append((tag, skip, bool(set(cls.split()) & STANZA) and tag == "div"))
        if skip:
            self.skip += 1
            return
        if re.fullmatch(r"h[1-6]", tag):
            self.flush()
            self.heading = int(tag[1])
        elif tag in BLOCKS:
            self.flush()
            if tag == "div" and set(cls.split()) & STANZA:
                self.stanza = []
            if tag == "blockquote":
                self.quote += 1
        elif tag in ("em", "i", "cite"):
            self.push("*" if "smcap" not in cls else "")
        elif tag in ("strong", "b"):
            self.push("**")
        elif tag == "a" and (a.get("href", "").startswith("#")):
            self.links += 1
            self._inlink = True

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        # pop to the matching open tag
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                popped = self.stack[i:]
                del self.stack[i:]
                break
        else:
            return
        for t, skip, _st in reversed(popped):
            if skip:
                self.skip -= 1
        if popped[0][1]:
            return
        if self.skip:
            return
        if popped[0][2]:
            self.flush()
            if self.stanza:
                self.items.append(("q" if self.quote else "p", "\\\n".join(self.stanza)))
            self.stanza = None
            return
        if re.fullmatch(r"h[1-6]", tag):
            self.flush()
        elif tag in BLOCKS:
            self.flush()
            if tag == "blockquote":
                self.quote = max(0, self.quote - 1)
        elif tag in ("em", "i", "cite"):
            self.push("*")
        elif tag in ("strong", "b"):
            self.push("**")
        elif tag == "a":
            self._inlink = False

    _inlink = False

    def handle_data(self, data):
        if self.skip or not self.in_body:
            return
        t = data.replace("\xa0", " ")
        t = re.sub(r"\s*\n\s*", " ", t)
        if not t.strip() and not self.buf:
            return
        e = esc(t)
        if self._inlink:
            self.linktext += len(t)
        self.buf.append(e)


def fix_emphasis(s):
    # "* word*" -> " *word*" style clean-up and empty markers
    s = re.sub(r"\*\*\s*\*\*", "", s)
    s = re.sub(r"(?<!\*)\*\s*\*(?!\*)", "", s)
    s = re.sub(r"\*(\s+)", lambda m: m.group(1) + "*" if False else "*" + m.group(1), s)
    return s


def tidy(text):
    # move spaces out of emphasis: "*word *" -> "*word* "
    text = re.sub(r"\*([^*\n]*?)(\s+)\*(?!\*)", r"*\1*\2", text)
    text = re.sub(r"(?<!\*)\*(\s+)([^*\n]+)\*", r"\1*\2*", text)
    return text


ROMAN = re.compile(r"^[-—–\s.]*([IVXLC]+)(?![A-Za-zÁ-ú])[-—–\s.]*(.*)$")


def clean_title(t, chapter=True):
    t = re.sub(r"\[(?:p\.?\s*\d+|\*|\d+)\]", "", t).strip()
    m = ROMAN.match(t)
    if chapter and m and re.fullmatch(r"[IVXLC]+", m.group(1)):
        rest = m.group(2).strip(" -.")
        t = f"Capítulo {m.group(1)}" + (f". {rest}" if rest else "")
    m = re.match(r"^cap[ií]tulo\s+([ivxlc]+|\d+)\.?\s*(.*)$", t, re.I)
    if m:
        t = f"Capítulo {m.group(1).upper()}" + (f". {m.group(2)}" if m.group(2) else "")
    return t


def safe_name(s):
    s = re.sub(r"[\\/:?\[\]#^|*\"<>]", "", s).strip(" .")
    return s[:60] or "Sin título"


SMALL = {"de", "del", "la", "las", "el", "los", "y", "e", "o", "u", "a", "en", "con", "por", "para", "un", "una", "al", "su", "sus", "que", "se", "lo", "no", "ni"}


def title_case_heading(t):
    t = t.strip().strip("#").strip()
    letters = [c for c in t if c.isalpha()]
    if len(letters) > 3 and all(c.isupper() for c in letters):
        words = t.lower().split(" ")
        out = []
        for i, w in enumerate(words):
            if re.fullmatch(r"[ivxlc]+[.,]?", w):
                out.append(w.upper())
            elif i > 0 and w in SMALL:
                out.append(w)
            else:
                out.append(re.sub(r"^([^\wáéíóúñü]*)(\w)", lambda m: m.group(1) + m.group(2).upper(), w))
        t = " ".join(out)
    return t


def main():
    catalog, slug, src, out = sys.argv[1:5]
    entry = next(e for e in json.load(open(catalog, encoding="utf8"))["works"] if e["slug"] == slug)
    raw = open(src, encoding="utf8").read()
    c = Conv(verse=bool(entry.get('verse')), para_re=entry.get('para_re'), para_level=int(entry.get('para_level', 2)))
    c.feed(raw)
    c.flush()
    items = c.items
    if entry.get("verse_p"):
        # a play in verse: every line is its own paragraph; gather runs of short ones into one block
        merged = []
        for it in items:
            prev = merged[-1] if merged else None
            if it[0] == "p" and len(it[1]) < 72 and "\\\n" not in it[1] and prev and prev[0] == "p" and prev[2] and len(prev[1].split("\\\n")) < 14 and not re.fullmatch(r"[A-ZÁÉÍÓÚÑ.ª ,]{3,}", it[1]):
                merged[-1] = ("p", prev[1] + "\\\n" + it[1], True)
            elif it[0] == "p":
                merged.append(("p", it[1], len(it[1]) < 72 and "\\\n" not in it[1]))
            else:
                merged.append(it + (False,) if it[0] != "h" else it)
        items = [(m[0], m[1]) if m[0] == "p" else m for m in merged]
    # drop leading boilerplate headings (title page); find the chapter heading level
    levels = [int(x[1]) for x in entry.get("split", "h2").split(",")]
    split = min(levels)
    heads = [i for i, it in enumerate(items) if it[0] == "h" and it[1] in levels]
    skip_re = re.compile(entry.get("skip", r"^(#?índice#?|#?indice#?|contenido|tabla|tabla de contenido|autor desconocido|notas?( del transcriptor)?)$"), re.I)
    heads = [i for i in heads if not skip_re.match(items[i][2].strip(" .:"))]
    if entry.get("sub_re"):
        sub = re.compile(entry["sub_re"], re.I)
        heads = [i for i in heads if not sub.match(items[i][2].strip())]
    if len(heads) < 1:
        heads = [0]
        items.insert(0, ("h", split, entry["title"]))
    os.makedirs(out, exist_ok=True)
    chapters = []
    start = 0 if entry.get("keep_front") else heads[0]
    if entry.get("keep_front") and heads[0] > 0:
        chapters.append(("Preliminares", items[0:heads[0]]))
    for n, h in enumerate(heads):
        end = heads[n + 1] if n + 1 < len(heads) else len(items)
        chapters.append((items[h][2], items[h + 1:end]))
    # cut the transcriber's notes / footer: stop a chapter at a heading containing "licen" of PG
    written = []
    titles = []
    for n, (title, body) in enumerate(chapters, 1):
        lines = []
        for it in body:
            if it[0] == "h":
                lvl = it[1]
                if lvl <= split:
                    if lvl > split or lvl == 9 or (entry.get("sub_re") and lvl in levels):
                        lines.append(f"## {clean_title(tidy(title_case_heading(it[2])), False)}")
                else:
                    lines.append(f"## {clean_title(tidy(title_case_heading(it[2])), False)}")
            elif it[0] == "p":
                lines.append(tidy(it[1]))
            elif it[0] == "q":
                lines.append("> " + tidy(it[1]).replace("\\\n", "\\\n> "))
            elif it[0] == "hr":
                lines.append("***")
        text = "\n\n".join(l for l in lines if l)
        if len(re.sub(r"\W", "", text)) < 40:
            continue
        # collapse accidental repeated separators
        text = re.sub(r"(\*\*\*\s*){2,}", "***\n\n", text).strip()
        text = re.sub(r"^(\*\*\*\s*)+", "", text)
        for a, b in (entry.get("replace") or {}).items():
            text = text.replace(a, b)
        ttl = clean_title(tidy(title_case_heading(title)))
        for pat, rep in (entry.get("rename") or {}).items():
            ttl = re.sub(pat, rep, ttl)
        fn = f"c{len(written)+1:03d}"
        open(os.path.join(out, fn + ".md"), "w", encoding="utf8").write(f"# {ttl}\n\n{text}\n")
        written.append(fn)
        titles.append(ttl[:28])
    if not written:
        sys.exit("no chapters found")
    # colophon note
    colo = ("# Sobre esta edición\n\n"
            f"Texto de dominio público: {entry['author']}, *{entry['title']}* ({entry['year']}). "
            f"Se ha tomado de la transcripción del [Proyecto Gutenberg](https://www.gutenberg.org/ebooks/{entry['pg']}), "
            "con su ortografía original, y se ha vuelto a componer sin cambios en el texto.\n\n"
            "Maquetado con [Book Studio](https://perezamadorluisenrique-gif.github.io/book-studio/), "
            "una herramienta gratuita que convierte notas en Markdown en un EPUB 3 accesible y un PDF listo para imprimir.\n")
    if entry.get("replace"):
        colo += "\n" + entry.get("replace_note", "Algunos signos que la tipografía de esta edición no puede imprimir se han sustituido.") + "\n"
    open(os.path.join(out, "Sobre esta edición.md"), "w", encoding="utf8").write(colo)
    fm = ["---", "book: true", f"title: {json.dumps(entry['title'], ensure_ascii=False)}",
          f"author: {json.dumps(entry['author'], ensure_ascii=False)}", "language: es",
          'publisher: "Hidden Problems Lab"', f"year: {entry['year']}",
          f"description: {json.dumps(entry['summary'], ensure_ascii=False)}",
          f"copyright: {json.dumps('Texto de dominio público (' + entry['author'] + ', ' + entry['years'] + '). Transcripción del Proyecto Gutenberg, libro n.º ' + str(entry['pg']) + '. Maquetado con Book Studio.', ensure_ascii=False)}",
          f"subjects: {json.dumps([entry.get('genre', 'Clásicos'), 'Clásicos', 'Dominio público'], ensure_ascii=False)}",
          "cover: images/cover.jpg", f"theme: {entry.get('theme', 'classic')}", f"trim: {entry.get('trim', '5.5x8.5')}", "---", "",
          "## Capítulos", ""]
    for i, fn in enumerate(written, 1):
        fm.append(f"{i}. [[{fn}]]")
    fm += ["", "## Parte final", "", "- [[Sobre esta edición]]", ""]
    cov = os.path.join(os.path.dirname(os.path.abspath(catalog)), "covers", slug + ".jpg")
    if os.path.exists(cov):
        os.makedirs(os.path.join(out, "images"), exist_ok=True)
        import shutil
        shutil.copy(cov, os.path.join(out, "images", "cover.jpg"))
    open(os.path.join(out, entry["title"].replace("/", "-").replace(":", "") + ".md"), "w", encoding="utf8").write("\n".join(fm))
    srctext = re.sub(r"<[^>]+>", "", raw[raw.find("pg-start-separator"):raw.find('id="pg-footer"')])
    srctext = re.sub(r"\s+", "", html.unescape(srctext))
    outlen = sum(len(re.sub(r"[\s\\*#>]", "", open(os.path.join(out, f + ".md"), encoding="utf8").read())) for f in written)
    print(f"{slug}: cov {outlen / max(len(srctext), 1):.2f} {len(written)} chapters: " + " | ".join(titles[:5]) + (" …" if len(written) > 6 else ""))


if __name__ == "__main__":
    main()
