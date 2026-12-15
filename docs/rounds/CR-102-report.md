# CR-102 report: Market view, version 2 (2026-12-15)

**Result: built and tested. No paid call was made. Every switch stays off. The Market view stays off.** Its paid test waits for your labels.

## What changed (plain words)

- **One AI pass, two steps.** First every requirement line gets a type (skill, years, degree, language, trait, other); then only the skills are grouped. Code checks both: every line is real, typed once, and every skill is in exactly one group with a name it can show. A problem is shown, never fixed silently.
- **Counted by code on their own:** years, degrees and languages ("6 of 10 ads ask for a degree"). An ad counts once; its must-haves speak for it.
- **On screen:** each group shows the ad lines inside it. You can move a line to another group (or to "not a skill") and rename a group. Both stay in your browser, a later AI pass leaves them alone, and the counts follow.
- **The request** now sends every must-have and nice-to-have line of the saved ads (conditions still left out). The privacy sentence PM2 and the screen words G3, G6 changed for that, plus 17 new words H1 to H17: all DRAFT in docs/market/WORDS-TO-APPROVE.md.
- **New instruction text** is DRAFT, hash 5735346098, frozen until the paid run is scored. CR-100's own instruction and script are untouched.

## The test set and the bars (written before any run: docs/rounds/CR-102.md)

| Bar | Needed |
|---|---|
| T1 type right | at least 36 of 40 lines |
| T2 pairs agreement (skills) | at least 85% |
| T3 not-a-skill lines the AI called a skill | at most 2 |

40 lines from 11 ads that are not in Set 2 (the holdout ads are not used). The label sheet is `private/label-sheet.html` (git-ignored, works offline, no outside request, no AI answer in it). I opened it in a headless browser: 40 rows, picking and typing work, the download has the right shape, labels survive a reload.

## Checks

| Check | Result |
|---|---|
| `npx tsc --noEmit`, `npm run lint` (0 errors, 0 warnings), `npm run build` | green |
| `npm test` (run with `--maxWorkers=3`, as before) | 396 files, 5,217 passed, 2 skipped |
| `npm run e2e` | 12, 258 and 273 passed (87 skipped) |
| `e2e:market` (new move and rename test), `e2e:interview`, `e2e:ats` | 36, 20, 12 passed |
| `e2e:after` | 28 and 4 passed |
| `e2e:a11y` sets `market` (56), `all`, `single` and `v2` (each 7 runs, 48 to 60 passed) | clean, 0 failed |

Break checks (copy saved, one break, red, restored): a moved line not marked fixed (red); stray lines not counted (red); counting lines instead of ads (red); rename not marking fixed (red).

## Existing tests I changed (each in DECISIONS, builder's choice)

grouping, handler, groupWords, privacySwitch, words tests and e2e market/a11y mocks: the answer now has types, and the changed sentences. No expectation bent to fit the code.

## For you

1. Label the sheet, then run the paid test yourself (steps below). Then the numbers are scored against the bars above.
2. Approve or change the DRAFT words (CR-102 section) before the Market view could ever be switched on.
3. Confirm the builder's choices in DECISIONS (marked "for Chinmay to confirm").

## How to open the label sheet

1. In Finder open the project folder, then `private`, and double-click `label-sheet.html`. It opens in your browser. (If it is missing, run `npm run market:type-sheet` first.)
2. For each of the 40 lines pick a type from the list. For a skill, also type a short skill name; use exactly the same name for the same skill, and different names for different skills.
3. Press "Download my labels". The file `cr102-labels.json` lands in Downloads.
4. Move it into the project's `private` folder, keeping the name.
5. Free check: `npm run market:type-run -- --dry`. The paid run (about a few cents, cap $0.50) is yours to type: `CR102_TYPE_GO=yes npm run market:type-run`. The result page appears at `private/cr102-result.md`.
