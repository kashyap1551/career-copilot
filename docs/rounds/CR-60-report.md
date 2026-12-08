# CR-60 report (2026-12-08): the go-live build. No AI call, no network call.

Branch cr-44-v2-day0, not merged. `/privacy`, `lib/privacy/*` and `V2_ENABLED` are unchanged.

## Read first: three things that could break a real check (found, not changed)
1. **A long CV may not fit the first call.** "cv" may write 2,500 tokens. The owner's CV (a prompt of about 3,800 characters) used 2,258 of them. A CV not much longer would likely be cut off, repaired once, cut off again and fail with "not in the expected shape". The page accepts 12,000 characters. No longer CV has been tried with this model.
2. **Time.** The route may run 60 seconds (`app/api/v2/check/route.ts`). S07 took 67.6 seconds with its two CV calls (SET-2's 51.8 did not count them).
3. **A long CV can hit the new cap.** In a stand-in run (made-up texts, answer sizes like SET-2's longest): a CV of 6,000 characters finished with the longest ad (20,000); a CV of 12,000 was stopped with an ad of 5,000 and finished with one of 2,000. "A shorter job ad may help" is only sometimes true.

## What changed
- **A:** five dated lines in DECISIONS; `docs/v2/SET-2-RESULTS.md` committed as run 2 wrote it.
- **B:** the app reads the CV in two calls, "cv" and "cvfacts", merged and checked by code. A merge that does not check is the existing "not in the expected shape". `/api/v2/cv` is unchanged. The shape gate now runs on the app's real requests; it failed on the old pipeline first (15 either-or, 40 fields).
- **C:** a check stops before any request, a repair too, that could take it past 35,000 tokens: status 413 and the new sentence.
- **D:** one log line per AI call (`lib/v2/live/callLog.ts`). The one summary line a check stays.
- **E:** the v2 page has version 1's own "Delete everything saved on this device" (same words, question and removals). It also drops the report on screen, and an answer still on its way is ignored.
- **F:** the privacy drafts are up to date (P3, P5, P7 to P7d, P10; C9 and C10 are true again).

## The shapes the app sends to Claude
| Call | Answer shape | Either-or | Optional | All fields |
|---|---|---|---|---|
| cv | cvReadSchema | 4 | 0 | 22 |
| cvfacts | cvFactsSchemaE | 11 | 0 | 18 |
| ad | adReadSchemaE | 14 | 0 | 22 |
| match | matchSchema | 1 | 0 | 6 |

## The cap against SET-2's pairs (CV calls included)
- Real totals per check run from 14,735 (S24) to **31,447 (S07)**; next is S17 with 26,187. SET-2's budget bar (21,750 for S07) did not count the CV calls.
- S17 and S07 both finish, S07 with its repair. S07's margin is about 1,300 tokens (the split between its two matching answers was not saved, so it is assumed).
- A check the size of S17 whose matching needed a repair would be stopped.
- **A choice to check:** the worst case is the input estimate **plus 1,500** plus the output limit. Without the 1,500 the estimate was up to 1,317 tokens under on real calls, and a check could pass 35,000. The estimate assumes about 3 characters a token, which is low for Chinese or Japanese text.

## The log line's fields
`event` ("v2-call"), `step`, `model`, `promptHash`, `ok`, `status`, `ms`, `tokensIn`, `tokensOut`, `repaired`, `checkTokens`. A value that is not of its field's kind is written as null.

## What version 2 keeps in the browser
| What | Where |
|---|---|
| The Light or Dark choice, if one is made | localStorage `career-copilot.theme` |
| The access code; the tick | this tab only: `career-copilot.access-code`, `career-copilot.consent` |
| Saved profile, saved ads, board notes | the database `career-copilot`. Version 2 writes nothing there; it holds what version 1 saved |

The CV text, the ad and the report are only in the page's memory. All of the above is deleted by the button; the browser test saves, deletes, reloads and finds nothing.

## New wording (DRAFT)
- "This check stopped before it finished, to keep its cost down. A shorter job ad may help."
- The privacy sentences in `docs/v2/DRAFT-SENTENCES.md`, "For /privacy at go-live".

## Checks
- `npm run verify` exit 0: tsc OK, lint 0 errors 0 warnings, 323 test files, 4,333 passed, 2 skipped, build OK.
- `npm run e2e` exit 0: 12, 280 (2 skipped) and 20 passed.
- 28 break checks, all red, every file restored equal (`docs/rounds/CR-60-breaks.txt`).
- Existing tests changed because B makes four calls, values worked by hand: `tests/v2live/standIns.ts`, `pipeline.test.ts`, `handler.test.ts`. The words baseline gained only the button's words (three v2 screens, two sizes).
- 4D, Develop: the shape gate and the token cap are guardrails, each with break checks.
- 4D, Deploy: one line per AI call is the monitoring, with the repair rate in it.

## Closing
- **Out of scope:** `/privacy`, the switch, the merge, the output limits, the route's time limit, `/api/v2/cv`.
- **A failure that would surprise a junior engineer:** the answer shape is sent to the model and counted as input, so an estimate made from the instructions and the text alone is too low.
- **Predicted against actual (C.3):** predicted, the largest real pair stays under the cap. Actual, it does, but a whole check is up to 31,447 tokens, not 21,750.
- **Did we solve the right problem?** Cost, yes. Before the switch goes on, items 1 and 2 above matter more: they would fail a check that the money has already been spent on.
