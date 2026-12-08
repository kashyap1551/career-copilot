# CR-59 report (2026-12-08): the CV is now read in two smaller calls. No AI call, no network call.

Branch cr-44-v2-day0, not merged. Run 1's answers were not opened (the script reads only whether each is saved, failed, and its token count).

## One finding for the go-live round (not fixed here)
**The app's own v2 check sends the refused shape.** `lib/v2/live/pipeline.ts` sends `cvReadSchemaE` (15 either-or fields, 40 fields) to Claude through OpenRouter. If the size is the cause, every v2 check would fail at its first call. `V2_ENABLED` is off, so no one is affected. The round covers scripts only. It is now a merge blocker in HANDOFF.

## What changed
- **B, the service's words:** for status 400, 404, 413, 422, 429 and 5xx, a failed record in `local-data/` keeps the message, the provider's name and the provider's message (ids removed, 400 characters), and the terminal prints one line. Never in a results file. All seven script commands do this. The app is unchanged; the privacy inventory test needed no new line.
- **C, two calls for a CV:** "cv" (`cvReadSchema`) and "cvfacts" (`cvFactsSchemaE`), same texts, 2,500 output tokens each; code merges and checks them. A merge that does not check is a failed call and is asked again. No prompt changed.
- **D, the gate:** `tests/v2/answerShapes.test.ts` counts each shape from the request the installed SDK builds. Ceiling 14 either-or and 22 fields (`adReadSchemaE`; Day 0C's shapes are smaller). The counts match the reviewer's table.
- No other script sent `cvReadSchemaE`; only SET-2 changed.

## Choices to check
- **Kept money now counts before the first call.** Until now the CV calls, which come first, did not see the $0.87.
- A matching is still asked when a CV call fails (it uses the CV lines); the pair counts as run only when both CV calls answered. So "call 2 failed" asks call 2 only.
- `tests/v2/set2Main.test.ts`, an existing test, changed because C changes its counts (hand-worked: 27 to 30 calls, $0.19 to $0.21 for its test set).

## Which shape goes where
| Who sends | Answer shapes | Model |
|---|---|---|
| SET-2 | cvReadSchema, cvFactsSchemaE, adReadSchemaE, matchSchema | Claude Sonnet 5.5 (OpenRouter) |
| Day 0C | cvReadSchema, adReadSchema, matchSchema | Qwen (Groq); gpt-oss-120b, Claude Haiku 5.5, Claude Sonnet 5.5 (OpenRouter) |
| Day 0, Day 0B | cvReadSchema, adReadSchema, matchSchema | Qwen, gpt-oss-120b (Groq) |
| CV-1, CV-2, Match 1 | cvReadSchema; cvReadSchemaC; matchSchema | Groq |
| App `/api/v2/cv` | cvReadSchema | gpt-oss-120b (Groq), unchanged |
| App v2 check (switch off) | **cvReadSchemaE**, adReadSchemaE, matchSchema | Claude Sonnet 5.5 (OpenRouter), unchanged |

## The dry run (exit 0)
- Hash **8e039e2f62**. Calls: **42** (6 CV, 12 ad, 24 matching). Whole set: likely $0.93, at most $1.83; cap $3.
- "Saved from earlier runs: **36** answers, kept and not asked again; $0.87 spent on them, counted against the cap."
- "Still to ask: **6** calls: cv owner, cvfacts owner, cv cv-x, cvfacts cv-x, cv cv-y, cvfacts cv-y. For those 6: likely $0.08, at most $0.17."

| Call | Answer shape | Either-or fields | Optional fields | All fields |
|---|---|---|---|---|
| cv | cvReadSchema | 4 | 0 | 22 |
| cvfacts | cvFactsSchemaE | 11 | 0 | 18 |
| ad | adReadSchemaE | 14 | 0 | 22 |
| match | matchSchema | 1 | 0 | 6 |

## Checks
- `npm run verify` exit 0: tsc OK, lint 0 errors 0 warnings, 320 test files, 4,306 passed, 2 skipped, build OK. `npm run e2e` exit 0: 12, 280 (2 skipped) and 16 passed.
- Two verify runs in between failed on timeouts only (3 old tests, none touched here) while other work loaded the Mac; the run after the load dropped was green.
- 17 break checks, all red, every file restored equal; among them one extra nullable field on the largest shape.
- 4D, Develop: D is a zero-tolerance gate on answer shapes.
- 4D, Deploy: a refused call's words are now kept locally for each call, which is monitoring.

## The owner's next step (only after the reviewer has read this report)
`V2_SET2_GO=yes EXPECT_INSTRUCTIONS_HASH=8e039e2f62 npm run v2:set2`

It asks only the 6 CV calls: likely about $0.08 (the dry run's figure; the round file said $0.05), at most about $0.17, or twice that if every answer needs its one repair. Hard cap $3, run 1's $0.87 counted.
