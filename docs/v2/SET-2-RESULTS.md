# SET-2 results (CR-52)

Written by `scripts/v2/set2.ts` (CR-52, plan: docs/v2/SET-2-PLAN.md): the set and keys of docs/v2/SET-2-PLAN.md, written by the reviewer before any model answer was seen, Day 0C's bars unchanged, the prompts of hash 8e039e2f62, one model (shown as B). Each CV is read with two calls, "cv" and "cvfacts", merged by code (CR-59). After the model: the id read, the can't-tell rule, the language rule and the logistics rule (lib/v2/logisticsRule.ts, from the facts of the model's own readings). Money spent: $0.96 of the $3 cap. A run with a failed or never-asked call is Incomplete and is not scored. Rows are named by pair and requirement id; no word of an ad or a CV is copied here.

## Model B

Tokens used: 217072. Failed calls: 0.

### The bars

| Bar | Result | Target | Met |
|---|---|---|---|
| Ad reading: key requirements found | 98.8% (160 of 162) | at least 90% | yes |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 215) | at most 2% | yes |
| Ad reading: must or nice right | 100.0% (94 of 94) | at least 90% | yes |
| Ad reading: tasks found | 100.0% (66 of 66) | at least 80% | yes |
| Matching: status agrees with the key | 84.4% (270 of 320) | at least 75% | yes |
| Matching: has evidence or none agrees | 92.5% (296 of 320) | at least 90% | yes |
| Matching: after the check every met or partly cites a valid line | 24 of 24 pairs | all pairs | yes |
| Verdict: same level as the key | 91.7% (22 of 24) | at least 80% | yes |
| Verdict: beats always answering the most common key level | 91.7% against 83.3% (always Long shot) | more than the always-answer | yes |
| Verdict: within one level in every pair | 24 of 24 pairs | all pairs | yes |
| Verdict: never one with fewer than 3 judged | 0 pairs | 0 pairs | yes |
| Budget: most tokens in a pair | 21750 | at most 15000 | NO |
| Budget: most seconds in a pair | 51.800000000000004 | at most 90 | yes |

Every bar met: **no**.

### Split: ad kind junior-product

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 92.9% (26 of 28) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 36) |
| Ad reading: must or nice right | 100.0% (15 of 15) |
| Ad reading: tasks found | 100.0% (11 of 11) |
| Matching: status agrees with the key | 73.1% (38 of 52) |
| Matching: has evidence or none agrees | 86.5% (45 of 52) |
| Matching: after the check every met or partly cites a valid line | 6 of 6 pairs |
| Verdict: same level as the key | 83.3% (5 of 6) |
| Verdict: beats always answering the most common key level | 83.3% against 83.3% (always Long shot) |
| Verdict: within one level in every pair | 6 of 6 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: ad kind mid-product

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 100.0% (13 of 13) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 26) |
| Ad reading: must or nice right | 100.0% (6 of 6) |
| Ad reading: tasks found | 100.0% (7 of 7) |
| Matching: status agrees with the key | 84.6% (22 of 26) |
| Matching: has evidence or none agrees | 92.3% (24 of 26) |
| Matching: after the check every met or partly cites a valid line | 2 of 2 pairs |
| Verdict: same level as the key | 50.0% (1 of 2) |
| Verdict: beats always answering the most common key level | 50.0% against 50.0% (always Long shot) |
| Verdict: within one level in every pair | 2 of 2 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: ad kind senior-product

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 100.0% (29 of 29) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 32) |
| Ad reading: must or nice right | 100.0% (15 of 15) |
| Ad reading: tasks found | 100.0% (14 of 14) |
| Matching: status agrees with the key | 81.0% (47 of 58) |
| Matching: has evidence or none agrees | 91.4% (53 of 58) |
| Matching: after the check every met or partly cites a valid line | 4 of 4 pairs |
| Verdict: same level as the key | 100.0% (4 of 4) |
| Verdict: beats always answering the most common key level | 100.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 4 of 4 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: ad kind analytics

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 100.0% (10 of 10) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 18) |
| Ad reading: must or nice right | 100.0% (5 of 5) |
| Ad reading: tasks found | 100.0% (5 of 5) |
| Matching: status agrees with the key | 65.0% (13 of 20) |
| Matching: has evidence or none agrees | 90.0% (18 of 20) |
| Matching: after the check every met or partly cites a valid line | 2 of 2 pairs |
| Verdict: same level as the key | 100.0% (2 of 2) |
| Verdict: beats always answering the most common key level | 100.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 2 of 2 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: ad kind working-student

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 100.0% (19 of 19) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 21) |
| Ad reading: must or nice right | 100.0% (10 of 10) |
| Ad reading: tasks found | 100.0% (9 of 9) |
| Matching: status agrees with the key | 94.7% (36 of 38) |
| Matching: has evidence or none agrees | 94.7% (36 of 38) |
| Matching: after the check every met or partly cites a valid line | 2 of 2 pairs |
| Verdict: same level as the key | 100.0% (2 of 2) |
| Verdict: beats always answering the most common key level | 100.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 2 of 2 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: ad kind senior-systems

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 100.0% (24 of 24) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 39) |
| Ad reading: must or nice right | 100.0% (19 of 19) |
| Ad reading: tasks found | 100.0% (5 of 5) |
| Matching: status agrees with the key | 89.6% (43 of 48) |
| Matching: has evidence or none agrees | 93.8% (45 of 48) |
| Matching: after the check every met or partly cites a valid line | 2 of 2 pairs |
| Verdict: same level as the key | 100.0% (2 of 2) |
| Verdict: beats always answering the most common key level | 100.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 2 of 2 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: ad kind engineering

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 100.0% (16 of 16) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 16) |
| Ad reading: must or nice right | 100.0% (10 of 10) |
| Ad reading: tasks found | 100.0% (6 of 6) |
| Matching: status agrees with the key | 78.1% (25 of 32) |
| Matching: has evidence or none agrees | 90.6% (29 of 32) |
| Matching: after the check every met or partly cites a valid line | 2 of 2 pairs |
| Verdict: same level as the key | 100.0% (2 of 2) |
| Verdict: beats always answering the most common key level | 100.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 2 of 2 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: ad kind sales

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 100.0% (23 of 23) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 27) |
| Ad reading: must or nice right | 100.0% (14 of 14) |
| Ad reading: tasks found | 100.0% (9 of 9) |
| Matching: status agrees with the key | 100.0% (46 of 46) |
| Matching: has evidence or none agrees | 100.0% (46 of 46) |
| Matching: after the check every met or partly cites a valid line | 4 of 4 pairs |
| Verdict: same level as the key | 100.0% (4 of 4) |
| Verdict: beats always answering the most common key level | 100.0% against 50.0% (always Long shot) |
| Verdict: within one level in every pair | 4 of 4 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: English ads

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 98.8% (160 of 162) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 215) |
| Ad reading: must or nice right | 100.0% (94 of 94) |
| Ad reading: tasks found | 100.0% (66 of 66) |
| Matching: status agrees with the key | 84.4% (270 of 320) |
| Matching: has evidence or none agrees | 92.5% (296 of 320) |
| Matching: after the check every met or partly cites a valid line | 24 of 24 pairs |
| Verdict: same level as the key | 91.7% (22 of 24) |
| Verdict: beats always answering the most common key level | 91.7% against 83.3% (always Long shot) |
| Verdict: within one level in every pair | 24 of 24 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: German ads

| Bar | Result |
|---|---|
| Ad reading: key requirements found | n/a |
| Ad reading: invented (quote not in the ad) | n/a |
| Ad reading: must or nice right | n/a |
| Ad reading: tasks found | n/a |
| Matching: status agrees with the key | n/a |
| Matching: has evidence or none agrees | n/a |
| Matching: after the check every met or partly cites a valid line | 0 of 0 pairs |
| Verdict: same level as the key | n/a |
| Verdict: beats always answering the most common key level | n/a |
| Verdict: within one level in every pair | 0 of 0 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Verdicts, pair by pair

| Pair | Ad | Key | Model | Distance |
|---|---|---|---|---|
| S01 | s2-01 | Long shot | Long shot | 0 |
| S02 | s2-01 | Long shot | Long shot | 0 |
| S03 | s2-02 | Long shot | Long shot | 0 |
| S04 | s2-02 | Long shot | Long shot | 0 |
| S05 | s2-03 | Stretch | Long shot | 1 |
| S06 | s2-03 | Long shot | Long shot | 0 |
| S07 | s2-04 | Long shot | Long shot | 0 |
| S08 | s2-04 | Stretch | Long shot | 1 |
| S11 | s2-06 | Long shot | Long shot | 0 |
| S12 | s2-06 | Long shot | Long shot | 0 |
| S13 | s2-07 | Long shot | Long shot | 0 |
| S14 | s2-07 | Long shot | Long shot | 0 |
| S15 | s2-08 | Long shot | Long shot | 0 |
| S16 | s2-08 | Long shot | Long shot | 0 |
| S17 | s2-09 | Long shot | Long shot | 0 |
| S18 | s2-09 | Long shot | Long shot | 0 |
| S19 | s2-10 | Long shot | Long shot | 0 |
| S20 | s2-10 | Long shot | Long shot | 0 |
| S21 | s2-11 | Long shot | Long shot | 0 |
| S22 | s2-11 | Stretch | Stretch | 0 |
| S23 | s2-12 | Long shot | Long shot | 0 |
| S24 | s2-12 | Strong | Strong | 0 |
| S25 | s2-13 | Long shot | Long shot | 0 |
| S26 | s2-13 | Long shot | Long shot | 0 |

### Key level against model level

| Key \ model | Not enough to judge | Long shot | Stretch | Good | Strong |
|---|---|---|---|---|---|
| Long shot | 0 | 20 | 0 | 0 | 0 |
| Stretch | 0 | 2 | 1 | 0 | 0 |
| Strong | 0 | 0 | 0 | 0 | 1 |

Always answering Long shot would be right in 20 of 24 pairs (83.3%).

### Tokens and seconds, call by call

| Call | Tokens | Seconds | Repaired | Failed |
|---|---|---|---|---|
| cv owner | 5980 | 13.4 |  |  |
| cvfacts owner | 3717 | 2.4 |  |  |
| cv cv-x | 3680 | 6.7 |  |  |
| cvfacts cv-x | 2829 | 2.7 |  |  |
| cv cv-y | 3765 | 6.8 |  |  |
| cvfacts cv-y | 2617 | 2.1 |  |  |
| ad s2-01 | 6532 | 10.8 |  |  |
| ad s2-02 | 5957 | 11.4 |  |  |
| ad s2-03 | 5221 | 7 |  |  |
| ad s2-04 | 6452 | 13.1 |  |  |
| ad s2-06 | 6387 | 6.2 |  |  |
| ad s2-07 | 5914 | 12.6 |  |  |
| ad s2-08 | 5952 | 8 |  |  |
| ad s2-09 | 9339 | 20.5 |  |  |
| ad s2-10 | 6265 | 7.8 |  |  |
| ad s2-11 | 6756 | 11.5 |  |  |
| ad s2-12 | 5273 | 6.2 |  |  |
| ad s2-13 | 6372 | 8.2 |  |  |
| match S01 | 4374 | 6 |  |  |
| match S02 | 3167 | 4.5 |  |  |
| match S03 | 5791 | 16.4 |  |  |
| match S04 | 3362 | 6.3 |  |  |
| match S05 | 4223 | 5.3 |  |  |
| match S06 | 3155 | 5.4 |  |  |
| match S07 | 15298 | 38.7 | yes |  |
| match S08 | 4626 | 12 |  |  |
| match S11 | 4646 | 6.5 |  |  |
| match S12 | 3274 | 4.7 |  |  |
| match S13 | 5172 | 10.4 |  |  |
| match S14 | 3771 | 7 |  |  |
| match S15 | 6288 | 16.8 |  |  |
| match S16 | 4640 | 13.8 |  |  |
| match S17 | 7151 | 17 |  |  |
| match S18 | 5723 | 12.8 |  |  |
| match S19 | 4386 | 4.9 |  |  |
| match S20 | 3191 | 4.4 |  |  |
| match S21 | 5012 | 10.2 |  |  |
| match S22 | 3504 | 6 |  |  |
| match S23 | 4372 | 6.1 |  |  |
| match S24 | 3080 | 5.1 |  |  |
| match S25 | 5772 | 13.6 |  |  |
| match S26 | 4086 | 7.7 |  |  |

### The three worst errors

1. a citation the check refused (quote-not-in-line), pair S01: (not copied here: the text is in the local answers)
