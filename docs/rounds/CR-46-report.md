# CR-46 report: Qwen's Day 0B failed on our pacing again

No AI call by Claude Code. Prompts untouched: the Day 0B hash is still **005a88c15d** (CV-2: e514ead2ab).

## A. The false result is gone
- A run with any failed or never-asked call now writes "**Incomplete: {n} of {m} calls failed. Not scored.**", lists the calls, and shows no bars, splits or verdicts. A pair that never ran is "not run", never a verdict.
- `docs/v2/DAY0B-QWEN-RESULTS.md` is rewritten from the saved files: 11 of 19 calls failed, 8 never asked, 1 pair ran (P01), 11 pairs not run. The 8 answered calls are kept.

## B. The cause
- **What Groq's pages say** (read 2026-12-06 at https://console.groq.com/docs/rate-limits and https://console.groq.com/docs/errors): nothing about our question. They do not say whether `max_completion_tokens` counts against the minute when a request is sent. They do not give the 429 text for a token overrun. They do not say if the minute is rolling or fixed. What they do say: "Rate limits are measured in: ... TPM: Tokens per minute"; "retry-after is only set if you hit the rate limit and status code 429 is returned"; for output "an OTPM limit caps how many completion tokens your organization can generate per minute, regardless of how many input tokens are sent." The table lists qwen/qwen3.8-27b at 8K TPM, and the page says the table is "a high level summary".
- **So the cause is an inference, not a quote.** What we know: Qwen's 429s named `max_completion_tokens`, the header limit was 8,000, and the failures alternate.
- **What our pacer counted:** the tokens a call used (about 2,500 for an ad), from the moment it started. For an ad it asks for up to 5,000 output and its input is about 1,700, so a call asks for about 6,700.
- **What fits the data:** Groq counts input plus the requested output for a minute after the call ended.
  - After a pass, our pacer waited 60 s from the start; the pass had ended 1.4 to 3 s later, so the next ask came a little early and was refused (ads ad-05, v2-01, v2-03).
  - The refused call took nothing from our window, so the next ask went at once, 1.5 s later, and passed.
  - The CV reading of dev failed with no wait at all: our pacer saw 3,402 used and let it go, but the two earlier calls counted about 7,100 requested.
- This is not proven. The next failure will show Groq's own numbers, because the failed record now keeps the 429 words (organisation id removed, no CV or ad text, tested).

## C. The fix (both scripts)
- Each call counts as its real input plus its `maxOutputTokens` (twice if repaired), from its end plus 2 s. A call waits until the window plus its worst case is under 90% of the limit.
- A 429 that names the token limit but no wait: wait until the window is empty (a whole minute if it is already empty), ask again. One of the 3 waits.
- A call whose worst case alone is over 90%: its output limit is lowered (only some ad readings: to between about 3,460 and 5,000 tokens, instead of 5,000), never under 150% of what that model's answered calls of that kind wrote. If that cannot fit, the run stops with a plain message. The matchings and CVs fit and are not cut. A cut can truncate a long answer; the floor is the guard.
- Cost in time: each ad reading now has the minute to itself. Qwen's rerun is 19 calls, about 20 minutes.

## Tests and checks
- New: `tests/v2/cr46.test.ts`, 16 tests. They cover: a failed call prints no bars, a not-run pair is not a verdict, a full run is scored as before, the observed sequence, a 429 without a wait, the output cut, separate windows for the two models, the failed record.
- Break checks (copy, break once, red, restore, equal): used-token counting back, 1 test red (the whole-run observed sequence); no recovery wait, 1 red; no cut, 3 red; scoring failed runs, 5 red; keeping the organisation id, 2 red; counting from the start, 3 red; not marking not-run pairs, 1 red.
- **One existing test changed:** W7 in `tests/v2/cv2Main.test.ts`. It counted the tokens each call used, which is the rule this round replaces. Its new hand count is in the test. No other existing test changed.
- `npm run verify` green (273 files, 3,588 passed, 2 skipped, lint 0 and 0, build OK). `npm run e2e` green (264 passed, 2 skipped).

## Open points for you
- The CV-2 results file still scores a failed CV call as a failed check, not as "Incomplete". I left it, because its existing tests expect that. It is the same kind of fault; say if you want it fixed.
- The old CR-45c `pacedCall` default ("used") stays so the old tests stand; both scripts pass "requested".

## Your commands, each with `--dry` first
1. **Qwen's Day 0B again** (asks only the 11 failed and 8 missing calls, keeps the 8 answered):
   `npm run v2:day0b -- --dry --model qwen/qwen3.8-27b`, then
   `V2_DAY0B_GO=yes EXPECT_INSTRUCTIONS_HASH=005a88c15d npm run v2:day0b -- --model qwen/qwen3.8-27b`
2. **Tomorrow, gpt-oss-120b** (finishes ad v2-03 and the 12 matchings):
   `npm run v2:day0b -- --dry`, then `V2_DAY0B_GO=yes EXPECT_INSTRUCTIONS_HASH=005a88c15d npm run v2:day0b`
3. **Then CV-2:** `npm run v2:cv2 -- --dry`, then `V2_CV2_GO=yes EXPECT_INSTRUCTIONS_HASH=e514ead2ab npm run v2:cv2`
