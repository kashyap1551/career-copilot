# Post hoc rescore of Day 0C's answers of model B (CR-53)

**POST HOC. Scored again from the saved answers of model B (Claude Sonnet 5.5): no new AI call, no network.** Both rules below were decided **after** B's answers were seen, so the numbers are a measure on old answers and **decide nothing**: SET-2 decides (docs/v2/SET-2-PLAN.md). The keys are Day 0C's, not changed. The first column is Day 0C's own scoring and must equal its table (docs/v2/DAY0C-RESULTS.md). Counts and ids only.

- **Qualities by code (post hoc):** every requirement of type quality is "can't tell", whatever the model said (lib/v2/qualityRule.ts). The lines the model cited stay as hints, never scored.
- **Logistics by the CR-52 rule (post hoc):** each requirement the model typed logistics gets its status from lib/v2/logisticsRule.ts. B's old readings hold no facts, so the facts of the 13 old rows are the reviewer's, worked out by hand in CR-52 (a local file); a logistics row with no facts is "can't tell".

| Bar | Day 0C as scored | Qualities by code (post hoc) | Logistics by the CR-52 rule (post hoc) | Both (post hoc) |
|---|---|---|---|---|
| Matching: status agrees with the key | 76.8% (136 of 177) | 71.2% (126 of 177) (not met) | 80.8% (143 of 177) | 75.1% (133 of 177) |
| Matching: has evidence or none agrees | 83.6% (148 of 177) (not met) | 77.4% (137 of 177) (not met) | 85.9% (152 of 177) (not met) | 79.7% (141 of 177) (not met) |
| Verdict: same level as the key | 66.7% (8 of 12) (not met) | 66.7% (8 of 12) (not met) | 83.3% (10 of 12) | 83.3% (10 of 12) |
| Verdict: within one level in every pair | 10 of 12 pairs (not met) | 10 of 12 pairs (not met) | 11 of 12 pairs (not met) | 11 of 12 pairs (not met) |
| Verdict: beats always answering the most common key level | 66.7% against 75.0% (always Long shot) (not met) | 66.7% against 75.0% (always Long shot) (not met) | 83.3% against 75.0% (always Long shot) | 83.3% against 75.0% (always Long shot) |
| Verdict: never one with fewer than 3 judged | 0 pairs | 0 pairs | 0 pairs | 0 pairs |
| Every bar met | no | no | no | no |

| Pair | Key level | Day 0C as scored | Qualities by code (post hoc) | Logistics by the CR-52 rule (post hoc) | Both (post hoc) |
|---|---|---|---|---|---|
| P01 | Long shot | Long shot | Long shot | Long shot | Long shot |
| P02 | Long shot | Stretch | Stretch | Long shot | Long shot |
| P03 | Stretch | Stretch | Stretch | Stretch | Stretch |
| P04 | Long shot | Long shot | Long shot | Long shot | Long shot |
| P05 | Long shot | Long shot | Long shot | Long shot | Long shot |
| P06 | Long shot | Long shot | Long shot | Long shot | Long shot |
| P07 | Stretch | Not enough to judge | Not enough to judge | Stretch | Stretch |
| P08 | Long shot | Long shot | Long shot | Long shot | Long shot |
| P09 | Long shot | Long shot | Long shot | Long shot | Long shot |
| P10 | Long shot | Stretch | Stretch | Stretch | Stretch |
| P11 | Long shot | Good | Good | Good | Good |
| P12 | Strong | Strong | Strong | Strong | Strong |

Qualities in the old keys: 40 key rows of type quality in the 12 pairs; the key says met 5, partly 9, missing 0, can't tell 26. The rule says can't tell for all of them, so against these keys it can only agree where the key says can't tell; the keys of SET-2 follow the rule (docs/DECISIONS.md, CR-53).
Qualities: the model found 69 requirements of type quality in the 12 ads; code changed the status of 36 of them (the others were already can't tell).
Logistics: the model typed 29 requirements as logistics in the 12 ads; the reviewer's facts reach 13 of the 13 old key rows (a row the model typed as something else, or did not find, is not decided by the rule).

| Pair | Key requirement | Model's requirement | Model's type | The rule applies |
|---|---|---|---|---|
| P01 | r9 | R1 | logistics | yes |
| P02 | r13 | R1 | logistics | yes |
| P03 | r7 | R2 | logistics | yes |
| P04 | r1 | R2 | logistics | yes |
| P05 | r8 | R18 | logistics | yes |
| P07 | r6 | R9 | logistics | yes |
| P08 | r8 | R15 | logistics | yes |
| P08 | r9 | R16 | logistics | yes |
| P09 | r6 | R1 | logistics | yes |
| P10 | r7 | R2 | logistics | yes |
| P11 | r9 | R2 | logistics | yes |
| P12 | r3 | R15 | logistics | yes |
| P12 | r4 | R17 | logistics | yes |
