# Day 0B results (CR-45b)

Written by `scripts/v2/day0b.ts --model qwen/qwen3.8-27b` (docs/v2/DAY0B-PLAN.md, CR-45c amendment): the same set, keys, prompts and bars as Day 0B for gpt-oss-120b, one model: Model A of Day 0, which was `qwen/qwen3.8-27b`.

## Model A (qwen/qwen3.8-27b)

Tokens used: 67733. Failed calls: 0.

### The bars

| Bar | Result | Target | Met |
|---|---|---|---|
| Ad reading: key requirements found | 91.0% (162 of 178) | at least 90% | yes |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 202) | at most 2% | yes |
| Ad reading: must or nice right | 99.1% (106 of 107) | at least 90% | yes |
| Ad reading: tasks found | 75.8% (50 of 66) | at least 80% | NO |
| Matching: status agrees with the key | 31.7% (51 of 161) | at least 75% | NO |
| Matching: has evidence or none agrees | 57.1% (92 of 161) | at least 90% | NO |
| Matching: after the check every met or partly cites a valid line | 12 of 12 pairs | all pairs | yes |
| Verdict: same level as the key | 25.0% (3 of 12) | at least 80% | NO |
| Verdict: beats always answering the most common key level | 25.0% against 75.0% (always Long shot) | more than the always-answer | NO |
| Verdict: within one level in every pair | 9 of 12 pairs | all pairs | NO |
| Verdict: never one with fewer than 3 judged | 0 pairs | 0 pairs | yes |
| Budget: most tokens in a pair | 6593 | at most 15000 | yes |
| Budget: most seconds in a pair | 15.6 | at most 90 | yes |

Every bar met: **no**.

### Split: ad kind senior

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 76.5% (26 of 34) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 36) |
| Ad reading: must or nice right | 100.0% (20 of 20) |
| Ad reading: tasks found | 50.0% (6 of 12) |
| Matching: status agrees with the key | 15.4% (4 of 26) |
| Matching: has evidence or none agrees | 53.8% (14 of 26) |
| Matching: after the check every met or partly cites a valid line | 2 of 2 pairs |
| Verdict: same level as the key | 0.0% (0 of 2) |
| Verdict: beats always answering the most common key level | 0.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 2 of 2 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: ad kind sales

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 100.0% (16 of 16) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 17) |
| Ad reading: must or nice right | 100.0% (10 of 10) |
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
| Ad reading: key requirements found | 92.8% (90 of 97) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 114) |
| Ad reading: must or nice right | 100.0% (58 of 58) |
| Ad reading: tasks found | 73.0% (27 of 37) |
| Matching: status agrees with the key | 40.0% (42 of 105) |
| Matching: has evidence or none agrees | 60.0% (63 of 105) |
| Matching: after the check every met or partly cites a valid line | 8 of 8 pairs |
| Verdict: same level as the key | 37.5% (3 of 8) |
| Verdict: beats always answering the most common key level | 37.5% against 62.5% (always Long shot) |
| Verdict: within one level in every pair | 5 of 8 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: ad kind analyst

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 100.0% (13 of 13) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 13) |
| Ad reading: must or nice right | 100.0% (7 of 7) |
| Ad reading: tasks found | 100.0% (6 of 6) |
| Matching: status agrees with the key | 15.4% (2 of 13) |
| Matching: has evidence or none agrees | 61.5% (8 of 13) |
| Matching: after the check every met or partly cites a valid line | 1 of 1 pairs |
| Verdict: same level as the key | 0.0% (0 of 1) |
| Verdict: beats always answering the most common key level | 0.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 1 of 1 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: ad kind dev

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 94.4% (17 of 18) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 22) |
| Ad reading: must or nice right | 91.7% (11 of 12) |
| Ad reading: tasks found | 100.0% (5 of 5) |
| Matching: status agrees with the key | 17.6% (3 of 17) |
| Matching: has evidence or none agrees | 41.2% (7 of 17) |
| Matching: after the check every met or partly cites a valid line | 1 of 1 pairs |
| Verdict: same level as the key | 0.0% (0 of 1) |
| Verdict: beats always answering the most common key level | 0.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 1 of 1 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: English ads

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 89.7% (96 of 107) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 112) |
| Ad reading: must or nice right | 100.0% (63 of 63) |
| Ad reading: tasks found | 78.6% (33 of 42) |
| Matching: status agrees with the key | 27.4% (26 of 95) |
| Matching: has evidence or none agrees | 58.9% (56 of 95) |
| Matching: after the check every met or partly cites a valid line | 7 of 7 pairs |
| Verdict: same level as the key | 14.3% (1 of 7) |
| Verdict: beats always answering the most common key level | 14.3% against 57.1% (always Long shot) |
| Verdict: within one level in every pair | 4 of 7 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: German ads

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 93.0% (66 of 71) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 90) |
| Ad reading: must or nice right | 97.7% (43 of 44) |
| Ad reading: tasks found | 70.8% (17 of 24) |
| Matching: status agrees with the key | 37.9% (25 of 66) |
| Matching: has evidence or none agrees | 54.5% (36 of 66) |
| Matching: after the check every met or partly cites a valid line | 5 of 5 pairs |
| Verdict: same level as the key | 40.0% (2 of 5) |
| Verdict: beats always answering the most common key level | 40.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 5 of 5 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Verdicts, pair by pair

| Pair | Ad | Key | Model | Distance |
|---|---|---|---|---|
| P01 | ad-01 | Long shot | Not enough to judge | 1 |
| P02 | ad-05 | Long shot | Not enough to judge | 1 |
| P03 | v2-01 | Stretch | Not enough to judge | 2 |
| P04 | v2-02 | Long shot | Long shot | 0 |
| P05 | v2-03 | Long shot | Long shot | 0 |
| P06 | v2-04 | Long shot | Not enough to judge | 1 |
| P07 | v2-07 | Stretch | Not enough to judge | 2 |
| P08 | v2-09 | Long shot | Not enough to judge | 1 |
| P09 | v2-05 | Long shot | Not enough to judge | 1 |
| P10 | v2-01 | Long shot | Long shot | 0 |
| P11 | v2-06 | Long shot | Not enough to judge | 1 |
| P12 | v2-08 | Strong | Not enough to judge | 4 |

### Key level against model level

| Key \ model | Not enough to judge | Long shot | Stretch | Good | Strong |
|---|---|---|---|---|---|
| Long shot | 6 | 3 | 0 | 0 | 0 |
| Stretch | 2 | 0 | 0 | 0 | 0 |
| Strong | 1 | 0 | 0 | 0 | 0 |

Always answering Long shot would be right in 9 of 12 pairs (75.0%).

### Tokens and seconds, call by call

| Call | Tokens | Seconds | Repaired | Failed |
|---|---|---|---|---|
| cv owner | 2560 | 2.6 |  |  |
| cv analyst | 842 | 1.8 |  |  |
| cv dev | 1237 | 1.1 |  |  |
| ad ad-01 | 2500 | 1.9 |  |  |
| ad ad-05 | 2737 | 6.6 |  |  |
| ad ad-08 | 2255 | 1.6 |  |  |
| ad v2-01 | 2843 | 3.1 |  |  |
| ad v2-02 | 2729 | 3 |  |  |
| ad v2-03 | 2063 | 7.5 |  |  |
| ad v2-04 | 2000 | 3.5 |  |  |
| ad v2-05 | 2199 | 1.4 |  |  |
| ad v2-06 | 2628 | 2.4 |  |  |
| ad v2-07 | 1725 | 1 |  |  |
| ad v2-08 | 2483 | 2.1 |  |  |
| ad v2-09 | 2018 | 1.8 |  |  |
| match P01 | 3593 | 3.4 |  |  |
| match P02 | 3679 | 9 |  |  |
| match P03 | 3170 | 2.9 |  |  |
| match P04 | 3864 | 3.7 |  |  |
| match P05 | 3072 | 2.5 |  |  |
| match P06 | 2824 | 2.2 |  |  |
| match P07 | 2282 | 2.9 |  |  |
| match P08 | 3036 | 5.4 |  |  |
| match P09 | 1858 | 2 |  |  |
| match P10 | 1855 | 1.8 |  |  |
| match P11 | 3012 | 3.7 |  |  |
| match P12 | 2669 | 3.3 |  |  |

### The three worst errors

None found.

## Rescored with the CR-47 rule (no new call)

Model A (qwen/qwen3.8-27b). Scored again from the saved answers in this run's folder: **no new AI call**, the same keys, the same bars. **These steps were written after the results above were seen** (CR-47); the numbers are a measure on old answers, not a claim. A fresh run is still needed before any claim.

What the two steps are: **the can't-tell rule** (lib/v2/cantTellRule.ts): a "can't tell" for a tool, experience, education or language with no cited line becomes "missing" (reason: "Not found on your CV.", DRAFT); a "can't tell" that cites a line is kept and counted; qualities and logistics are untouched. **Id read** (the same file): the id is read from the start of the field `requirement`, because a model may answer with the whole line ("R3: [must, tool] ...") instead of "R3". The first step is the reviewer's; the second was found by the error analysis (docs/v2/MATCH-ERRORS.md).

The ad-reading bars do not change: only the matching is checked again.

| Bar | As scored (original) | Can't-tell rule only | Id read only | Both (the CR-47 steps) |
|---|---|---|---|---|
| Matching: status agrees with the key | 31.7% (51 of 161) (not met) | 31.7% (51 of 161) (not met) | 73.9% (119 of 161) (not met) | 73.9% (119 of 161) (not met) |
| Matching: has evidence or none agrees | 57.1% (92 of 161) (not met) | 57.1% (92 of 161) (not met) | 77.6% (125 of 161) (not met) | 77.6% (125 of 161) (not met) |
| Matching: after the check every met or partly cites a valid line | 12 of 12 pairs | 12 of 12 pairs | 12 of 12 pairs | 12 of 12 pairs |
| Verdict: same level as the key | 25.0% (3 of 12) (not met) | 25.0% (3 of 12) (not met) | 58.3% (7 of 12) (not met) | 58.3% (7 of 12) (not met) |
| Verdict: beats always answering the most common key level | 25.0% against 75.0% (always Long shot) (not met) | 25.0% against 75.0% (always Long shot) (not met) | 58.3% against 75.0% (always Long shot) (not met) | 58.3% against 75.0% (always Long shot) (not met) |
| Verdict: within one level in every pair | 9 of 12 pairs (not met) | 9 of 12 pairs (not met) | 9 of 12 pairs (not met) | 9 of 12 pairs (not met) |
| Verdict: never one with fewer than 3 judged | 0 pairs | 0 pairs | 0 pairs | 0 pairs |
| Every bar met | no | no | no | no |

| Pair | Key level | As scored (original) | Can't-tell rule only | Id read only | Both (the CR-47 steps) |
|---|---|---|---|---|---|
| P01 | Long shot | Not enough to judge | Not enough to judge | Long shot | Long shot |
| P02 | Long shot | Not enough to judge | Not enough to judge | Long shot | Long shot |
| P03 | Stretch | Not enough to judge | Not enough to judge | Stretch | Stretch |
| P04 | Long shot | Long shot | Long shot | Long shot | Long shot |
| P05 | Long shot | Long shot | Long shot | Long shot | Long shot |
| P06 | Long shot | Not enough to judge | Not enough to judge | Stretch | Stretch |
| P07 | Stretch | Not enough to judge | Not enough to judge | Good | Good |
| P08 | Long shot | Not enough to judge | Not enough to judge | Good | Good |
| P09 | Long shot | Not enough to judge | Not enough to judge | Good | Good |
| P10 | Long shot | Long shot | Long shot | Long shot | Long shot |
| P11 | Long shot | Not enough to judge | Not enough to judge | Good | Good |
| P12 | Strong | Not enough to judge | Not enough to judge | Strong | Strong |

What the steps did to the 12 pairs' answers: requirements with no result under their id: 139 before, 0 after the id is read. Changed to "missing" by the rule: 0 (none). A "can't tell" that cited a line, kept and counted for the reviewer: 1 (quality 1).
