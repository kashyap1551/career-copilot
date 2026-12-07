# Day 0C results (CR-50)

Written by `scripts/v2/day0c.ts` (CR-50, plan: docs/v2/DAY0C-PLAN.md): the same set, keys (as amended in CR-50) and bars as Day 0B, Day 0B's prompts unchanged (hash 005a88c15d), four models shown only as A to D, and after the model the id read, the can't-tell rule and the language rule (lib/v2/cantTellRule.ts, lib/v2/languageRule.ts). The mapping is in a local file and is named in docs/v2/DAY0C-DECISION.md only after this file is committed. Money spent in all: $0.71 of the $3 cap. A run with a failed or never-asked call is Incomplete and is not scored.

## Model A

Tokens used: 60828. Failed calls: 2.

**Incomplete: 2 of 26 calls failed. Not scored.**

1 more calls were never asked (a matching is asked only when its ad was read).

No bars, no verdicts and no splits are shown: a run with calls missing says nothing about the model. The same command asks only what failed or is missing and keeps every answer.

### Calls that failed

| Call | What the service answered |
|---|---|
| ad v2-03 | status 400, type invalid_request_error, code json_validate_failed |
| match P06 | status 429, type tokens, code rate_limit_exceeded |

### Pairs

| Pair | Ran |
|---|---|
| P01 | yes |
| P02 | yes |
| P03 | yes |
| P04 | yes |
| P05 | not run (the ad reading v2-03 did not answer) |
| P06 | not run (the matching P06 did not answer) |
| P07 | yes |
| P08 | yes |
| P09 | yes |
| P10 | yes |
| P11 | yes |
| P12 | yes |

### Tokens and seconds, call by call

| Call | Tokens | Seconds | Repaired | Failed |
|---|---|---|---|---|
| cv owner | 2560 | 7.2 |  |  |
| cv analyst | 842 | 0.7 |  |  |
| cv dev | 1237 | 2 |  |  |
| ad ad-01 | 2500 | 2 |  |  |
| ad ad-05 | 3202 | 5 |  |  |
| ad ad-08 | 2255 | 1.6 |  |  |
| ad v2-01 | 2843 | 1.9 |  |  |
| ad v2-02 | 2729 | 3 |  |  |
| ad v2-03 | 0 | 0 |  | status 400, type invalid_request_error, code json_validate_failed |
| ad v2-04 | 1967 | 1.2 |  |  |
| ad v2-05 | 2199 | 1.5 |  |  |
| ad v2-06 | 2628 | 2.7 |  |  |
| ad v2-07 | 1727 | 1.5 |  |  |
| ad v2-08 | 2483 | 2 |  |  |
| ad v2-09 | 2018 | 1.7 |  |  |
| match P01 | 3593 | 3.6 |  |  |
| match P02 | 4250 | 4.4 |  |  |
| match P03 | 3170 | 2.7 |  |  |
| match P04 | 3863 | 7.6 |  |  |
| match P06 | 0 | 0 |  | status 429, type tokens, code rate_limit_exceeded |
| match P07 | 2282 | 1.4 |  |  |
| match P08 | 3048 | 2.5 |  |  |
| match P09 | 1858 | 1.9 |  |  |
| match P10 | 1855 | 1.7 |  |  |
| match P11 | 3050 | 6.1 |  |  |
| match P12 | 2669 | 3 |  |  |

## Model B

Tokens used: 124466. Failed calls: 0.

### The bars

| Bar | Result | Target | Met |
|---|---|---|---|
| Ad reading: key requirements found | 100.0% (178 of 178) | at least 90% | yes |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 249) | at most 2% | yes |
| Ad reading: must or nice right | 99.1% (111 of 112) | at least 90% | yes |
| Ad reading: tasks found | 100.0% (66 of 66) | at least 80% | yes |
| Matching: status agrees with the key | 76.8% (136 of 177) | at least 75% | yes |
| Matching: has evidence or none agrees | 83.6% (148 of 177) | at least 90% | NO |
| Matching: after the check every met or partly cites a valid line | 12 of 12 pairs | all pairs | yes |
| Verdict: same level as the key | 66.7% (8 of 12) | at least 80% | NO |
| Verdict: beats always answering the most common key level | 66.7% against 75.0% (always Long shot) | more than the always-answer | NO |
| Verdict: within one level in every pair | 10 of 12 pairs | all pairs | NO |
| Verdict: never one with fewer than 3 judged | 0 pairs | 0 pairs | yes |
| Budget: most tokens in a pair | 12552 | at most 15000 | yes |
| Budget: most seconds in a pair | 32.1 | at most 90 | yes |

Every bar met: **no**.

### Split: ad kind senior

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 100.0% (34 of 34) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 47) |
| Ad reading: must or nice right | 100.0% (22 of 22) |
| Ad reading: tasks found | 100.0% (12 of 12) |
| Matching: status agrees with the key | 76.5% (26 of 34) |
| Matching: has evidence or none agrees | 82.4% (28 of 34) |
| Matching: after the check every met or partly cites a valid line | 2 of 2 pairs |
| Verdict: same level as the key | 50.0% (1 of 2) |
| Verdict: beats always answering the most common key level | 50.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 2 of 2 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: ad kind sales

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 100.0% (16 of 16) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 18) |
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
| Ad reading: key requirements found | 100.0% (97 of 97) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 138) |
| Ad reading: must or nice right | 100.0% (60 of 60) |
| Ad reading: tasks found | 100.0% (37 of 37) |
| Matching: status agrees with the key | 72.3% (81 of 112) |
| Matching: has evidence or none agrees | 79.5% (89 of 112) |
| Matching: after the check every met or partly cites a valid line | 8 of 8 pairs |
| Verdict: same level as the key | 75.0% (6 of 8) |
| Verdict: beats always answering the most common key level | 75.0% against 62.5% (always Long shot) |
| Verdict: within one level in every pair | 7 of 8 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: ad kind analyst

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 100.0% (13 of 13) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 14) |
| Ad reading: must or nice right | 100.0% (7 of 7) |
| Ad reading: tasks found | 100.0% (6 of 6) |
| Matching: status agrees with the key | 92.3% (12 of 13) |
| Matching: has evidence or none agrees | 100.0% (13 of 13) |
| Matching: after the check every met or partly cites a valid line | 1 of 1 pairs |
| Verdict: same level as the key | 100.0% (1 of 1) |
| Verdict: beats always answering the most common key level | 100.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 1 of 1 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: ad kind dev

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 100.0% (18 of 18) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 32) |
| Ad reading: must or nice right | 92.3% (12 of 13) |
| Ad reading: tasks found | 100.0% (5 of 5) |
| Matching: status agrees with the key | 94.4% (17 of 18) |
| Matching: has evidence or none agrees | 100.0% (18 of 18) |
| Matching: after the check every met or partly cites a valid line | 1 of 1 pairs |
| Verdict: same level as the key | 0.0% (0 of 1) |
| Verdict: beats always answering the most common key level | 0.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 0 of 1 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: English ads

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 100.0% (107 of 107) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 136) |
| Ad reading: must or nice right | 100.0% (65 of 65) |
| Ad reading: tasks found | 100.0% (42 of 42) |
| Matching: status agrees with the key | 76.4% (81 of 106) |
| Matching: has evidence or none agrees | 84.0% (89 of 106) |
| Matching: after the check every met or partly cites a valid line | 7 of 7 pairs |
| Verdict: same level as the key | 57.1% (4 of 7) |
| Verdict: beats always answering the most common key level | 57.1% against 57.1% (always Long shot) |
| Verdict: within one level in every pair | 6 of 7 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: German ads

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 100.0% (71 of 71) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 113) |
| Ad reading: must or nice right | 97.9% (46 of 47) |
| Ad reading: tasks found | 100.0% (24 of 24) |
| Matching: status agrees with the key | 77.5% (55 of 71) |
| Matching: has evidence or none agrees | 83.1% (59 of 71) |
| Matching: after the check every met or partly cites a valid line | 5 of 5 pairs |
| Verdict: same level as the key | 80.0% (4 of 5) |
| Verdict: beats always answering the most common key level | 80.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 4 of 5 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Verdicts, pair by pair

| Pair | Ad | Key | Model | Distance |
|---|---|---|---|---|
| P01 | ad-01 | Long shot | Long shot | 0 |
| P02 | ad-05 | Long shot | Stretch | 1 |
| P03 | v2-01 | Stretch | Stretch | 0 |
| P04 | v2-02 | Long shot | Long shot | 0 |
| P05 | v2-03 | Long shot | Long shot | 0 |
| P06 | v2-04 | Long shot | Long shot | 0 |
| P07 | v2-07 | Stretch | Not enough to judge | 2 |
| P08 | v2-09 | Long shot | Long shot | 0 |
| P09 | v2-05 | Long shot | Long shot | 0 |
| P10 | v2-01 | Long shot | Stretch | 1 |
| P11 | v2-06 | Long shot | Good | 2 |
| P12 | v2-08 | Strong | Strong | 0 |

### Key level against model level

| Key \ model | Not enough to judge | Long shot | Stretch | Good | Strong |
|---|---|---|---|---|---|
| Long shot | 0 | 6 | 2 | 1 | 0 |
| Stretch | 1 | 0 | 1 | 0 | 0 |
| Strong | 0 | 0 | 0 | 0 | 1 |

Always answering Long shot would be right in 9 of 12 pairs (75.0%).

### Tokens and seconds, call by call

| Call | Tokens | Seconds | Repaired | Failed |
|---|---|---|---|---|
| cv owner | 5614 | 14.9 |  |  |
| cv analyst | 2252 | 3.6 |  |  |
| cv dev | 2741 | 3.4 |  |  |
| ad ad-01 | 4212 | 6.3 |  |  |
| ad ad-05 | 6181 | 14.7 |  |  |
| ad ad-08 | 4111 | 6.4 |  |  |
| ad v2-01 | 4953 | 5.8 |  |  |
| ad v2-02 | 5047 | 10.8 |  |  |
| ad v2-03 | 3945 | 6.7 |  |  |
| ad v2-04 | 4322 | 6.9 |  |  |
| ad v2-05 | 3814 | 5.1 |  |  |
| ad v2-06 | 6928 | 18.2 |  |  |
| ad v2-07 | 3209 | 4.1 |  |  |
| ad v2-08 | 5059 | 13 |  |  |
| ad v2-09 | 4111 | 7.9 |  |  |
| match P01 | 4364 | 6.4 |  |  |
| match P02 | 6371 | 14.8 |  |  |
| match P03 | 5194 | 10.4 |  |  |
| match P04 | 6957 | 16.4 |  |  |
| match P05 | 4563 | 8 |  |  |
| match P06 | 5137 | 10.2 |  |  |
| match P07 | 4164 | 6.5 |  |  |
| match P08 | 4696 | 8.3 |  |  |
| match P09 | 3185 | 7.1 |  |  |
| match P10 | 3718 | 8.7 |  |  |
| match P11 | 5597 | 13.9 |  |  |
| match P12 | 4021 | 9.2 |  |  |

### The three worst errors

1. a citation the check refused (quote-not-in-line), pair P03: requirement «Define GTM strategy- including sales territory design, analysis and presentation of Market Opportun…»; the AI's quote «»; the line it cited: «Reports for any startup idea in the US, India or the UK competitors, pricing history from web archives, customer complaints counted from App Store reviews, an…»
2. a citation the check refused (quote-not-in-line), pair P08: requirement «Du führst eigenständig Research zu relevanten Business-Themen durch»; the AI's quote «pricing research, competitor analysis»; the line it cited: «Reports for any startup idea in the US, India or the UK competitors, pricing history from web archives, customer complaints counted from App Store reviews, an…»

## Model C

Tokens used: 228608. Failed calls: 6.

**Incomplete: 6 of 27 calls failed. Not scored.**

No bars, no verdicts and no splits are shown: a run with calls missing says nothing about the model. The same command asks only what failed or is missing and keeps every answer.

### Calls that failed

| Call | What the service answered |
|---|---|
| cv owner | status none |
| match P01 | status none |
| match P03 | status none |
| match P04 | status none |
| match P08 | status none |
| match P11 | status none |

### Pairs

| Pair | Ran |
|---|---|
| P01 | not run (the CV reading owner did not answer) |
| P02 | not run (the CV reading owner did not answer) |
| P03 | not run (the CV reading owner did not answer) |
| P04 | not run (the CV reading owner did not answer) |
| P05 | not run (the CV reading owner did not answer) |
| P06 | not run (the CV reading owner did not answer) |
| P07 | not run (the CV reading owner did not answer) |
| P08 | not run (the CV reading owner did not answer) |
| P09 | yes |
| P10 | yes |
| P11 | not run (the matching P11 did not answer) |
| P12 | yes |

### Tokens and seconds, call by call

| Call | Tokens | Seconds | Repaired | Failed |
|---|---|---|---|---|
| cv owner | 12580 | 0 |  | status none |
| cv analyst | 2633 | 4.4 |  |  |
| cv dev | 3904 | 6.8 |  |  |
| ad ad-01 | 5930 | 10.5 |  |  |
| ad ad-05 | 6806 | 12.2 |  |  |
| ad ad-08 | 4996 | 7.8 |  |  |
| ad v2-01 | 6352 | 9.1 |  |  |
| ad v2-02 | 5974 | 11.6 |  |  |
| ad v2-03 | 5191 | 8.8 |  |  |
| ad v2-04 | 5970 | 10.9 |  |  |
| ad v2-05 | 4625 | 7.2 |  |  |
| ad v2-06 | 7629 | 16.2 |  |  |
| ad v2-07 | 4046 | 6.5 |  |  |
| ad v2-08 | 6011 | 12.3 |  |  |
| ad v2-09 | 5599 | 10.6 |  |  |
| match P01 | 14454 | 0 |  | status none |
| match P02 | 13329 | 25.2 | yes |  |
| match P03 | 14508 | 0 |  | status none |
| match P04 | 14444 | 0 |  | status none |
| match P05 | 14560 | 26.7 | yes |  |
| match P06 | 14666 | 28.1 | yes |  |
| match P07 | 5412 | 9.7 |  |  |
| match P08 | 14307 | 0 |  | status none |
| match P09 | 3133 | 4.2 |  |  |
| match P10 | 4861 | 10.7 |  |  |
| match P11 | 13488 | 0 |  | status none |
| match P12 | 13200 | 21.7 | yes |  |

## Model D

Tokens used: 72664. Failed calls: 0.

### The bars

| Bar | Result | Target | Met |
|---|---|---|---|
| Ad reading: key requirements found | 86.0% (153 of 178) | at least 90% | NO |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 162) | at most 2% | yes |
| Ad reading: must or nice right | 99.0% (101 of 102) | at least 90% | yes |
| Ad reading: tasks found | 77.3% (51 of 66) | at least 80% | NO |
| Matching: status agrees with the key | 60.1% (92 of 153) | at least 75% | NO |
| Matching: has evidence or none agrees | 66.0% (101 of 153) | at least 90% | NO |
| Matching: after the check every met or partly cites a valid line | 12 of 12 pairs | all pairs | yes |
| Verdict: same level as the key | 75.0% (9 of 12) | at least 80% | NO |
| Verdict: beats always answering the most common key level | 75.0% against 75.0% (always Long shot) | more than the always-answer | NO |
| Verdict: within one level in every pair | 12 of 12 pairs | all pairs | yes |
| Verdict: never one with fewer than 3 judged | 0 pairs | 0 pairs | yes |
| Budget: most tokens in a pair | 6879 | at most 15000 | yes |
| Budget: most seconds in a pair | 14.9 | at most 90 | yes |

Every bar met: **no**.

### Split: ad kind senior

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 79.4% (27 of 34) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 30) |
| Ad reading: must or nice right | 100.0% (21 of 21) |
| Ad reading: tasks found | 50.0% (6 of 12) |
| Matching: status agrees with the key | 55.6% (15 of 27) |
| Matching: has evidence or none agrees | 59.3% (16 of 27) |
| Matching: after the check every met or partly cites a valid line | 2 of 2 pairs |
| Verdict: same level as the key | 50.0% (1 of 2) |
| Verdict: beats always answering the most common key level | 50.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 2 of 2 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: ad kind sales

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 93.8% (15 of 16) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 15) |
| Ad reading: must or nice right | 100.0% (9 of 9) |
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
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 97) |
| Ad reading: must or nice right | 100.0% (57 of 57) |
| Ad reading: tasks found | 89.2% (33 of 37) |
| Matching: status agrees with the key | 58.1% (61 of 105) |
| Matching: has evidence or none agrees | 62.9% (66 of 105) |
| Matching: after the check every met or partly cites a valid line | 8 of 8 pairs |
| Verdict: same level as the key | 75.0% (6 of 8) |
| Verdict: beats always answering the most common key level | 75.0% against 62.5% (always Long shot) |
| Verdict: within one level in every pair | 8 of 8 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: ad kind analyst

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 100.0% (13 of 13) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 13) |
| Ad reading: must or nice right | 100.0% (7 of 7) |
| Ad reading: tasks found | 100.0% (6 of 6) |
| Matching: status agrees with the key | 69.2% (9 of 13) |
| Matching: has evidence or none agrees | 84.6% (11 of 13) |
| Matching: after the check every met or partly cites a valid line | 1 of 1 pairs |
| Verdict: same level as the key | 100.0% (1 of 1) |
| Verdict: beats always answering the most common key level | 100.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 1 of 1 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: ad kind dev

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 44.4% (8 of 18) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 7) |
| Ad reading: must or nice right | 87.5% (7 of 8) |
| Ad reading: tasks found | 0.0% (0 of 5) |
| Matching: status agrees with the key | 87.5% (7 of 8) |
| Matching: has evidence or none agrees | 100.0% (8 of 8) |
| Matching: after the check every met or partly cites a valid line | 1 of 1 pairs |
| Verdict: same level as the key | 100.0% (1 of 1) |
| Verdict: beats always answering the most common key level | 100.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 1 of 1 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: English ads

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 92.5% (99 of 107) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 105) |
| Ad reading: must or nice right | 100.0% (63 of 63) |
| Ad reading: tasks found | 85.7% (36 of 42) |
| Matching: status agrees with the key | 61.6% (61 of 99) |
| Matching: has evidence or none agrees | 68.7% (68 of 99) |
| Matching: after the check every met or partly cites a valid line | 7 of 7 pairs |
| Verdict: same level as the key | 57.1% (4 of 7) |
| Verdict: beats always answering the most common key level | 57.1% against 57.1% (always Long shot) |
| Verdict: within one level in every pair | 7 of 7 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: German ads

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 76.1% (54 of 71) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 57) |
| Ad reading: must or nice right | 97.4% (38 of 39) |
| Ad reading: tasks found | 62.5% (15 of 24) |
| Matching: status agrees with the key | 57.4% (31 of 54) |
| Matching: has evidence or none agrees | 61.1% (33 of 54) |
| Matching: after the check every met or partly cites a valid line | 5 of 5 pairs |
| Verdict: same level as the key | 100.0% (5 of 5) |
| Verdict: beats always answering the most common key level | 100.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 5 of 5 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Verdicts, pair by pair

| Pair | Ad | Key | Model | Distance |
|---|---|---|---|---|
| P01 | ad-01 | Long shot | Long shot | 0 |
| P02 | ad-05 | Long shot | Stretch | 1 |
| P03 | v2-01 | Stretch | Stretch | 0 |
| P04 | v2-02 | Long shot | Long shot | 0 |
| P05 | v2-03 | Long shot | Long shot | 0 |
| P06 | v2-04 | Long shot | Long shot | 0 |
| P07 | v2-07 | Stretch | Long shot | 1 |
| P08 | v2-09 | Long shot | Long shot | 0 |
| P09 | v2-05 | Long shot | Long shot | 0 |
| P10 | v2-01 | Long shot | Long shot | 0 |
| P11 | v2-06 | Long shot | Long shot | 0 |
| P12 | v2-08 | Strong | Good | 1 |

### Key level against model level

| Key \ model | Not enough to judge | Long shot | Stretch | Good | Strong |
|---|---|---|---|---|---|
| Long shot | 0 | 8 | 1 | 0 | 0 |
| Stretch | 0 | 1 | 1 | 0 | 0 |
| Strong | 0 | 0 | 0 | 1 | 0 |

Always answering Long shot would be right in 9 of 12 pairs (75.0%).

### Tokens and seconds, call by call

| Call | Tokens | Seconds | Repaired | Failed |
|---|---|---|---|---|
| cv owner | 1500 | 1 |  |  |
| cv analyst | 1680 | 1.7 |  |  |
| cv dev | 1669 | 3.5 |  |  |
| ad ad-01 | 2873 | 2.9 |  |  |
| ad ad-05 | 3104 | 9.5 |  |  |
| ad ad-08 | 2881 | 3.1 |  |  |
| ad v2-01 | 3289 | 2.6 |  |  |
| ad v2-02 | 2802 | 7.6 |  |  |
| ad v2-03 | 2782 | 3.1 |  |  |
| ad v2-04 | 2498 | 2.6 |  |  |
| ad v2-05 | 2892 | 2.9 |  |  |
| ad v2-06 | 2193 | 2.6 |  |  |
| ad v2-07 | 2317 | 2 |  |  |
| ad v2-08 | 2953 | 4.5 |  |  |
| ad v2-09 | 2578 | 4.5 |  |  |
| match P01 | 2882 | 3.3 |  |  |
| match P02 | 3775 | 5.4 |  |  |
| match P03 | 3441 | 3.8 |  |  |
| match P04 | 3705 | 4.6 |  |  |
| match P05 | 3272 | 9.4 |  |  |
| match P06 | 2578 | 3.2 |  |  |
| match P07 | 3034 | 3 |  |  |
| match P08 | 2672 | 3.3 |  |  |
| match P09 | 2194 | 7 |  |  |
| match P10 | 2346 | 3.2 |  |  |
| match P11 | 1841 | 2.9 |  |  |
| match P12 | 2913 | 3.9 |  |  |

### The three worst errors

1. a citation the check refused (quote-not-in-line), pair P02: requirement «You understand technology deeply enough to work well with engineers»; the AI's quote «JavaScript and TypeScript basics, React and Next.js concepts, REST APIs, JSON, Git and GitHub, CI, automated testing, S…»; the line it cited: «Technical: JavaScript and TypeScript basics, React and Next.js concepts, REST APIs, JSON, Git and GitHub, CI, automated testing Vitest, Playwright), Vercel,…
2. a citation the check refused (quote-not-in-line), pair P08: requirement «Du interessierst dich für KI, Automatisierung und effiziente Workflows»; the AI's quote «AI products, go‑to‑market ... AI job‑fit assistant»; the line it cited: «Business master's student who learns product management by shipping products. I start each one with a PR/FAQ and a PRD, set the scope and the quality bars befo…»
3. a citation the check refused (quote-not-in-line), pair P12: requirement «Native German speaker with strong English»; the AI's quote «German (native), English (fluent)»; the line it cited: «Languages: English (fluent), German (native), French (A2).»
