# Match 1 results (CR-48)

Written by `scripts/v2/match1.ts` (CR-48, plan: docs/v2/MATCH-1-PLAN.md): the 12 matchings asked again with the Day 0B matching prompt, unchanged (hash 005a88c15d), on the saved ad and CV readings of Day 0B, which were not asked again: the CV and ad rows of the call table are THEIR calls and tokens, shown so that the run is complete; "Tokens used" is the matchings only. Scored with the Day 0B bars and keys, and with the two code steps after the model (lib/v2/cantTellRule.ts: the id read, and the can't-tell rule); both steps were written after the Day 0B answers were seen, and this is the first fresh run with them in place. A run with a failed or never-asked call is Incomplete and is not scored.

## Model A (qwen/qwen3.8-27b)

Tokens used: 34995. Failed calls: 0.

### The bars

| Bar | Result | Target | Met |
|---|---|---|---|
| Ad reading: key requirements found | 91.0% (162 of 178) | at least 90% | yes |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 202) | at most 2% | yes |
| Ad reading: must or nice right | 99.1% (106 of 107) | at least 90% | yes |
| Ad reading: tasks found | 75.8% (50 of 66) | at least 80% | NO |
| Matching: status agrees with the key | 73.3% (118 of 161) | at least 75% | NO |
| Matching: has evidence or none agrees | 77.6% (125 of 161) | at least 90% | NO |
| Matching: after the check every met or partly cites a valid line | 12 of 12 pairs | all pairs | yes |
| Verdict: same level as the key | 58.3% (7 of 12) | at least 80% | NO |
| Verdict: beats always answering the most common key level | 58.3% against 75.0% (always Long shot) | more than the always-answer | NO |
| Verdict: within one level in every pair | 9 of 12 pairs | all pairs | NO |
| Verdict: never one with fewer than 3 judged | 0 pairs | 0 pairs | yes |
| Budget: most tokens in a pair | 6593 | at most 15000 | yes |
| Budget: most seconds in a pair | 15.1 | at most 90 | yes |

Every bar met: **no**.

### Split: ad kind senior

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 76.5% (26 of 34) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 36) |
| Ad reading: must or nice right | 100.0% (20 of 20) |
| Ad reading: tasks found | 50.0% (6 of 12) |
| Matching: status agrees with the key | 73.1% (19 of 26) |
| Matching: has evidence or none agrees | 76.9% (20 of 26) |
| Matching: after the check every met or partly cites a valid line | 2 of 2 pairs |
| Verdict: same level as the key | 100.0% (2 of 2) |
| Verdict: beats always answering the most common key level | 100.0% against 100.0% (always Long shot) |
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
| Matching: status agrees with the key | 69.5% (73 of 105) |
| Matching: has evidence or none agrees | 73.3% (77 of 105) |
| Matching: after the check every met or partly cites a valid line | 8 of 8 pairs |
| Verdict: same level as the key | 62.5% (5 of 8) |
| Verdict: beats always answering the most common key level | 62.5% against 62.5% (always Long shot) |
| Verdict: within one level in every pair | 7 of 8 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: ad kind analyst

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 100.0% (13 of 13) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 13) |
| Ad reading: must or nice right | 100.0% (7 of 7) |
| Ad reading: tasks found | 100.0% (6 of 6) |
| Matching: status agrees with the key | 76.9% (10 of 13) |
| Matching: has evidence or none agrees | 84.6% (11 of 13) |
| Matching: after the check every met or partly cites a valid line | 1 of 1 pairs |
| Verdict: same level as the key | 0.0% (0 of 1) |
| Verdict: beats always answering the most common key level | 0.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 0 of 1 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: ad kind dev

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 94.4% (17 of 18) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 22) |
| Ad reading: must or nice right | 91.7% (11 of 12) |
| Ad reading: tasks found | 100.0% (5 of 5) |
| Matching: status agrees with the key | 94.1% (16 of 17) |
| Matching: has evidence or none agrees | 100.0% (17 of 17) |
| Matching: after the check every met or partly cites a valid line | 1 of 1 pairs |
| Verdict: same level as the key | 0.0% (0 of 1) |
| Verdict: beats always answering the most common key level | 0.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 0 of 1 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: English ads

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 89.7% (96 of 107) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 112) |
| Ad reading: must or nice right | 100.0% (63 of 63) |
| Ad reading: tasks found | 78.6% (33 of 42) |
| Matching: status agrees with the key | 74.7% (71 of 95) |
| Matching: has evidence or none agrees | 77.9% (74 of 95) |
| Matching: after the check every met or partly cites a valid line | 7 of 7 pairs |
| Verdict: same level as the key | 71.4% (5 of 7) |
| Verdict: beats always answering the most common key level | 71.4% against 57.1% (always Long shot) |
| Verdict: within one level in every pair | 6 of 7 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Split: German ads

| Bar | Result |
|---|---|
| Ad reading: key requirements found | 93.0% (66 of 71) |
| Ad reading: invented (quote not in the ad) | 0.0% (0 of 90) |
| Ad reading: must or nice right | 97.7% (43 of 44) |
| Ad reading: tasks found | 70.8% (17 of 24) |
| Matching: status agrees with the key | 71.2% (47 of 66) |
| Matching: has evidence or none agrees | 77.3% (51 of 66) |
| Matching: after the check every met or partly cites a valid line | 5 of 5 pairs |
| Verdict: same level as the key | 40.0% (2 of 5) |
| Verdict: beats always answering the most common key level | 40.0% against 100.0% (always Long shot) |
| Verdict: within one level in every pair | 3 of 5 pairs |
| Verdict: never one with fewer than 3 judged | 0 pairs |

### Verdicts, pair by pair

| Pair | Ad | Key | Model | Distance |
|---|---|---|---|---|
| P01 | ad-01 | Long shot | Long shot | 0 |
| P02 | ad-05 | Long shot | Long shot | 0 |
| P03 | v2-01 | Stretch | Stretch | 0 |
| P04 | v2-02 | Long shot | Long shot | 0 |
| P05 | v2-03 | Long shot | Long shot | 0 |
| P06 | v2-04 | Long shot | Stretch | 1 |
| P07 | v2-07 | Stretch | Good | 1 |
| P08 | v2-09 | Long shot | Good | 2 |
| P09 | v2-05 | Long shot | Good | 2 |
| P10 | v2-01 | Long shot | Long shot | 0 |
| P11 | v2-06 | Long shot | Good | 2 |
| P12 | v2-08 | Strong | Strong | 0 |

### Key level against model level

| Key \ model | Not enough to judge | Long shot | Stretch | Good | Strong |
|---|---|---|---|---|---|
| Long shot | 0 | 5 | 1 | 3 | 0 |
| Stretch | 0 | 0 | 1 | 1 | 0 |
| Strong | 0 | 0 | 0 | 0 | 1 |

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
| match P01 | 3593 | 3.5 |  |  |
| match P02 | 3694 | 8.5 |  |  |
| match P03 | 3170 | 2.9 |  |  |
| match P04 | 3864 | 3.3 |  |  |
| match P05 | 3072 | 2.7 |  |  |
| match P06 | 2824 | 2.4 |  |  |
| match P07 | 2282 | 1.6 |  |  |
| match P08 | 3048 | 2.5 |  |  |
| match P09 | 1859 | 4.4 |  |  |
| match P10 | 1856 | 3.4 |  |  |
| match P11 | 3064 | 6.1 |  |  |
| match P12 | 2669 | 3 |  |  |

### The three worst errors

1. a citation the check refused (quote-not-in-line), pair P02: requirement «You are obsessed with users but grounded in business and data»; the AI's quote «»; the line it cited: «Business master's student who learns product management by shipping products. I start each one with a PR/FAQ and a PRD, set the scope and the quality bars befo…»
2. a citation the check refused (quote-not-in-line), pair P02: requirement «your core superpower is thinking from a customer-first and business-first lens»; the AI's quote «»; the line it cited: «Business master's student who learns product management by shipping products. I start each one with a PR/FAQ and a PRD, set the scope and the quality bars befo…»
3. a citation the check refused (quote-not-in-line), pair P08: requirement «Du führst eigenständig Research zu relevanten Business-Themen durch, bereitest Informationen strukt…»; the AI's quote «»; the line it cited: «Reports for any startup idea in the US, India or the UK competitors, pricing history from web archives, customer complaints counted from App Store reviews, an…»

## The same answers without the two steps

- qwen/qwen3.8-27b: status agrees 31.7% (51 of 161), verdict same level 25.0% (3 of 12) without the id read and the rule; with them 73.3% (118 of 161) and 58.3% (7 of 12).

## Split by requirement type

The key's own type of each requirement; the model's status against the key's, after the two steps. Counts, never words from an ad or a CV. A requirement the model did not find is not compared.

### qwen/qwen3.8-27b

| Type | Key rows | Compared | Status agrees | Evidence agrees |
|---|---|---|---|---|
| tool | 19 | 19 | 100.0% (19 of 19) | 100.0% (19 of 19) |
| experience | 84 | 72 | 69.4% (50 of 72) | 70.8% (51 of 72) |
| education | 8 | 8 | 87.5% (7 of 8) | 87.5% (7 of 8) |
| quality | 40 | 37 | 73.0% (27 of 37) | 83.8% (31 of 37) |
| language | 13 | 13 | 69.2% (9 of 13) | 69.2% (9 of 13) |
| logistics | 13 | 12 | 50.0% (6 of 12) | 66.7% (8 of 12) |
| all | 177 | 161 | 73.3% (118 of 161) | 77.6% (125 of 161) |

## Rescored with the CR-50 rule and keys (no new call, post hoc)

Scored again from the saved answers of Qwen's fresh MATCH-1 run: **no new AI call**. The same answers and the same bars as the table above, which is not changed. **Both changes were decided after Qwen's answers were seen** (the reviewer's decisions on the 14 "key?" rows, which changed three key rows, and the language-level rule, lib/v2/languageRule.ts): the numbers are a measure on old answers, not a claim. They apply to every model alike; gpt-oss-120b and the two new models have not run on them. The rule compares the languages of Qwen's own saved CV reading with the level the ad asks.

| Bar | Original table (keys before CR-50, no language rule) | Amended keys only | Language rule only (keys before CR-50) | Amended keys and the language rule |
|---|---|---|---|---|
| Matching: status agrees with the key | 73.3% (118 of 161) (not met) | 75.2% (121 of 161) | 75.8% (122 of 161) | 77.6% (125 of 161) |
| Matching: has evidence or none agrees | 77.6% (125 of 161) (not met) | 79.5% (128 of 161) (not met) | 80.1% (129 of 161) (not met) | 82.0% (132 of 161) (not met) |
| Verdict: same level as the key | 58.3% (7 of 12) (not met) | 58.3% (7 of 12) (not met) | 83.3% (10 of 12) | 83.3% (10 of 12) |
| Verdict: beats always answering the most common key level | 58.3% against 75.0% (always Long shot) (not met) | 58.3% against 75.0% (always Long shot) (not met) | 83.3% against 75.0% (always Long shot) | 83.3% against 75.0% (always Long shot) |
| Verdict: within one level in every pair | 9 of 12 pairs (not met) | 9 of 12 pairs (not met) | 11 of 12 pairs (not met) | 11 of 12 pairs (not met) |
| Verdict: never one with fewer than 3 judged | 0 pairs | 0 pairs | 0 pairs | 0 pairs |
| Every bar met | no | no | no | no |

| Pair | Key level (before, after) | Original table (keys before CR-50, no language rule) | Amended keys only | Language rule only (keys before CR-50) | Amended keys and the language rule |
|---|---|---|---|---|---|
| P01 | Long shot, Long shot | Long shot | Long shot | Long shot | Long shot |
| P02 | Long shot, Long shot | Long shot | Long shot | Long shot | Long shot |
| P03 | Stretch, Stretch | Stretch | Stretch | Stretch | Stretch |
| P04 | Long shot, Long shot | Long shot | Long shot | Long shot | Long shot |
| P05 | Long shot, Long shot | Long shot | Long shot | Long shot | Long shot |
| P06 | Long shot, Long shot | Stretch | Stretch | Long shot | Long shot |
| P07 | Stretch, Stretch | Good | Good | Good | Good |
| P08 | Long shot, Long shot | Good | Good | Long shot | Long shot |
| P09 | Long shot, Long shot | Good | Good | Long shot | Long shot |
| P10 | Long shot, Long shot | Long shot | Long shot | Long shot | Long shot |
| P11 | Long shot, Long shot | Good | Good | Good | Good |
| P12 | Strong, Strong | Strong | Strong | Strong | Strong |

The language rule applied to 4 of the 14 language requirements the model found (a language requirement with no level in the ad, or no level for the language in the CV, keeps the model's status):

| Pair | Model's requirement | Key's requirement | Model's status before | After | The key says |
|---|---|---|---|---|---|
| P04 | R17 | r10 | partly | missing | missing |
| P06 | R3 | r4 | partly | missing | missing |
| P08 | R6 | r7 | partly | missing | missing |
| P09 | R1 | r1 | partly | missing | missing |
