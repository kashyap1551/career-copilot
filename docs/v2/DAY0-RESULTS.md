# Day 0 results (CR-44)

Written by `scripts/v2/day0.ts`. The two models are shown only as A and B (docs/v2/DAY0-PLAN.md); the mapping is in a local file and is named below only after this file is committed.

## Model A

Tokens used: 18907. Failed calls: 13.

### The bars

| Bar | Result | Target | Met |
|---|---|---|---|
| Ad reading: key requirements found | 38.2% (68 of 178) | at least 90% | NO |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 76) | at most 2% | yes |
| Ad reading: must or nice right | 96.5% (55 of 57) | at least 90% | yes |
| Ad reading: tasks found | 16.7% (11 of 66) | at least 80% | NO |
| Matching: status agrees with the key | 22.9% (19 of 83) | at least 75% | NO |
| Matching: has evidence or none agrees | 45.8% (38 of 83) | at least 90% | NO |
| Matching: after the check every met or partly cites a valid line | 12 of 12 pairs | all pairs | yes |
| Verdict: same level as the key | 0.0% (0 of 12) | at least 80% | NO |
| Verdict: beats always answering the most common key level | 0.0% against 75.0% (always Long shot) | more than the always-answer | NO |
| Verdict: within one level in every pair | 9 of 12 pairs | all pairs | NO |
| Verdict: never one with fewer than 3 judged | 0 pairs | 0 pairs | yes |
| Budget: most tokens in a pair | 5748 | at most 15000 | yes |
| Budget: most seconds in a pair | 10 | at most 90 | yes |

Every bar met: **no**.

### Split: ad kind senior

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 0.0% (0 of 34) |
| Ad reading: invented (quote not in the ad) | n/a |
| Ad reading: must or nice right | n/a |
| Ad reading: tasks found | 0.0% (0 of 12) |
| Matching: status agrees with the key | n/a |
| Matching: has evidence or none agrees | n/a |
| Matching: after the check every met or partly cites a valid line | 2 of 2 pairs |
| Verdict: same level as the key | 0.0% (0 of 2) |
| Verdict: beats always answering the most common key level | 0.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 2 of 2 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: ad kind sales

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 0.0% (0 of 16) |
| Ad reading: invented (quote not in the ad) | n/a |
| Ad reading: must or nice right | n/a |
| Ad reading: tasks found | 0.0% (0 of 6) |
| Matching: status agrees with the key | n/a |
| Matching: has evidence or none agrees | n/a |
| Matching: after the check every met or partly cites a valid line | 0 of 0 pairs |
| Verdict: same level as the key | n/a |
| Verdict: beats always answering the most common key level | n/a |
| Verdict: within one level in every pair | 0 of 0 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: ad kind junior-product

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 57.7% (56 of 97) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 62) |
| Ad reading: must or nice right | 97.8% (44 of 45) |
| Ad reading: tasks found | 29.7% (11 of 37) |
| Matching: status agrees with the key | 22.5% (16 of 71) |
| Matching: has evidence or none agrees | 46.5% (33 of 71) |
| Matching: after the check every met or partly cites a valid line | 8 of 8 pairs |
| Verdict: same level as the key | 0.0% (0 of 8) |
| Verdict: beats always answering the most common key level | 0.0% against 62.5% (always Long shot) |
| Verdict: within one level in every pair | 5 of 8 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: ad kind analyst

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 0.0% (0 of 13) |
| Ad reading: invented (quote not in the ad) | n/a |
| Ad reading: must or nice right | n/a |
| Ad reading: tasks found | 0.0% (0 of 6) |
| Matching: status agrees with the key | n/a |
| Matching: has evidence or none agrees | n/a |
| Matching: after the check every met or partly cites a valid line | 1 of 1 pairs |
| Verdict: same level as the key | 0.0% (0 of 1) |
| Verdict: beats always answering the most common key level | 0.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 1 of 1 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: ad kind dev

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 66.7% (12 of 18) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 14) |
| Ad reading: must or nice right | 91.7% (11 of 12) |
| Ad reading: tasks found | 0.0% (0 of 5) |
| Matching: status agrees with the key | 25.0% (3 of 12) |
| Matching: has evidence or none agrees | 41.7% (5 of 12) |
| Matching: after the check every met or partly cites a valid line | 1 of 1 pairs |
| Verdict: same level as the key | 0.0% (0 of 1) |
| Verdict: beats always answering the most common key level | 0.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 1 of 1 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: English ads

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 24.3% (26 of 107) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 27) |
| Ad reading: must or nice right | 100.0% (20 of 20) |
| Ad reading: tasks found | 14.3% (6 of 42) |
| Matching: status agrees with the key | 22.0% (9 of 41) |
| Matching: has evidence or none agrees | 48.8% (20 of 41) |
| Matching: after the check every met or partly cites a valid line | 7 of 7 pairs |
| Verdict: same level as the key | 0.0% (0 of 7) |
| Verdict: beats always answering the most common key level | 0.0% against 57.1% (always Long shot) |
| Verdict: within one level in every pair | 4 of 7 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: German ads

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 59.2% (42 of 71) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 49) |
| Ad reading: must or nice right | 94.6% (35 of 37) |
| Ad reading: tasks found | 20.8% (5 of 24) |
| Matching: status agrees with the key | 23.8% (10 of 42) |
| Matching: has evidence or none agrees | 42.9% (18 of 42) |
| Matching: after the check every met or partly cites a valid line | 5 of 5 pairs |
| Verdict: same level as the key | 0.0% (0 of 5) |
| Verdict: beats always answering the most common key level | 0.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 5 of 5 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Verdicts, pair by pair

| Pair | Ad | Key | Model | Distance |
|---|---|---|---|---|
| P01 | ad-01 | Long shot | Not enough to judge | 1 |
| P02 | ad-05 | Long shot | Not enough to judge | 1 |
| P03 | v2-01 | Stretch | Not enough to judge | 2 |
| P04 | v2-02 | Long shot | Not enough to judge | 1 |
| P05 | v2-03 | Long shot | Not enough to judge | 1 |
| P06 | v2-04 | Long shot | Not enough to judge | 1 |
| P07 | v2-07 | Stretch | Not enough to judge | 2 |
| P08 | v2-09 | Long shot | Not enough to judge | 1 |
| P09 | v2-05 | Long shot | Not enough to judge | 1 |
| P10 | v2-01 | Long shot | Not enough to judge | 1 |
| P11 | v2-06 | Long shot | Not enough to judge | 1 |
| P12 | v2-08 | Strong | Not enough to judge | 4 |

### Key level against model level

| Key \ model | Not enough to judge | Long shot | Stretch | Good | Strong |
|---|---|---|---|---|---|
| Long shot | 9 | 0 | 0 | 0 | 0 |
| Stretch | 2 | 0 | 0 | 0 | 0 |
| Strong | 1 | 0 | 0 | 0 | 0 |

Always answering Long shot would be right in 9 of 12 pairs (75.0%).

### Tokens and seconds, call by call

| Call | Tokens | Seconds | Repaired | Failed |
|---|---|---|---|---|
| cv owner | 2560 | 2.4 |  |  |
| cv analyst | 842 | 0.6 |  |  |
| cv dev | 0 | 0 |  | yes |
| ad ad-01 | 0 | 0 |  | yes |
| ad ad-05 | 0 | 0 |  | yes |
| ad ad-08 | 0 | 0 |  | yes |
| ad v2-01 | 2759 | 4.4 |  |  |
| ad v2-02 | 1933 | 4 |  |  |
| ad v2-03 | 1916 | 1.7 |  |  |
| ad v2-04 | 0 | 0 |  | yes |
| ad v2-05 | 0 | 0 |  | yes |
| ad v2-06 | 2194 | 1.7 |  |  |
| ad v2-07 | 0 | 0 |  | yes |
| ad v2-08 | 2036 | 1.3 |  |  |
| ad v2-09 | 1678 | 4.1 |  |  |
| match P03 | 2989 | 5.6 |  |  |
| match P04 | 0 | 0 |  | yes |
| match P05 | 0 | 0 |  | yes |
| match P08 | 0 | 0 |  | yes |
| match P10 | 0 | 0 |  | yes |
| match P11 | 0 | 0 |  | yes |
| match P12 | 0 | 0 |  | yes |

### The three worst errors

None found.

## Model B

Tokens used: 62729. Failed calls: 3.

### The bars

| Bar | Result | Target | Met |
|---|---|---|---|
| Ad reading: key requirements found | 75.3% (134 of 178) | at least 90% | NO |
| Ad reading: invented (quote not in the ad) | 0.7% (1 of 149) | at most 2% | yes |
| Ad reading: must or nice right | 98.7% (78 of 79) | at least 90% | yes |
| Ad reading: tasks found | 83.3% (55 of 66) | at least 80% | yes |
| Matching: status agrees with the key | 48.9% (66 of 135) | at least 75% | NO |
| Matching: has evidence or none agrees | 68.1% (92 of 135) | at least 90% | NO |
| Matching: after the check every met or partly cites a valid line | 12 of 12 pairs | all pairs | yes |
| Verdict: same level as the key | 33.3% (4 of 12) | at least 80% | NO |
| Verdict: beats always answering the most common key level | 33.3% against 75.0% (always Long shot) | more than the always-answer | NO |
| Verdict: within one level in every pair | 10 of 12 pairs | all pairs | NO |
| Verdict: never one with fewer than 3 judged | 0 pairs | 0 pairs | yes |
| Budget: most tokens in a pair | 7803 | at most 15000 | yes |
| Budget: most seconds in a pair | 8.7 | at most 90 | yes |

Every bar met: **no**.

### Split: ad kind senior

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 85.3% (29 of 34) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 34) |
| Ad reading: must or nice right | 100.0% (17 of 17) |
| Ad reading: tasks found | 100.0% (12 of 12) |
| Matching: status agrees with the key | 27.6% (8 of 29) |
| Matching: has evidence or none agrees | 69.0% (20 of 29) |
| Matching: after the check every met or partly cites a valid line | 2 of 2 pairs |
| Verdict: same level as the key | 0.0% (0 of 2) |
| Verdict: beats always answering the most common key level | 0.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 1 of 2 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: ad kind sales

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 87.5% (14 of 16) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 15) |
| Ad reading: must or nice right | 100.0% (8 of 8) |
| Ad reading: tasks found | 100.0% (6 of 6) |
| Matching: status agrees with the key | n/a |
| Matching: has evidence or none agrees | n/a |
| Matching: after the check every met or partly cites a valid line | 0 of 0 pairs |
| Verdict: same level as the key | n/a |
| Verdict: beats always answering the most common key level | n/a |
| Verdict: within one level in every pair | 0 of 0 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: ad kind junior-product

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 81.4% (79 of 97) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 87) |
| Ad reading: must or nice right | 97.9% (47 of 48) |
| Ad reading: tasks found | 83.8% (31 of 37) |
| Matching: status agrees with the key | 57.4% (54 of 94) |
| Matching: has evidence or none agrees | 68.1% (64 of 94) |
| Matching: after the check every met or partly cites a valid line | 8 of 8 pairs |
| Verdict: same level as the key | 50.0% (4 of 8) |
| Verdict: beats always answering the most common key level | 50.0% against 62.5% (always Long shot) |
| Verdict: within one level in every pair | 8 of 8 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: ad kind analyst

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 92.3% (12 of 13) |
| Ad reading: invented (quote not in the ad) | 7.7% (1 of 13) |
| Ad reading: must or nice right | 100.0% (6 of 6) |
| Ad reading: tasks found | 100.0% (6 of 6) |
| Matching: status agrees with the key | 33.3% (4 of 12) |
| Matching: has evidence or none agrees | 66.7% (8 of 12) |
| Matching: after the check every met or partly cites a valid line | 1 of 1 pairs |
| Verdict: same level as the key | 0.0% (0 of 1) |
| Verdict: beats always answering the most common key level | 0.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 0 of 1 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: ad kind dev

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 0.0% (0 of 18) |
| Ad reading: invented (quote not in the ad) | n/a |
| Ad reading: must or nice right | n/a |
| Ad reading: tasks found | 0.0% (0 of 5) |
| Matching: status agrees with the key | n/a |
| Matching: has evidence or none agrees | n/a |
| Matching: after the check every met or partly cites a valid line | 1 of 1 pairs |
| Verdict: same level as the key | 0.0% (0 of 1) |
| Verdict: beats always answering the most common key level | 0.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 1 of 1 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: English ads

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 92.5% (99 of 107) |
| Ad reading: invented (quote not in the ad) | 0.9% (1 of 110) |
| Ad reading: must or nice right | 100.0% (57 of 57) |
| Ad reading: tasks found | 100.0% (42 of 42) |
| Matching: status agrees with the key | 52.0% (52 of 100) |
| Matching: has evidence or none agrees | 73.0% (73 of 100) |
| Matching: after the check every met or partly cites a valid line | 7 of 7 pairs |
| Verdict: same level as the key | 14.3% (1 of 7) |
| Verdict: beats always answering the most common key level | 14.3% against 57.1% (always Long shot) |
| Verdict: within one level in every pair | 5 of 7 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: German ads

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 49.3% (35 of 71) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 39) |
| Ad reading: must or nice right | 95.5% (21 of 22) |
| Ad reading: tasks found | 54.2% (13 of 24) |
| Matching: status agrees with the key | 40.0% (14 of 35) |
| Matching: has evidence or none agrees | 54.3% (19 of 35) |
| Matching: after the check every met or partly cites a valid line | 5 of 5 pairs |
| Verdict: same level as the key | 60.0% (3 of 5) |
| Verdict: beats always answering the most common key level | 60.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 5 of 5 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Verdicts, pair by pair

| Pair | Ad | Key | Model | Distance |
|---|---|---|---|---|
| P01 | ad-01 | Long shot | Not enough to judge | 1 |
| P02 | ad-05 | Long shot | Strong | 3 |
| P03 | v2-01 | Stretch | Long shot | 1 |
| P04 | v2-02 | Long shot | Long shot | 0 |
| P05 | v2-03 | Long shot | Long shot | 0 |
| P06 | v2-04 | Long shot | Long shot | 0 |
| P07 | v2-07 | Stretch | Long shot | 1 |
| P08 | v2-09 | Long shot | Not enough to judge | 1 |
| P09 | v2-05 | Long shot | Good | 2 |
| P10 | v2-01 | Long shot | Long shot | 0 |
| P11 | v2-06 | Long shot | Not enough to judge | 1 |
| P12 | v2-08 | Strong | Good | 1 |

### Key level against model level

| Key \ model | Not enough to judge | Long shot | Stretch | Good | Strong |
|---|---|---|---|---|---|
| Long shot | 3 | 4 | 0 | 1 | 1 |
| Stretch | 0 | 2 | 0 | 0 | 0 |
| Strong | 0 | 0 | 0 | 1 | 0 |

Always answering Long shot would be right in 9 of 12 pairs (75.0%).

### Tokens and seconds, call by call

| Call | Tokens | Seconds | Repaired | Failed |
|---|---|---|---|---|
| cv owner | 0 | 0 |  | yes |
| cv analyst | 1540 | 1.3 |  |  |
| cv dev | 2117 | 2.4 |  |  |
| ad ad-01 | 2652 | 2.2 |  |  |
| ad ad-05 | 3690 | 4 |  |  |
| ad ad-08 | 2792 | 2.6 |  |  |
| ad v2-01 | 3394 | 3.1 |  |  |
| ad v2-02 | 3133 | 4.4 |  |  |
| ad v2-03 | 2490 | 2.6 |  |  |
| ad v2-04 | 2786 | 2.8 |  |  |
| ad v2-05 | 2724 | 2.9 |  |  |
| ad v2-06 | 0 | 0 |  | yes |
| ad v2-07 | 2356 | 2.2 |  |  |
| ad v2-08 | 3071 | 3.2 |  |  |
| ad v2-09 | 0 | 0 |  | yes |
| match P01 | 2959 | 2.6 |  |  |
| match P02 | 4113 | 4.7 |  |  |
| match P03 | 3427 | 3.4 |  |  |
| match P04 | 3551 | 3.4 |  |  |
| match P05 | 3086 | 2.7 |  |  |
| match P06 | 2753 | 1.9 |  |  |
| match P07 | 2974 | 2.7 |  |  |
| match P09 | 2040 | 3.1 |  |  |
| match P10 | 2314 | 2.8 |  |  |
| match P12 | 2767 | 3.6 |  |  |

### The three worst errors

1. an invented requirement (its quote is not in the ad), pair v2-05: «experience with Tableau»
2. a citation the check refused (quote-not-in-line), pair P02: requirement «strong command over product analytics and experimentation frameworks»; the AI's quote «riskiest-assumption tests»; the line it cited: «Tested the riskiest assumption first in a Day 0 test on two markets, then compared two AI models blind 19 of 20 against 15 of 20 specific lessons) and kept th…»
3. a citation the check refused (quote-not-in-line), pair P04: requirement «Fließende Deutschkenntnisse (mind. C1) und sehr gute Englischkenntnisse in Wort und Schrift»; the AI's quote «English (fluent), German (learning, working towards B1)»; the line it cited: «Languages: English (fluent), Hindi, Kannada, Konkani; German (learning, working towards B1.»

---

## Notes written after the run (CR-45b, from the saved files; the table above is the script's, unchanged)

- **The run:** the owner typed it. Model A took about 4 minutes and 18,907 tokens, model B about 8 minutes and 62,729 tokens: 81,636 tokens in all, of the 320,000 allowed. Neither cap came near.
- **Model A was not given a fair run.** 13 of its 27 calls were refused by the service with status 429 (too many requests) and were saved as failed: 6 ad readings, 6 matchings and 1 CV reading. A failed call counts as "not found", so A's numbers (38% found, 0 of 12 verdicts right) measure the refusals, not the model. A is not judged by this run.
- **Model B had 3 failed calls, all status 400:** the readings of ads v2-06 and v2-09, and of the owner's CV. The service's own words are never saved (they could echo the ad), so the cause is not known. Because two ads were not read, pairs P08 and P11 could not be matched.
- **What B shows where it did answer.** Ad reading: of the 147 key requirements in the 10 ads it did read, it found 134 (91.2%); counted over all 178 as the bar says, 75.3%. It invented 1 of 149 (0.7%). Group right: 98.7%. Tasks found: 83.3% (bar met). The requirements it missed were mostly logistics (6 of 11: hours, start, duration) and 3 of 32 qualities.
- **Matching is B's real weakness:** the status agrees with the key in 66 of 135 cases (48.9%) and the verdict has the same level in 4 of 12 pairs. Where the key says "partly", B said "can't tell" 17 times and "missing" 14 times; where the key says "missing", B said "can't tell" 16 times. Every "met" or "partly" it gave cites a valid line (12 of 12 pairs); the check refused 6 citations.
- **Every bar met: no model.** B misses 5 bars (found, status, evidence, verdict level, verdict beats baseline) and "within one level"; A is not judged.

**Unblinded (CR-45b, after the commit above): model A was `qwen/qwen3.8-27b`; model B was `openai/gpt-oss-120b`.** So the model that was refused 13 times with 429 is qwen; gpt-oss-120b, the model v1 already uses, is the one that answered.

---

## Day 0B, stopped by the owner on 2026-12-06 (CR-45c): not scored

The owner stopped the Day 0B run (`npm run v2:day0b`, model `openai/gpt-oss-120b`) with Ctrl+C on 2026-12-06 at 13:35 Berlin time. The free daily token allowance of `openai/gpt-oss-120b` was used up, so the calls came 10 to 25 minutes apart (the saved files agree: the first six calls were answered between 12:12 and 12:15; the later ones at 12:20, 12:37, 12:46, 13:10, 13:21 and 13:35). **This partial run is not scored**: no results file was written and none is made from it. It is finished by the same command on a day with allowance (docs/v2/DAY0B-PLAN.md, CR-45c amendment).

What the saved files in `local-data/v2-day0b/B` hold (read by Claude Code, no call):

| What | State |
|---|---|
| The 3 CV readings | all 3 answered |
| Ad readings | 11 of 12 answered; `ad-v2-03` failed with status 400 (type `invalid_request_error`, code `json_validate_failed`, a rejected output of 2,910 characters; 0 tokens counted); see the note below on `ad-v2-09` |
| The 12 matchings | none was run |
| Tokens in the saved answers | 39,825 of the 150,000 allowed |

**A difference between the owner's note and the saved files, stated as found.** The owner's note says 10 ads were read and `ad-v2-09` never ran. The saved files hold an answered reading of `ad-v2-09`, saved at 13:35 (the minute of the stop; 1,520 tokens in, 908 out), so by the files 11 ads were read. The command keeps every saved answer, so it will not ask `ad-v2-09` again and asks only `ad-v2-03` and the 12 matchings; if the owner knows that file is not a finished reading, deleting that one file makes the command ask it too.

The failure of `ad-v2-03` (a 400 saying the model's JSON did not fit the schema) is the same kind as the two 400s of the first run (ads v2-06 and v2-09). It was asked again with the Day 0B prompts and the larger limit and failed again, so asking it a third time may fail the same way; the results will say.

## Rescored with the CR-47 rule (no new call)

Model B (openai/gpt-oss-120b). Scored again from the saved answers in this run's folder: **no new AI call**, the same keys, the same bars. **These steps were written after the results above were seen** (CR-47); the numbers are a measure on old answers, not a claim. A fresh run is still needed before any claim.

What the two steps are: **the can't-tell rule** (lib/v2/cantTellRule.ts): a "can't tell" for a tool, experience, education or language with no cited line becomes "missing" (reason: "Not found on your CV.", DRAFT); a "can't tell" that cites a line is kept and counted; qualities and logistics are untouched. **Id read** (the same file): the id is read from the start of the field `requirement`, because a model may answer with the whole line ("R3: [must, tool] ...") instead of "R3". The first step is the reviewer's; the second was found by the error analysis (docs/v2/MATCH-ERRORS.md).

The ad-reading bars do not change: only the matching is checked again.

| Bar | As scored (original) | Can't-tell rule only | Id read only | Both (the CR-47 steps) |
|---|---|---|---|---|
| Matching: status agrees with the key | 48.9% (66 of 135) (not met) | 57.0% (77 of 135) (not met) | 48.9% (66 of 135) (not met) | 57.0% (77 of 135) (not met) |
| Matching: has evidence or none agrees | 67.4% (91 of 135) (not met) | 67.4% (91 of 135) (not met) | 67.4% (91 of 135) (not met) | 67.4% (91 of 135) (not met) |
| Matching: after the check every met or partly cites a valid line | 12 of 12 pairs | 12 of 12 pairs | 12 of 12 pairs | 12 of 12 pairs |
| Verdict: same level as the key | 33.3% (4 of 12) (not met) | 33.3% (4 of 12) (not met) | 33.3% (4 of 12) (not met) | 33.3% (4 of 12) (not met) |
| Verdict: beats always answering the most common key level | 33.3% against 75.0% (always Long shot) (not met) | 33.3% against 75.0% (always Long shot) (not met) | 33.3% against 75.0% (always Long shot) (not met) | 33.3% against 75.0% (always Long shot) (not met) |
| Verdict: within one level in every pair | 10 of 12 pairs (not met) | 11 of 12 pairs (not met) | 10 of 12 pairs (not met) | 11 of 12 pairs (not met) |
| Verdict: never one with fewer than 3 judged | 0 pairs | 0 pairs | 0 pairs | 0 pairs |
| Every bar met | no | no | no | no |

| Pair | Key level | As scored (original) | Can't-tell rule only | Id read only | Both (the CR-47 steps) |
|---|---|---|---|---|---|
| P01 | Long shot | Not enough to judge | Stretch | Not enough to judge | Stretch |
| P02 | Long shot | Strong | Stretch | Strong | Stretch |
| P03 | Stretch | Long shot | Long shot | Long shot | Long shot |
| P04 | Long shot | Long shot | Long shot | Long shot | Long shot |
| P05 | Long shot | Long shot | Long shot | Long shot | Long shot |
| P06 | Long shot | Long shot | Long shot | Long shot | Long shot |
| P07 | Stretch | Long shot | Long shot | Long shot | Long shot |
| P08 | Long shot | Not enough to judge | Not enough to judge | Not enough to judge | Not enough to judge |
| P09 | Long shot | Good | Good | Good | Good |
| P10 | Long shot | Long shot | Long shot | Long shot | Long shot |
| P11 | Long shot | Not enough to judge | Not enough to judge | Not enough to judge | Not enough to judge |
| P12 | Strong | Good | Good | Good | Good |

What the steps did to the 12 pairs' answers: requirements with no result under their id: 0 before, 0 after the id is read. Changed to "missing" by the rule: 22 (tool 1, experience 20, education 1). A "can't tell" that cited a line, kept and counted for the reviewer: 0 (none).
