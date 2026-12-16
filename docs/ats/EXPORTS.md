# CV file check on more kinds of PDF (CR-109)

The seven checks were first tried only on our own PDFs (fixtures/ats/, written by scripts/ats/pdfWriter.ts). This page records five more files, made in other ways. The person is invented (Jane Sample); the only email, phone number and web address are the reserved fakes. Nothing here is a real CV.

## How each file was made, and what it is NOT

| File | How | It is NOT |
|---|---|---|
| word-quartz.pdf (source: word-cv.docx) | A .docx written by hand (headings, bullets, a contact line) and set on A4 by the Mac's own text system (scripts/ats/exports/docxToPdf.swift). Its PDF engine is the one behind "Save as PDF" and "Print to PDF" on a Mac, so the file has the same producer ("Quartz PDFContext") and the same TrueType fonts as a Word-for-Mac or Pages export. | A file saved by Microsoft Word, Pages or LibreOffice. Pages was tried first (by script); it stopped and waited for a window, so it was ended. LibreOffice is not installed. A real Word export is an owner check (docs/MORNING.md). |
| chromium-docs-like.pdf | One column, Arial, upper-case headings with a rule, a mailto link and a web link, dates at the right; printed by Chromium (scripts/ats/exports/docs-like.html). Chromium is the PDF engine of Chrome and of Google Docs' web export. | A file from Google Docs itself. |
| chromium-design-two-column.pdf | A designer-style page: dark sidebar with a round picture, icons and skill bars drawn as shapes, spaced capital headings, two columns; the sidebar comes first in the file (scripts/ats/exports/design-two-column.html). | A Canva file. Canva cannot be reached from here: an owner check. |
| chromium-design-scattered.pdf | The same kind of design tool habit taken further: every line a free text box placed by position, saved in the order a tool keeps boxes (middle of the page first, the header last), a coloured band behind the name, the web address written but not a link (scripts/ats/exports/design-scattered.html). | Any real tool's file; it copies a habit. |
| latex-like.pdf | Written the way pdfTeX writes: each line one text string, the gaps between words as kerning numbers (no space letters), the "fi" and "fl" signs set by the font's glyph names, rules drawn as lines, real link boxes (scripts/ats/exports/latexLike.py). | A LaTeX file. LaTeX is not installed here. It copies four habits only and is named "latex-like" everywhere. A real LaTeX export is an owner check. |

Regenerate: `npm run ats:exports` (the three Chromium files; needs the Playwright browser) and `python3 -I scripts/ats/exports/latexLike.py`; the Word file with `swift scripts/ats/exports/docxToPdf.swift fixtures/ats-exports/word-cv.docx fixtures/ats-exports/word-quartz.pdf`. The saved PDFs are the fixtures; tests read the saved files and never regenerate them (a browser or a Mac may print a few bytes differently).

## What each check SHOULD say (written by hand before any file was checked)

"Should" means: what a careful person reading the page and the file's habits would call right, not what the code does. Order of checks: text, name, headings, contact, order, fonts, links.

| File | text | name | headings | contact | order | fonts | links | Why |
|---|---|---|---|---|---|---|---|---|
| word-quartz | pass | pass | pass | pass | pass | pass | skipped | One column, real text, no web address at all. |
| chromium-docs-like | pass | pass | pass | pass | pass | pass | pass | One column; the written address is also a link. |
| chromium-design-two-column | pass | pass | pass | pass | look | pass | pass | The headings are there and must be found even though the letters are spaced out by the style; two sides stand side by side; the sidebar comes first so each side is kept whole. |
| chromium-design-scattered | pass | look | pass | pass | look | pass | look | The name comes after nine other lines (late); the top of the page is at the end of the file (jumps back up); the written address is not a link. |
| latex-like | pass | pass | pass | pass | pass | look | pass | Words must come out spaced; the "fi" and "fl" signs come out as one joined sign each, so a word such as the one in a keyword search will not match: a thing to look at. |

## What the check said, and what was right and wrong

First run, before any change (`npm run ats:check -- fixtures/ats-exports/*.pdf`). Right = same as the table above.

| File | What the code said (text, name, headings, contact, order, fonts, links) | Differences from what it should say |
|---|---|---|
| word-quartz | pass, pass, pass, pass, pass, pass, skipped | none |
| chromium-docs-like | all pass | none |
| chromium-design-two-column | pass, pass, **problem**, pass, look, pass, pass | headings: "problem" where the table said "pass" |
| chromium-design-scattered | pass, look, pass, pass, **pass**, pass, look | order: "pass" where the table said "look" |
| latex-like | all pass | fonts: "pass" where the table said "look" |

What each difference was, and what was done:

1. **Spaced capitals (two-column).** The designer page sets its headings in spaced capitals; the reader (pdf.js, the same one the app's CV step uses) returns them as "S K I L L S", "W O R K E X P E R I E N C E". Software that reads text would not find "Skills" either, so the status "problem" is right and **my hand count was wrong** (a person looking at the page sees the headings). What was a real miss: the answer said "No standard heading was found", which sends the person looking for a heading that is plainly there. The check now says why: a new sentence (DRAFT, A64/S133) names the first heading that comes out with its letters apart. Same status as before. Test first (H1 to H3, E5), red, then green.
2. **The top of the page comes last (scattered).** Real miss. The rule counted jumps back up the page and wanted two; this file has one big jump (the name, the title and the contact line are the last three lines in the file), so the order passed while the name check already said "late". The rule now also catches a line that stands above every line read before it, by more than three lines' height, after at least three lines. It uses the sentence the check already had (A51, "The order inside the file is not the order on the page"). Test first (O1 to O3, E3), red, then green; a line a little higher than the one before it (a date at the right) is still no jump (O2).
3. **Joined letters (latex-like).** **My hand count was wrong, and the code was right.** pdf.js writes the joined "fi" and "fl" signs as two letters, so the text comes out whole ("finance", "office", "certificate"); nothing is lost in this reading. A rule for it was written, found never to fire on any file the reader can give, and removed again. A test (E6) pins that the words come out whole. What this does not show: other software, which may not fold the signs; the page already says that one reading is only one reading.

The two-column file's order answer ("look": the sides stay whole because the sidebar comes first in the file) and the scattered file's name answer ("look", late) were right from the start. The Word-route file and the docs-like file passed everything, and the one skip (no web address, so nothing to check) is right.

After the changes: all five files give the table's answers except the three differences above, which are in tests/ats/exports.test.ts as the answers after the decision (E3), with the reason in the test's head. Break checks: headings rule off turns E5, H1, H2 red; the order rule off turns E3 (scattered) and O1 red; the jump rule always on turns 14 tests red; each restored byte for byte.

## Not done here, and why

- A real Word file, a real Canva file and a real LaTeX file: none can be made on this machine (Word, Canva and LaTeX are not here; Pages stopped for a window). The owner steps are in docs/MORNING.md.
- Scanned CVs and password-protected PDFs were not part of this round.
