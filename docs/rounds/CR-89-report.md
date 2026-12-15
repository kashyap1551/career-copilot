# CR-89 report (2026-12-13): the CV file check. Built. Not merged.

Branch cr-89-ats-check, from cr-87-market-view (so a pull request from it also carries CR-87 and CR-88 until those are merged). No AI, no AI call, $0. No pull request. GitHub: left to the reviewer.

## What there is

- **A new page, /v2/ats, "CV file check".** Choose a PDF: it shows "what the software sees" (the text in reading order) and seven checks, each "Passed", "Look at this", "Problem" or "Not checked", with what to do: real text, name, headings, contact details, reading order, fonts, links.
- **It is switched off** (`ATS_ENABLED`, unset) and **no page links to it**. To try it on your computer: `V2_ENABLED=true ATS_ENABLED=true npm run dev`, then http://localhost:3000/v2/ats. A real CV stays in your browser; do not add one to the project.
- **Nothing is sent or saved.** The browser test checks that no request carries anything away and that the browser's storage stays empty.
- **Invented PDFs** in fixtures/ats/: one that passes everything, and ones built to fail each check (`npm run ats:fixtures` writes them).

## Checks

- `npm run verify` green: types, lint 0 and 0, 4,825 tests (2 skipped), build. Earlier runs had script tests time out while other projects' browser tests were running on this Mac.
- `npm run e2e` green (12, 258 and 273 passed, 87 skipped by design), `e2e:market` 28, `e2e:ats` 12 (new; not part of `npm run e2e`, whose words a test pins).
- 19 rules broken on purpose, one at a time. One turned nothing red (a blank file could have passed); a test was added and it turns red.
- On a PDF printed by Chrome, a city at the right of each job line was read as a second column. Fixed, with a test.

## Where it can be wrong

- One way of reading a PDF; another product may differ. Tried on our own files, Chrome and macOS printing, **not on Word, Canva or LaTeX exports**.
- Missed: a side column narrower than a quarter of the page; a scan with hidden text passes "real text". Headings: English and German only. A written web address counts only with http or www, or for LinkedIn, GitHub, XING, GitLab.

## For the reviewer and you

1. Words and two privacy lines to approve: docs/ats/WORDS-TO-APPROVE.md. The privacy lines are not on the privacy page yet, so the switch stays off.
2. A link to the page needs your yes: it changes a list in tests/privacyInventory.test.ts, which this round did not list.
3. lib/cv/redact.ts (removes contact details before sending) gained a function that lists them. What it removes is unchanged, and its tests pass.
