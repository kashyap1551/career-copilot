# Match 1: a fresh, fair matching run for Qwen (CR-48), written before any call

## Why this run
Qwen's Day 0B matching scored 31.7% status agreement, mostly because of a format fault on our side: for 139 of its 200 results it wrote the whole requirement line ("R3: [must, tool] ...") in the field `requirement`, our check looked for "R3", found nothing and filled in "can't tell" (94 of its 110 disagreements; docs/v2/MATCH-ERRORS.md). The reviewer's answers (CR-48):
- **Reading the id from such a line is a parser bug fix, not a tuning.** It applies from now on, in the scoring and in `v2:match1` (`lib/v2/cantTellRule.ts`).
- The rescored 73.9% (CR-47) stays labelled post hoc. **Only a fresh run counts.** This is that run.
- The can't-tell rule stays (it lifted gpt-oss-120b from 48.9% to 57.0% on saved answers).
- **The candidate (evidence) step is parked.** Its recall of 62.9% failed its 90% bar, and widening it to 15 to 20 lines would tune it on the same 12 pairs. The code and the flag `V2_MATCH_STEP=candidates` stay; nobody runs it.

## The question
With the id read fixed, does Qwen's (`qwen/qwen3.8-27b`) matching meet the Day 0B matching and verdict bars on a fresh run?

## The run
- **Qwen only**, tonight is fine (it uses only Qwen's allowance). 12 matchings, one for each pair. `npm run v2:match1 -- --model qwen/qwen3.8-27b`.
- **The prompt is Day 0B's, unchanged** (`lib/v2/promptsB.ts`, hash **005a88c15d**, the same hash the Day 0B command uses). Nothing the model reads is new.
- **The readings are not asked again.** The ad and CV readings are Qwen's saved ones of Day 0B (`local-data/v2-day0b/A/`, read only). No ad and no CV call is made.
- **After the model, plain code:** the id is read from the start of the field `requirement`, and the can't-tell rule applies (a "can't tell" with no cited line for a tool, experience, education or language becomes "missing", "Not found on your CV." DRAFT). The results file also shows, in one line, what the same answers score without the two steps.
- **Cap: 60,000 tokens** (Day 0B's twelve matchings used about 35,000). Each call is asked of the budget at its worst case first.
- **Pacing as Day 0B:** the last 60 seconds' tokens (input plus the requested output) stay under 90% of the model's per-minute limit; after a 429 that names a wait, it waits and asks again, up to 3 waits for one call; a 429 that names a daily limit stops it cleanly, with no results file. CLAUDE.md lists this script among those that may wait.
- **One run.** The same command asks again only what failed or is missing, and keeps every answered call and the record of every failed one. A new run is for a named fault in our code only.
- Answers: `local-data/v2-match1/qwen-qwen3.8-27b/` (not in git). Results: `docs/v2/MATCH-1-RESULTS.md`. A run with a failed or never-asked call is **Incomplete** and not scored (CR-46); the file lists the calls and shows no bars.

## The bars (the same as Day 0B; docs/v2/DAY0-PLAN.md with its CR-45 amendment)
| Bar | Target |
|---|---|
| Matching: status agrees with the key | at least 75% |
| Matching: has evidence or none agrees | at least 90% |
| Matching: after the check every met or partly cites a valid line | all 12 pairs |
| Verdict: same level as the key | at least 80% of pairs (10 of 12) |
| Verdict: beats always answering the most common key level | strictly more than that answer |
| Verdict: within one level in every pair | all 12 pairs |
| Verdict: never one with fewer than 3 judged requirements | 0 pairs |
| Budget | at most 15,000 tokens and 90 seconds a pair |

**"Beats always Long shot":** 9 of the 12 keys are Long shot (75.0%), so that bar needs strictly more than 9 right, at least **10 of 12** (83.3%). It is also what the 80% bar needs, so the two coincide.

The results file also shows the same bars split by ad kind and language (as before) and, new, **the matching split by the key's requirement type** (tool, experience, education, quality, language, logistics): counts only.
The ad-reading rows of the table come from Qwen's saved Day 0B readings. They are shown, but they are not what this run asks, and the decision below looks only at the matching, verdict and budget rows.

## The decision rule, written now
1. **Qwen meets every matching bar:** it is named for ad reading and matching in `lib/v2/models.ts` (and in DECISIONS), and the next round builds v2 matching into the app.
2. **It misses only the verdict bars:** the next round looks at the verdict thresholds, on saved answers first.
3. **It misses matching:** gpt-oss-120b's fresh Day 0B (tomorrow, with its rescore and its own Match 1) decides between the two models.

## What this run does not do
No new prompt text. No change to the keys, the set or the bars. No claim from the 73.9% rescore. The evidence step is not run. The app does not read the matching code of this script.
