# CR-83 report (2026-12-09): an approval sheet for the new words. No network, no AI call. Not merged.

Branch cr-83-approve-sheet, cut from cr-82-case-study-site (CR-81 and CR-82 were pushed, not merged). GitHub: left to the reviewer.

## Decide before merging

1. **How the owner opens it:** run `npm run approve-sheet`, then open **`private/approve.html`** in a browser (git ignores it; one file; no outside request; light and dark).
2. **How many DRAFT rows today: 20 rows (22 sentences).** The table of docs/WORDS-TO-APPROVE.md has 18 rows in 16 numbers (L29 to L38 except L39, L40 to L43, L45, L46; L32 has three sentences and stands as one row); the four longer-text bullets (L27, L28, L39, L44) are rows too. Shown in four groups: The demo (11), A result (3), When a check fails (2), Longer texts (4); at the end, **5 questions** from the top block of `private/CASE-STUDY-SITE.md`.
3. **The line he pastes** looks like `CAREER approved: 29-38, 46. Change: 40 "new words". Q1: no.` The numbers are the L-numbers without the L (the round's example has plain numbers). Ticking "Change" with no words blocks the copy and names the number.
4. **The sentence before and after is drawn, not typed.** The app's own components draw the demo (its ten checks) and a made-up result; the sheet takes the text in reading order. So the context is what a visitor reads, and a changed page changes the sheet without anyone editing a list. The cost: the sheet imports the demo's components and `e2e/v2liveMaterial.ts` (made-up data), so it fails loudly if they stop drawing.
5. **Rows that have no drawn context** (their "where" line says where they show): the two error texts L40 and L41 (a client state of the check page, not drawn statically) and the four longer texts (GitHub and documents). A "step 2" error text or a bullet is allowed this; any other row that is on no drawn screen stops the sheet with its number, as the site's sheet does.
6. **The method is the site's** (`~/Desktop/chinmaykashyap-site/scripts/approve-sheet.ts`, read only, not changed): the same layout, the same "Approve all", the same hash that lets go of a tick when its sentence changes. Different: the reader of the list (this repo's table has "No / Words / Where", rows of one number, and bullets), the screens, the `CAREER` prefix, and the questions.

## What was built

- `scripts/approveSheet.ts` (the command, `draftRows`, `questionsOf`, `buildSheet`), `scripts/approveSheet/client.js` (what the page does; plain JavaScript, put into the file as it is) and `scripts/approveSheet/screens.ts` (the drawn screens). `package.json`: `approve-sheet`.
- A row is DRAFT unless its words are approved on record (docs/v2/GO-LIVE-WORDING.md and DRAFT-SENTENCES.md, as tests/wordsToApprove.test.ts reads them); an approved row is never on the sheet.
- Ticks and answers are in the browser's local storage under their own key; "Start over" asks first and clears them; a tick on a sentence that changed since is let go and the page says how many.
- Tests, written first and seen red (the module did not exist): `tests/approveSheet.test.ts`, 12 tests (AS1 to AS12), expectations by hand: the owner's example line word for word (1 to 40 and 42, 41 changed); ranges; the `Q1: ...` answers; a quote escaped inside a change; the made-up list's rows and sentences; the real list counted by another rule (every table row and bullet once, none twice, none of the approved ones); the demo's own order for the sentence before and after (L29, L30, L32); no outside request, one script, light and dark, the hidden box staying hidden.
- **Break checks (three):** the ranges removed: AS8, AS9, AS10 red; approved rows no longer left out: AS1, AS3, AS6, AS7 red; the bullets dropped: AS1, AS3, AS4, AS5, AS7 red. Each restored from a copy: 12 of 12 green.
- **A browser run by hand (Playwright, not committed):** at 1280 by 800 in light and dark: "Approve all" on the demo (11 approved), one change with words, one answer, the copied line as above, a reload that kept the ticks and the answer, "Start over" back to 20 left, no request outside the file and no page error. The screenshots showed two faults, both fixed with a test: the box for the copied line stayed open (its `display` beat `hidden`) and the "where" lines carried markdown backticks and a lower-case start.

## Gates

- `npm run verify` green: 357 files, 4,611 passed, 2 skipped; build OK. `npm run e2e` not run: no page or style of the site changed (the sheet is a script and a file in private/). GitHub: left to the reviewer.

## Closing

- **Out of scope:** the sheet does not write an approval back into the record (docs/WORDS-TO-APPROVE.md, DRAFT-SENTENCES.md); that is a later round once he has answered. No browser test is committed for the page's own script (the data functions are unit tested, the clicks were run by hand above). The sentences of the privacy page and README are not drawn (only the demo and the result are).
- **A failure that would surprise a junior engineer:** the test "no markdown in what the owner reads" first failed on a backtick that was not in any sentence: it was in a comment of the page's own script, because that script is pasted into the file as it is. Comments of a script that goes into a file are part of the file the owner opens.
- **Did we solve the right problem?** Yes for approving: 20 rows and 5 questions in one sitting, one line to paste. Not yet for what happens after: someone still has to turn "approved: 29-38" into edits of the record, and the longer texts (the README, the ten demo results) are only named, not shown, so approving them means trusting a pointer. If he wants to read them on the sheet, the longer texts should be shown whole in a later round.
