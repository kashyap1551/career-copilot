# CR-73 report (2026-12-09): the demo is version 2, as a split view. No AI call. Not merged.

Branch cr-73-demo, cut from cr-72-approved.

## Decide before merging

1. **The new demo shows only with the switch on** (it is on, live). Version 1's demo stays behind the switch.
2. **Version 1's demo board still opens at `/demo/applications`.** The new demo does not link to it. It shows the same company names with version 1's fit levels, which differ from the new verdicts. Remove it?
3. **The demo's reasons carry no "Written by AI" label:** they were written by hand.
4. **The result says "your CV"** about the invented person's CV, because it is the live version's own part.
5. **The third step says "Read the proof"**, not "open": the proof is already visible.
6. **Existing tests changed** because the page changed: CL5, I3, wordsToApprove, V2L-14, V2L-15, stored words 65 and 66, EN-4.

## What changed

- `/demo`: ten invented ads, already checked. On a computer, the list is on the left and the result on the right. On a phone, a tap opens the result over the list.
- Every click shows the result at once, moves focus to its heading and sets the address to `/demo?ad=n`. Back, Escape and "Back to the ads" work.
- The ten results are made by the live check's own code from hand-written answers. A "met" or "partly" with no real CV line stops the build.

## The ten invented ads

| No | Role, company | Verdict | Must-haves met |
|---|---|---|---|
| 1 | Insight Analyst, Quillon Foods Ltd | Strong | 3 of 4 |
| 2 | Records Clerk, Marrowby Freight Ltd | Good | 3 of 4 |
| 3 | Revenue Analyst, Tarnbridge Mills Ltd | Strong | 3 of 4 |
| 4 | BI Engineer, Pellwick Print Ltd | Stretch | 2 of 4 |
| 5 | Budget Analyst, Ostrander Glass Ltd | Stretch | 1 of 3 |
| 6 | Data Platform Engineer, Fenwick Quarry Ltd | Long shot | 1 of 4 |
| 7 | Dashboard Specialist, Corvane Tools Ltd | Good | 3 of 4 |
| 8 | Management Reporting Lead, Haldane Paper Ltd | Long shot | 2 of 4 (German C1 missing) |
| 9 | Site Coordinator, Wexcombe Textiles Ltd | Not enough to judge | 1 of 4 |
| 10 | Campaign Analyst, Yarrowdale Games Ltd | Long shot | 0 of 3 |

## New DRAFT words (also in docs/WORDS-TO-APPROVE.md)

- L29: "Ten job ads, already checked"
- L30: "These results were prepared in advance and are part of this page. No AI is used here. Code checked every proof line and counted each verdict."
- L31 (read aloud only): "How to use the demo"
- L32: "Pick a job ad." / "See where you stand." / "Read the proof under each requirement."
- L33: "The invented CV, line by line"
- L34 (read aloud only): "The ten ads"
- L35: "{n} of {m} must-haves met"
- L36: "Back to the ads"
- L37: "Check your own CV"
- L38: "Reading your own text needs an access code, given on request."
- L39: the invented words of the ten results, in docs/v2/DEMO-WORDS.md
- L28 also changed: the README's demo paragraph and its "run locally" sentence. The README's demo line is new wording too.

## 4D

- **Measured:** clicks to the first result: 0 on a computer after opening `/demo`, 1 tap on a phone. `npm run verify` exit 0: 342 test files, 4,498 passed, 2 skipped, build OK. `npm run e2e` exit 0: 12, 258 and 162 passed (2 skipped: the phone panel test at computer sizes). Engine smoke in WebKit: 8 passed. Break checks, each seen red and restored: result under the list again; address not changed; a "met" with no line (the build stopped). Screenshots in screenshots/cr-73/, light and dark. GitHub: left to the reviewer.
- **Cut and why:** nothing from the round.
- **Left for Deploy:** the owner's look on a phone and a computer; the words L29 to L39; the merge.

## Closing

- **Out of scope:** what the AI is asked; paid calls; the live check's own page layout.
- **A failure that would surprise a junior engineer:** the build kept an old style sheet, so a fix looked as if it did nothing until `.next` was deleted.
- **Did we solve the right problem?** For the owner's complaint, yes: a click now shows its result where the visitor is looking. The same check over the whole site is CR-74's work.
