# CR-63 report (2026-12-08): the approved replacements, the tab title, the shaky test. No AI call. Not merged.

Branch cr-63-ready, cut from main 2703e4d.

## Decide before merging
1. **How the four pages follow the switch:** `/applications`, `/plans`, `/demo` and `/demo/applications` work as `/privacy` does. With the switch on, `proxy.ts` serves the same page with the new sentences. Each has an own address ending in `/v2`: "not found" with the switch off, leading back with it on.
2. **"Show only" (the hand-added skill, `/demo`):** I show the one sentence with no "Details" under it.
3. **The demo's notice without interview packs** (not on screen today) ends with the same two approved sentences.

## What changed
- **A:** two DECISIONS lines (and two for my choices); all 57 rows of `GO-LIVE-WORDING.md` marked APPROVED, the tables now give the new sentences.
- **B, switch on only:** tab and description of `/`, the CV box's sentence, the missing-settings message, the two board sentences, the end of the demo's notice, the hand-skill note, the LinkedIn note, the free plan's list.
- **C:** V2L-8 waits for the "Delete everything" button, which is drawn only once the page is listening.

## Tests
- Written first: SP1 to SP13 (`tests/v2live/switchedPages.test.ts`) and whole pages in the browser, V2L-12 to V2L-15. Their expected words were made by hand from today's words and the approved sentences, before any code changed.
- Switch off: version 1's browser tests and stored words are untouched and pass.
- Existing tests changed because the round changes what they state: SW3 (the addresses the switch watches), LH4 (the message), the stored words 60 to 62.
- Break checks, both red, files restored equal: "Interview pack" shown with the switch on (SP5, SP13, V2L-12); removed with it off (SP4, PL2, SH31-3).
- V2L-8: with a slow page it failed 4 of 4 without the wait and passed 4 of 4 with it. Then 30 times in a row on each of 4 screens: 120 of 120.

## 4D
- **Measured:** `npm run verify` exit 0: tsc OK, lint 0 errors 0 warnings, 329 test files, 4,389 passed, 2 skipped, build OK. `npm run e2e` exit 0: 12, 258 and 60 passed.
- **Cut and why:** no other sentence changed (the round's rule). No setting in Vercel or OpenRouter.
- **Left for Deploy:** the reviewer's merge, then HANDOFF's go-live steps from step 2.

## Closing
- **Out of scope:** the switch itself, any other wording, the merge.
- **A failure that would surprise a junior engineer:** a page can be fully visible and not yet listening. Other version 2 browser tests also type right after opening the page; they passed here, but could be shaky the same way.
- **Did we solve the right problem?** Yes: with the switch on, every sentence the wording list flagged is replaced. The demo and the plans page still describe version 1 features, now said to be an earlier version or planned.
