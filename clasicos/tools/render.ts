// Renders one book folder (made by convert.py) to an EPUB 3 and a print PDF with the Book Studio engine.
// Bundled by build.sh with esbuild; `@bs` is the src/ folder of a Book Studio checkout, `@bsroot` its root.
//   node render.mjs <book-dir> <out-dir>
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildBook, exportEpub, exportPdf } from "@bs/app/pipeline";
import { FontSet } from "@bs/engine/fonts";
import { isManifestFrontmatter } from "@bs/engine/manifest";
import { splitFrontmatter } from "@bs/engine/markdown";
import { fsVault } from "@bsroot/tests/helpers/fsVault";

const [dir, out, fontsDir, pdfFlag] = process.argv.slice(2);
const vault = fsVault(dir);
const manifest = vault.paths.find((p) => p.endsWith(".md") && isManifestFrontmatter(splitFrontmatter(readFileSync(join(dir, p), "utf8")).frontmatter));
if (!manifest) throw new Error(`no manifest in ${dir}`);
const fonts = await FontSet.load(async (f) => new Uint8Array(readFileSync(join(fontsDir, `${f}.ttf`))));
const built = await buildBook(vault, manifest, fonts, {});
mkdirSync(out, { recursive: true });
const info: Record<string, unknown> = { title: built.book.meta.title, pages: built.layout.pages.length, trim: built.layout.trim.label, audit: built.audit.passed, issues: built.audit.issues.map((i) => JSON.stringify(i).slice(0, 160)) };
info.warnings = [...built.book.warnings, ...built.layout.warnings].map((w) => `${w.severity ?? "warning"}: ${w.message}`).slice(0, 8);
const epub = await exportEpub(built, fonts, "free", { claim: false });
writeFileSync(join(out, "book.epub"), epub.data);
if (pdfFlag !== "nopdf") writeFileSync(join(out, "book.pdf"), (await exportPdf(built, fonts)).data);
process.stdout.write(JSON.stringify(info) + "\n");
