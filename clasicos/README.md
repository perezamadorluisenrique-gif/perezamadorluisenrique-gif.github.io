# Clásicos en español

Public-domain classics of Spanish literature, laid out with the Book Studio engine as an accessible EPUB 3 and a print-ready PDF, published at `/clasicos/`.

Pipeline (`tools/`): `build.sh` downloads each text from Project Gutenberg (HTML), `convert.py` turns it into one Markdown note per chapter, `render.sh` runs Book Studio's engine (free edition), `covers.mjs` draws the covers, `check.sh` runs EPUBCheck and Ace and records the result in `built.json`. `pages.mjs` writes the site pages. Details and commands: the repo's `CLAUDE.md`.

Licence of the texts: public domain; transcriptions by Project Gutenberg volunteers, used with attribution and a link to each book's page.
