# Day 0B: the second run (CR-45b), written before any call

The first run (docs/v2/DAY0-RESULTS.md, unblinded: A was `qwen/qwen3.8-27b`, B was `openai/gpt-oss-120b`) did not give a model that meets every bar. This is the plan for one more run, within what CR-45 allows: prompts and the order of calls only, at most 150,000 tokens in all, run once.

## What the first run showed
- **qwen (A) was not judged.** 13 of its 27 calls were refused with status 429. Its numbers measure the refusals.
- **gpt-oss-120b (B) answered 24 of 27 calls.** 3 failed with status 400 (ads v2-06 and v2-09, and the owner's CV), cause unknown; they cost two unread ads and two unmatched pairs.
- Where it answered: ad reading is close (134 of the 147 key requirements of the 10 ads it read, 91.2%; over all 178, 75.3%), no invention to speak of (1 of 149), tasks 83.3%. It missed mostly logistics (6 of 11).
- **Matching is the weak part:** status agrees in 48.9% (bar 75%). "Partly" became "can't tell" 17 times and "missing" 14 times; "missing" became "can't tell" 16 times.

## The two fixes I propose
1. **Prompt rules for the two readings that failed, plus diagnostics (built, run in Day 0B).**
   - Ad prompt: the facts of the job (hours a week, duration, start date, place, contract type, work permit, working language) are must items of type logistics even in a list of facts; summaries at most 12 words (shorter answers, in case the 400s were an output that ran too long).
   - Match prompt: a skill, tool, degree, language or kind of experience is never "can't tell"; "partly" is for something related but smaller (same field, other tool; fewer years; lower level; course instead of job).
   - The ad output limit goes from 3,500 to 5,000 tokens (matching 3,000 to 3,500), because gpt-oss spends part of the limit on its own reasoning.
   - A failed call now records the service's error type and code (short identifiers) and the length of a rejected output; never its words. So if a 400 comes again, the results say why.
   - Texts: `lib/v2/promptsB.ts` (the first prompts are untouched; their hash stays fddb66ae19). New hash: **005a88c15d**.
2. **Not built, for the reviewer to decide: the CV reading names each skill alone.** CV-1 showed the model returns "Git and GitHub", "SQL basics", "CRM (HubSpot)" as one item, so the exact-name bar fails though the words are there. Either one more rule in the CV prompt ("one tool or skill for each item; leave out words such as basics") with a second CV-1, or a code step that splits and strips. It changes the CV prompt, which Day 0B does not measure, so it needs its own CV-1 plan.

## What is the same
The set (12 ads, 3 CVs, 12 pairs), the answer keys, the bars of docs/v2/DAY0-PLAN.md with its CR-45 amendment (including "beats always answering the most common key level"), the scoring code, the CR-44 line numbers.

## What is different
- One model: gpt-oss-120b (`reasoningEffort` low, as before). qwen is not run again here: its limit was hit, and 150,000 tokens do not cover two models. It can get its own run when its limit has reset.
- Raw answers in `local-data/v2-day0b/` (not in git); results in `docs/v2/DAY0B-RESULTS.md`. The model is named in the file, since the blind part is over.
- Budget: at most 150,000 tokens in all (the first run used 62,729 for this model). Each call is asked of the budget at its worst case first. One run; a call that fails is not asked again. Like Day 0 it may wait once after a 429 that names a wait (CLAUDE.md).
- The owner types it: `npm run v2:day0b -- --dry`, then `V2_DAY0B_GO=yes EXPECT_INSTRUCTIONS_HASH=005a88c15d npm run v2:day0b`. The Day 0 word and hash do not open it.

## After the run
Results committed first. If gpt-oss meets every bar: it is named for each task it won in `lib/v2/models.ts` and in DECISIONS. If not: the table says which bars, and fix 2 and a reread of the keys (the reviewer reads three) are the next step. The verdict code of CR-45 part 1 stays whatever the result.

---

## Amendment of 2026-12-06 (CR-45c), written before any further call

**What happened.** The owner typed Day 0B and stopped it with Ctrl+C at 13:35 Berlin time: the free daily token allowance of gpt-oss-120b was used up (docs/v2/DAY0-RESULTS.md, the last section). The 3 CV readings and 11 ad readings are saved; ad v2-03 failed again with 400; no matching ran. **The partial run is not scored.**

**What changes** (prompts, set, keys' rule, bars, caps are not changed by this amendment; the hash is still 005a88c15d):
1. **The same command goes on where it stopped.** `npm run v2:day0b` asks only what is missing or failed (ad v2-03 and the 12 matchings), keeps every saved answer, and keeps the failed record of a call it asks again under `local-data/v2-day0b/B/failed/`. A saved answer that worked is never asked again. The tokens of the saved answers count toward the 150,000.
2. **Pacing and waits (both live scripts, Day 0B and CV-2):** before each call, wait so that this model's tokens in the last 60 seconds plus this call's worst case stay under 90% of its per-minute limit (from Groq's headers; 6,000 until the first header is seen). After a 429 that names a wait: wait that time, up to 3 times for one call. A 429 that names a daily limit (or a wait over 5 minutes) stops the run cleanly, says which model and that tomorrow's allowance is needed, and writes no results.
3. **A fair run for qwen:** `npm run v2:day0b -- --model qwen/qwen3.8-27b`: the same B prompts, set, keys and bars; 150,000 tokens; its answers in `local-data/v2-day0b/A/`, its results in `docs/v2/DAY0B-QWEN-RESULTS.md`. Day 0 refused 13 of its 27 calls with 429; this run is paced so that it is not.
4. **The keys follow one rule** (docs/v2/KEYS-AMENDMENT.md): one key row changed. Day 0B is scored against the amended keys.
5. **One skill per item** is a separate check (docs/v2/CV-2-PLAN.md); Day 0B does not measure the CV prompt.

**The owner's commands, in this order, each with `--dry` first:**
- `npm run v2:day0b -- --dry`, then `V2_DAY0B_GO=yes EXPECT_INSTRUCTIONS_HASH=005a88c15d npm run v2:day0b` (finishes gpt-oss-120b);
- `npm run v2:day0b -- --dry --model qwen/qwen3.8-27b`, then `V2_DAY0B_GO=yes EXPECT_INSTRUCTIONS_HASH=005a88c15d npm run v2:day0b -- --model qwen/qwen3.8-27b`;
- `npm run v2:cv2 -- --dry`, then `V2_CV2_GO=yes EXPECT_INSTRUCTIONS_HASH=e514ead2ab npm run v2:cv2`.
Each needs its own day's allowance of its model; a daily stop is not a failure of the run, only a pause.

## Amendment 2026-12-06 (CR-46, before any new call): qwen's run failed on our pacing; the rules that replace the CR-45c pacing

The first Qwen run (CR-45c) was refused with 429 in 11 of 19 calls (type tokens, the output limit named in the message) and its results file scored pairs that never ran. Both were faults of our script, not a test of the model. Changed, before any new call:

1. **A run with a failed or never-asked call is not scored.** The results file starts with "Incomplete: {n} of {m} calls failed. Not scored.", lists the calls, and shows no bars, splits or verdicts. A pair whose CV reading, ad reading or matching did not answer is "not run", never a verdict. The Day 0B bars apply to a full run only.
2. **The pacer counts what the service counts.** Groq's pages do not say whether `max_completion_tokens` counts against the minute when a request is sent (docs/rounds/CR-46-report.md quotes what they say); Qwen's refusals named it. So each answered call stays in the window as its input tokens plus its `maxOutputTokens` (twice if repaired), from the moment it ended plus 2 s, and a call waits until the window plus its own worst case is at most 90% of the per-minute limit.
3. **A 429 that names the token limit but no wait:** wait until the window is empty (a whole minute if it already is), ask again; one of the 3 waits.
4. **A call whose worst case alone is over 90% of the limit** gets a lower `maxOutputTokens` for that model so that input estimate plus output fits; never below 150% of the most that model's answered calls of that kind wrote; with nothing answered yet it goes as configured; if it cannot fit, the run stops with a plain message. The cut is written in the run's output.
5. **The failed record keeps the 429's own words** (the organisation id removed, 400 characters at most; no CV or ad text), so the next failure shows what the service counted.

The prompts are not touched: the hash stays 005a88c15d. The same command asks only what failed or is missing and keeps every answered call.
