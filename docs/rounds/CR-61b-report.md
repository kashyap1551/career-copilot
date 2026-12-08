# CR-61b report (2026-12-08): CR-61 is finished. No AI call, no network call.

Branch cr-44-v2-day0, not merged. `/privacy`, `lib/privacy/*` and `V2_ENABLED` are unchanged. Done-when is met.

## Read first
1. **I raised the matching's room from 3,500 to 4,500.** Your B.2 said to keep it unless SET-2's answers show it is short. They do: the matching on SET-2's longest ad wrote 2,988 tokens, which at 8,000 characters is 3,588.
2. **With a CV of 8,000 characters there is no money room for a repair.** In the stand-in, one badly formed first answer on any step ends in the stop message, even with a 4,000-character ad. That check's money is spent. With a CV of 3,554 and an ad of 8,000, a repair fits on three steps of four (not on "ad").

## The limits and the time
| Setting | Before | Now |
|---|---|---|
| CV limit, version 2 | 12,000 | 8,000 characters |
| Ad limit, version 2 | 20,000 | 8,000 characters |
| Cap per check | 35,000 | 40,000 tokens |
| Room: cv, cvfacts, ad, match | 6,500, 2,500, 5,000, 3,500 | 6,500, 2,500, **6,500**, **4,500** |
| `maxDuration` | 60 | 240 seconds |

## The stand-in (`npx tsx scripts/v2/standIn.ts`, made-up texts)
Tokens used after each step; 25 requirements. All finish with no repair.

| CV | Ad | cv | cvfacts | ad | match |
|---|---|---|---|---|---|
| 8,000 | 8,000 | 10,329 | 17,455 | 27,859 | 37,301 |
| 8,000 | 6,000 | 10,329 | 17,455 | 25,974 | 34,519 |
| 8,000 | 4,000 | 10,329 | 17,455 | 24,091 | 31,739 |
| 3,554 | 8,000 | 5,934 | 10,445 | 20,849 | 28,721 |

- 8,000 and 8,000 also finish with 36 and with 47 requirements (37,521 and 37,741).
- The stand-in now scales the "ad" and "match" answers with the ad, and cuts off an answer longer than its room.
- The largest case costs about $0.20 at CR-61's prices.

## Working
- **B.2, "ad":** 4,057 x 8,000 / 6,664 = 4,871; x 1.25 = 6,088; up to 500: **6,500**.
- **B.2, "match":** 2,988 x 8,000 / 6,664 = 3,588 (over 3,500); x 1.25 = 4,485; up to 500: **4,500**.
- **C:** one repair on the largest step, "ad": 46.2 s + 34.6 s, then cv 34.1, cvfacts 12.6, match 25.8: 153 s; x 1.5 = 230; up to 30: **240**.

## What else changed
- The page and the server turn away a longer CV or ad before anything is sent (server: 413). Both count an ad without the empty space around it.
- The two "too long" sentences are version 1's approved ones with the new limits.
- Privacy drafts: P10 says 40,000, in the sentence and in its note.
- Tests first. Changed because the round changes their values: LC9, LP1, CL5, TC1, TC2, TC5 to TC10. New: SL1 to SL9, SI1 to SI3, V2L-6 (browser).
- 7 break checks, all red, every file restored equal: server CV check (SL4, SL7), server ad check (SL6, SL7), page limit (SL8), ad room, match room, cap, time.
- One slip of mine: I first worked 3,588 as 3,587; the stand-in test caught it.

## New wording (DRAFT)
- "This check stopped before it finished, to keep its cost down. Trying again may work."

## Left as it is (your call)
- A **file** over 12,000 characters still gets version 1's file message, which says 12,000. The file reader counts the raw text, so giving it 8,000 would refuse some CVs that fit.
- `/v2` with the switch off (the CV step only) keeps 12,000.
- A job link can put more than 8,000 characters in the box; the page then says it is too long and the visitor cuts it.
- The matching can still be cut off if the AI writes long reasons: one SET-2 matching used at least 2,933 tokens for 24 requirements.

## Checks
- `npm run verify` exit 0: tsc OK, lint 0 errors 0 warnings, 325 test files, 4,349 passed, 2 skipped, build OK.
- `npm run e2e` exit 0: 12, 280 (2 skipped) and 24 passed.
- 4D, Develop: the stand-in is now a committed guard with a test, so a changed limit shows before money is spent.
- 4D, Deploy: nothing went to the live site; the switch stays off.

## Closing
- **Out of scope:** `/privacy`, the switch, the merge, version 1's limits.
- **A failure that would surprise a junior engineer:** an answer's room is counted against the cap before the answer exists, so more room also means less money left for a repair.
- **Predicted against actual:** predicted (your A.3), 8,000 and 8,000 fit under 40,000. Actual, they do, with about 2,700 to spare at the end and none for a repair.
- **Did we solve the right problem?** Yes for the three risks. How often a first answer is badly formed is the number to watch in the log lines (`repaired`): SET-2 had 1 in 42 calls.
