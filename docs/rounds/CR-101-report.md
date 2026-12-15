# CR-101 report: interview prep and gap plans on one ad (2026-12-15)

**Result: done. No paid call was made. Every switch stays off. The Market view stays off.**

## What a visitor gets, when each switch is on

| Switch | Needs | Under the result of one checked ad |
|---|---|---|
| `GAPS_ENABLED` (new) | `V2_ENABLED` | the button "Get advice for the gaps", then the advice |
| `INTERVIEW_ENABLED` | `V2_ENABLED` (no longer the Market view) | "Interview prep", the button, then up to 8 questions |
| `ATS_ENABLED` | `V2_ENABLED` | a link "CV file check" to `/v2/ats` |
| `MARKET_ENABLED` | `V2_ENABLED` | "Add to Market view" as before. With it on, advice and questions are asked in the Market view, not under the result |

- Same AI instructions (the approved interview instruction untouched), same code checks, same caps (60 and 40 a day), same two requests as before. Advice shares the Market view's daily counter.
- What is asked under a result stays on the screen. Nothing is saved, in the browser or on the server; a reload removes it.
- `/privacy` (read when the site is built): a new section "Advice and interview questions under a result" with the switches that are on, and a "CV file check" section (AT1, AT2). Without the Market view only. All **DRAFT**.

## Checks

| Check | Result |
|---|---|
| `npx tsc --noEmit`, `npm run lint` (0 errors, 0 warnings), `npm run build` | green |
| `npm test` | 391 files, 5,171 passed, 2 skipped (run with `--maxWorkers=3`: `npm run verify` itself fails with a time-out in closeSpelling X5 whenever other programs load the Mac, as before) |
| New unit tests | tests/cr101/switches.test.ts (all 16 switch combinations; each request with its switch alone and together; the grouping still needs the Market view) and tests/cr101/privacy.test.ts (the page for all 16 combinations) |
| `npm run e2e:after` (new) | 28 passed on the build without the Market view (none, gaps, interview, ats, all three) and 4 on the build with it (all four) |
| `npm run e2e` | 12, 258 and 273 passed (87 skipped) |
| `e2e:market`, `e2e:interview`, `e2e:ats` | 32, 20 and 12 passed |
| `e2e:a11y` | new set `single` 56 passed; sets `v2` and `all` clean (the others unchanged) |

**Break checks** (copy saved, one break, red, restored, equal): interview prep needing the Market view again (6 tests red); the gap request open for the Market view only (3 red); the CV file check section of `/privacy` removed (2 red); the grouping request opened by `GAPS_ENABLED` (1 red). All four turned red.

## Existing tests I had to change (each recorded in DECISIONS)

- tests/interview/plan.test.ts S1: interview prep no longer needs the Market view.
- tests/market/privacySwitch.test.ts MP4: it said interview prep without the Market view adds nothing to the page; now it says none of the Market view's sentences appear (the new section is held by tests/cr101/privacy.test.ts).
- tests/privacyInventory.test.ts: the new file's two links and its "no effect" check.

## For you to decide

1. **Approve the DRAFT words** before any of the three switches is set in Vercel: docs/market/WORDS-TO-APPROVE.md, section "CR-101" (U1, U2 on screen; AS-H, AS1 to AS4, AS6, AS7 on the privacy page; AT1, AT2 for the file check). AS6 and AS7 give the default limits 60 and 40.
2. **Builder's choices to confirm:** with the Market view on, advice and questions are asked there and not under the result (so its old privacy sentences stay true); nothing under a result is saved; the advice shares the Market view's daily counter.
3. How to switch each on: docs/SWITCH-ON.md (rewritten; the Market view is section 4, "stays off").

## Also updated

README (the four features, the Market view "built, tested twice, not shipped", the picture), docs/SWITCH-ON.md, docs/HANDOFF.md, docs/DECISIONS.md, and private/CASE-STUDY-NEW-VERSION.md (595 words, on your computer only).
