# CR-61 report (2026-12-08): stopped at B.3. No AI call, no network call.

Branch cr-44-v2-day0, not merged. `/privacy`, `lib/privacy/*` and `V2_ENABLED` are unchanged.

## Read first
**An 8,000-character CV and an 8,000-character ad do not fit under 35,000 tokens.** B.3 says to stop and report, and not to lower the CV limit. So the round's goal is not met, and it needs a decision.

## The two limits and the time
| Setting | Now | CR-61 |
|---|---|---|
| CV limit, version 2 | 12,000 characters | 8,000 decided, **not built** |
| Ad limit, version 2 | 20,000 characters | **no value passes** |
| `maxDuration` | 60 seconds | unchanged (provisional: 240) |

## What changed
- **A:** five dated lines in DECISIONS (A.4 and A.5 as you read them; I did not open the pages).
- **B.2:** `LIVE_OUT.cv` is 6,500 (was 2,500); `cvfacts` stays 2,500. Tests first; one break check (room back to 2,500: 3 tests red, restored equal).
- **Not done:** B.1, B.4 to B.7, C, D.

## B.2 working
- "cv": 2,258 tokens x 8,000 / 3,554 characters = 5,083; x 1.25 = 6,354; up to 500: **6,500**.
- **A difference from the round file:** the owner's CV is 3,554 characters as the page counts them. "About 3,800" is the prompt with its line numbers; it would give 6,000, only 18% to spare.
- "cvfacts": most per character is cv-x: 202 x 8,000 / 860 = 1,880; x 1.25 = 2,350; up to 500: **2,500**.

## B.3 working
CR-60's stand-in (it was not committed; re-run from that session's log, and it gives CR-60's published results). Made-up texts; "cv" answers 5,083, "cvfacts" 1,880, ad 4,057, match 3,000; 25 requirements.

| Ad characters | Tokens after "ad" | Cap needed for "match" to be asked |
|---|---|---|
| 20,000 | 31,045 | 40,899 |
| 15,000 | 29,378 | 39,232 |
| 12,000 | 28,378 | 38,232 |
| 10,000 | 27,712 | 37,566 |
| 8,000 | 27,045 | 36,899 |

- It is not only the cap's caution: at 8,000 the matching itself would end at 35,899.
- **How firm:** one reading of B.2 passes at 8,000, by about 200 tokens: "cv" scaled on 3,800 and "cvfacts" from the owner's answer alone. It stops again with 36 requirements, as many as SET-2's longest ad listed.
- At CV 8,000 the largest ad tried that finished was 2,000.

## For your decision
| Choice | In the stand-in | The catch |
|---|---|---|
| Keep 8,000 CV, cap 41,000 | ads up to 20,000 finish | about 19 cents for that check; see "ad room" below |
| Keep cap 35,000, CV 7,000 | an 8,000 ad finishes | only 32 tokens inside the cap's check; changes the owner's decision |
| Keep cap 35,000, CV 4,500 | a 20,000 ad finishes | about 860 tokens inside the check; a CV of under 2 pages |

- **Ad room, not in the round:** "ad" may write 5,000 tokens. SET-2's longest ad (6,664 characters) used 4,057; at that rate an ad over about 8,200 is cut off. A higher cap alone does not make long ads safe. The ad limit should be set with this room in mind.
- **C, ready to apply:** slowest measured milliseconds per token: cv 6.7, ad 7.1, match 7.2. A repair on "cv" (43 + 34 s), "cvfacts" 13, "ad" 29, "match" 22: about 141 s; x 1.5, up to 30: **240**.
- **While waiting** the visitor sees the greyed button "Checking…", nothing else. The page has no time limit of its own. If the route runs out, it shows "The server returned an error (504)."

## New wording
None. B.6's DRAFT sentence is not in the code yet.

## Checks
- `npm run verify` and `npm run e2e`: both exit 0. Verify: tsc OK, lint 0 errors 0 warnings, 323 test files, 4,334 passed, 2 skipped, build OK. Browser: 12, 280 (2 skipped) and 20 passed.
- 4D, Develop: the stand-in found the limits do not fit before any was built or paid for.
- 4D, Deploy: nothing deployed to the live site; the switch stays off.

## Closing
- **Out of scope:** the cap, the ad and match answer room, `/privacy`, the switch, the merge.
- **A failure that would surprise a junior engineer:** a longer CV costs three times: it is sent twice, and its answer grows.
- **Predicted against actual:** predicted, some ad from 8,000 to 20,000 characters would finish. Actual, none did.
- **Did we solve the right problem?** Partly. Turning long inputs away is right, but at a 35,000 cap the limits are too small to be useful. The cap or the CV limit has to move first.
