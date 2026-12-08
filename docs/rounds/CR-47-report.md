# CR-47 report: why matching fails

No AI call by Claude Code. Pins unchanged: Day 0B 005a88c15d, CV-2 e514ead2ab (both checked with `--dry`). Qwen's complete run was committed first, as asked.

## A. The error analysis (docs/v2/MATCH-ERRORS.md, saved answers only)
- **Qwen's 31.7% is mostly our reading of its answer, not its judgement.** For 139 of its 200 results the field `requirement` holds the whole line ("R3: [must, tool] ...") and not "R3". The check looks for "R3", finds nothing, fills in "can't tell". Of Qwen's 110 disagreements, **94** are that. The other 16: met against partly 3, "can't tell" for a non-quality 2, other 11, bad citation 0. gpt-oss never does it (148 of 148 bare).
- **gpt-oss-120b (Day 0), 69 disagreements:** "can't tell" for a non-quality 30 (43.5%), met against partly 7, citation refused 6, other 26 (partly to missing 15). Not lined up with the key (not in the bar): Qwen 16, gpt-oss 11.
- Per type: gpt-oss is good on tool (10 of 13), education (5 of 6); weak on experience (26 of 70) and logistics (1 of 6). Qwen's tables are in the file.
- **No quotes beside the 10 largest.** Your rule forbids copying ad, CV or key text into any file, so rows are named by pair and requirement id (words are in your local key files). Say if you want a terminal-only viewer.

## B. The rule, and one more step (post hoc, saved answers, no call)
- `lib/v2/cantTellRule.ts`: your rule as written, plus **reading the id** (the fix for the 94). Both sit after the model; the app has no matching step yet, so they are used by the scoring and `v2:match1`. "Not found on your CV." is DRAFT.
- Written after the results were seen; a fresh run is needed before any claim. Original tables untouched; each file has a new section with four columns.

| Rescored | Status agrees (bar 75%) | Same level (bar 80%) | Within one level |
|---|---|---|---|
| Qwen, as scored | 31.7% (51 of 161) | 3 of 12 | 9 of 12 |
| Qwen, id read (your rule changes nothing here) | **73.9%** (119 of 161) | 7 of 12 | 9 of 12 |
| gpt-oss, as scored | 48.9% (66 of 135) | 4 of 12 | 10 of 12 |
| gpt-oss, rule (22 results to "missing": 20 experience) | 57.0% (77 of 135) | 4 of 12 | 11 of 12 |

No bar is met in any column; Qwen still does not beat "always Long shot" (58.3% against 75.0%).

## C. The evidence step: built, tested, **bar failed**
- `lib/v2/candidates.ts` (at most 6 lines per requirement), new prompt `lib/v2/promptsD.ts` (DRAFT, hash **58a61287f4**; each line shown once, each requirement lists its line numbers, to stay under the cap), flag `V2_MATCH_STEP=candidates` (a test checks the app does not read it), `npm run v2:match1`.
- **Recall: 62.9%** (73 of 116 key evidence lines) against the bar of 90%; 65.4% and 68.2% with Qwen's and gpt-oss's own ad readings. Misses (docs/v2/CANDIDATES-RECALL.md): experience 27 of 58 found, quality 8 of 18; tool, education, language and logistics are 38 of 40. The missed lines share no word with the requirement. With a limit of 15 lines the non-quality share would be 89.8%, 20 lines 95.9% (information only; the round says 6). Tuned on the same 12 pairs, so it is the best case.
- **My advice: do not spend tokens on `v2:match1` as it is.** It would likely lose experience evidence. Better: rerun Qwen's matching with the id step in place, or let me try a limit of 15 to 20.

## D. Small fixes
- CV-2 results: a run with a failed or never-asked reading is now "Incomplete", not scored (2 tests; W5 changed to the new rule, W9 new).
- `--dry` of Day 0B and CV-2: old hashes.

## Checks
- 21 break checks, each red then restored; two turned nothing red at first (small-section bonus, held stems): I added tests (CS4, ST5) and they now do. One slip: I ran `sed -i` once on `scripts/v2/day0Main.ts` (one word, `export`); the diff shows only that. Never again.
- `npm run verify` green: 279 files, 3,649 passed, 2 skipped, lint 0 and 0, build OK. `npm run e2e` green: 264 passed, 2 skipped (and 12 on the demo build).

## Your commands, each with `--dry` first
1. `npm run v2:match1 -- --dry`, then `V2_MATCH_STEP=candidates V2_MATCH1_GO=yes EXPECT_INSTRUCTIONS_HASH=58a61287f4 npm run v2:match1 -- --model qwen/qwen3.8-27b` (about 33,000 input tokens by estimate; cap 60,000). gpt-oss is left out until its ad v2-03 reading exists.
2. Tomorrow, gpt-oss: `npm run v2:day0b -- --dry`, then `V2_DAY0B_GO=yes EXPECT_INSTRUCTIONS_HASH=005a88c15d npm run v2:day0b`. Then `npx tsx scripts/v2/rescoreCr47.ts local-data/v2-day0b B openai/gpt-oss-120b docs/v2/DAY0B-RESULTS.md`, then command 1 with `--model openai/gpt-oss-120b`.
3. CV-2: `npm run v2:cv2 -- --dry`, then `V2_CV2_GO=yes EXPECT_INSTRUCTIONS_HASH=e514ead2ab npm run v2:cv2`.
- `v2:match1` has no automatic retry (CLAUDE.md lists the scripts that may wait after a 429; it is not one). A failed call is saved and the same command asks it again.
