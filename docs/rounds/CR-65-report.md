# CR-65 report (2026-12-08): version 2 has the new look. No AI call. Not merged.

Branch cr-65-look, cut from main 32e98a3 (pull request #18 merged).

## Decide before merging
1. **The cards count must-haves only** ("You meet 2 of 4 must-have requirements"). That is what the code already counts; the mockup's "7 of 11" counts every requirement and would be a new count.
2. **Found, not changed:** a remote-work requirement that names no place counts as "met" with **no CV line** (`lib/v2/logisticsRule.ts`, line 128). This breaks the rule that every "met" cites a CV line. The round forbids changing how version 2 counts. I kept the new words from claiming a line for every match.
3. **Old tests changed**, because the round changes the look and the words: the colours pinned in four browser test files; the dark-grey test (the family's greys are cool, the old test asked for warm); version 2's first screen (`home-on.txt`, V2L-1); stored words 60 to 62; one more Privacy link in the data-flow guard. Version 1's stored words did not move.
4. **No "See an example report" button.** `/demo` exists, but it shows version 1 and says so. The top bar still links it.

## What changed
- The family's colours, shadows and font stack on every page, light and dark (`app/globals.css`); the older colour names now point at them. Control border `#848b98` in light.
- The top of `/`: headline, line and a "Check my fit" button that leads to step 1, above the three steps.
- The result: a headline, four cards (fit, met, partly, missing), the requirements with their CV lines, the qualities beside them, and a sidebar. On a phone the sidebar is a menu button and drawer, as in Pipefinch.
- With the switch off, version 1's `/` reads as before (OFF1, unchanged).

## Left out of the mockups (nothing behind them in version 2)
"Past checks" and its card; "Your CV" as a page; the search box; the bell and avatar; "Download the report"; "Before you apply"; "Show all"; the "Account" heading; the written summary under the fit level; and on the site page the app preview picture, the "Version 2" pill, "How it works", "Example report", "Enter access code".

## Chosen to differ from the pictures
- The hero follows Light or Dark (the mockup is dark only). Steps 1 and 2 keep the existing top bar.
- The check-mark logo stays (it is also the tab icon). No font is downloaded: Inter shows only where the device has it. Smallest text 13px, not 12.
- No "Proof found" pills (see 2). Rows keep the line numbers, "Must-have", and "Written by AI" or "Checked by code".
- "What a CV can't show" stands where the two left-out cards were.

## New DRAFT words (also in docs/v2/DRAFT-SENTENCES.md, L1 to L14)
- "See how well you fit a job before you apply"
- "Add your CV and paste a job ad. You see where you stand, requirement by requirement, with lines from your own CV as proof."
- "You meet N of N must-have requirements" · "Checked against your CV, line by line." · "Must-haves met"
- "N met" · "N partly" · "N missing" · "Must-haves you meet" · "Must-haves you meet in part" · "Must-haves you do not meet"
- "New check" · "Your fit" · "Proof, not a score" · "The CV lines shown with a match are your own, word for word."
- Read aloud only: "Menu" · "Close menu" · "Main"

## 4D
- **Measured:** `npm run verify` exit 0: tsc OK, lint 0 errors 0 warnings, 332 test files, 4,403 passed, 2 skipped, build OK. `npm run e2e` exit 0: 12, 258 and 72 passed. Break checks, both red, files restored equal: `#8a919e` back (4 tests fail); "2 met" typed into a card (RV3 and V2L-17 fail). Pictures in `screenshots/cr-65/`, on this computer only (git ignores the folder).
- **Cut and why:** everything under "Left out"; no new feature to fill a mockup.
- **Left for Deploy:** the owner's look on the live site, phone and computer.

## Closing
- **Out of scope:** what version 2 asks the AI and how it counts; the switch; Vercel and OpenRouter settings.
- **A failure that would surprise a junior engineer:** our drawing of the fit ring was named `ring`, which Tailwind already uses for an outline, so a square appeared around it. Every test passed; only the picture showed it.
- **Did we solve the right problem?** The look matches the mockups where there is a feature. Whether the must-have headline reads well on a real ad is for the owner's look.
