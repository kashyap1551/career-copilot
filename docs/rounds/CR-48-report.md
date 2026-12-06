# CR-48 report: a fresh, fair matching run for Qwen

No AI call by Claude Code. Pins unchanged: Day 0B 005a88c15d, CV-2 e514ead2ab, evidence step 58a61287f4 (parked).

## What changed
- **`npm run v2:match1` has a new default mode (no flag).** It asks the 12 matchings with the Day 0B matching prompt, unchanged (hash **005a88c15d**, the Day 0B hash), on the saved ad and CV readings of the chosen model (`local-data/v2-day0b/A/` for Qwen, read only; no ad or CV call). After the model: the id read and the can't-tell rule.
- Answers go to `local-data/v2-match1/<model>/` (never over Day 0B's files). Results go to `docs/v2/MATCH-1-RESULTS.md`: the Day 0B matching and verdict bars, the "Incomplete" rule (a failed or never-asked call means no bars), a split by requirement type (new, counts only), and one line with what the same answers score without the two steps. A later gpt-oss run adds its section and keeps Qwen's.
- Paced and waiting as Day 0B (up to 3 waits after a 429 that names a wait; a daily limit stops it cleanly). CLAUDE.md now lists the script.
- **The candidate step is parked, not removed:** `V2_MATCH_STEP=candidates` still works, with its own folders and files. Nobody runs it. Decision recorded in DECISIONS and HANDOFF.
- **Plan, committed before any call:** `docs/v2/MATCH-1-PLAN.md` (question, run, cap 60,000, bars, decision rule). With 9 of 12 keys at Long shot, "beats always Long shot" needs at least 10 of 12.

## The tests
- 10 new (`tests/v2/match1Default.test.ts`, hand-worked: 8 of 48 rows agree with the id read, 0 of 48 without): the prompt and hash are Day 0B's; the readings are reused (12 calls, no ad or CV call, Day 0B files untouched); the id read is applied; a failed call makes the run Incomplete and the same command asks only that one; a 429 with a wait is waited out (3 waits, then failed); a daily limit exits 2 with no results; the type split; gpt-oss left out until its reading exists.
- **One existing test edited:** M1 of `match1Main.test.ts` now sets the flag (one line), because it checks the parked mode's `--dry` and the default changed. Its other 8 tests are untouched and green.
- **Break checks, each red then restored (files equal to the saved copies):** id read off in the default rule: D4 and D5 red; `readRequirementId` returning the field: CT10 to CT12, D4, D5 red; default mode with another prompt: D3 red; no waits in the default mode: D7 red.
- `npm run verify` green: 280 files, 3,659 passed, 2 skipped; lint 0 and 0; build OK. `npm run e2e` green: 264 passed, 2 skipped.

## Worth knowing
- Same prompt, temperature 0 and seed as Day 0B: Qwen may well give nearly the same answers, so the fresh score should land near the 73.9% rescore. That would still be the first number that counts.
- The ad-reading rows in the results table come from Qwen's saved Day 0B readings, not from this run. The decision rule looks only at the matching, verdict and budget rows. If an ad-reading row is not met, I will say so; your call.
- gpt-oss's fresh Day 0B (tomorrow) is scored as before, without the id read in the main table, with the rescore section added by `rescoreCr47.ts`. gpt-oss never wrote the whole line, so it changes nothing there.
- Two slips avoided this round: I read each file before editing and used Python or the Edit tool, no `sed -i`, no `;` in shell lines.

## Your commands, each with `--dry` first
1. **MATCH-1 for Qwen (tonight; uses only Qwen's allowance; about 30,500 input tokens by estimate, cap 60,000):**
   `npm run v2:match1 -- --dry --model qwen/qwen3.8-27b`, then
   `V2_MATCH1_GO=yes EXPECT_INSTRUCTIONS_HASH=005a88c15d npm run v2:match1 -- --model qwen/qwen3.8-27b`
2. **Tomorrow, gpt-oss-120b:** `npm run v2:day0b -- --dry`, then `V2_DAY0B_GO=yes EXPECT_INSTRUCTIONS_HASH=005a88c15d npm run v2:day0b`. Then its rescore: `npx tsx scripts/v2/rescoreCr47.ts local-data/v2-day0b B openai/gpt-oss-120b docs/v2/DAY0B-RESULTS.md`. Then `npm run v2:match1 -- --dry --model openai/gpt-oss-120b`, and `V2_MATCH1_GO=yes EXPECT_INSTRUCTIONS_HASH=005a88c15d npm run v2:match1 -- --model openai/gpt-oss-120b`.
3. **CV-2:** `npm run v2:cv2 -- --dry`, then `V2_CV2_GO=yes EXPECT_INSTRUCTIONS_HASH=e514ead2ab npm run v2:cv2`.

If a run stops on a daily limit, type the same command again when the allowance is back: saved answers are kept.

## Hash
Day 0B and Match 1 default mode: **005a88c15d**.
