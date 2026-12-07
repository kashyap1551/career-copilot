# Why matching fails, Day 0C models B and D (CR-51, part B)

Read from the saved answers only (`local-data/v2-day0c/B` and `D`): no AI call, no new run. Scored exactly as Day 0C scored them (the id read, the can't-tell rule and the language rule after the model; the keys as amended in CR-50). The keys and the bars are not changed here. Rows are named by pair and requirement id with statuses, types and counts; no word of an ad, a CV or a key is quoted. The words are in the owner's local files.

Written by `npx tsx scripts/v2/match2Analysis.ts`. It stops without writing if its status and evidence counts differ from the scorer's (B 136 of 177 and 148 of 177; D 92 of 153 and 101 of 153).

**The causes** are those of docs/v2/MATCH-ERRORS.md section "MATCH-1, Qwen, fresh" (lib/v2/match1Errors.ts, first that fits): the model's cited line does not hold the evidence (the check refused it); can't tell that cites lines (kept by the rule); *key?*, the model found evidence on a line the key did not name (the key says missing or can't tell, so it may be the key's mistake; no key is changed here); met against partly; partly against missing; other. **No new cause is added**: every disagreement fits one of these, and "other" is split below by key → model so that nothing hides in it.

## Model B: Claude Sonnet 5.5

- Key requirements: 177. Lined up with a requirement of the model's reading and compared: 177. Not lined up: 0.
- Status agrees with the key: 136 of 177 (76.8%). Disagree: 41.

### 1. Key status against model status

| Key \ model | met | partly | missing | can't tell | refused by the check | no fitting requirement | all |
|---|---|---|---|---|---|---|---|
| met | 27 | 6 | 0 | 1 | 0 | 0 | 34 |
| partly | 1 | 48 | 9 | 4 | 2 | 0 | 64 |
| missing | 0 | 7 | 39 | 5 | 0 | 0 | 51 |
| can't tell | 0 | 6 | 0 | 22 | 0 | 0 | 28 |

By type:

| Type | Compared | Agree | Share | Disagreements by cause |
|---|---|---|---|---|
| tool | 19 | 15 | 78.9% | key? the model found evidence on a line the key did not name 2; met against partly 2 |
| experience | 84 | 67 | 79.8% | partly against missing 9; key? the model found evidence on a line the key did not name 4; the cited line does not hold the evidence 2; met against partly 2 |
| education | 8 | 6 | 75.0% | met against partly 1; key? the model found evidence on a line the key did not name 1 |
| quality | 40 | 32 | 80.0% | key? the model found evidence on a line the key did not name 6; met against partly 2 |
| language | 13 | 13 | 100.0% | none |
| logistics | 13 | 3 | 23.1% | other 10 |

### Counts by cause (41 disagreements)

| Cause | Count | Share |
|---|---|---|
| met against partly | 7 | 17.1% |
| partly against missing | 9 | 22.0% |
| can't tell that cites lines (kept by the rule) | 0 | 0.0% |
| the cited line does not hold the evidence | 2 | 4.9% |
| key? the model found evidence on a line the key did not name | 13 | 31.7% |
| other | 10 | 24.4% |

What "other" holds (key → model): missing → can't tell: 5; partly → can't tell: 4; met → can't tell: 1.

Of the 41, 10 are a plain "can't tell" with no cited line kept (key → model: missing → can't tell: 5; partly → can't tell: 4; met → can't tell: 1).

### Counts by cause, pair by pair

| Pair | met against partly | partly against missing | the cited line does not hold the evidence | key? the model found evidence on a line the key did not name | other | all |
|---|---|---|---|---|---|---|
| P01 | 0 | 2 | 0 | 1 | 1 | 4 |
| P02 | 0 | 2 | 0 | 1 | 1 | 4 |
| P03 | 0 | 0 | 1 | 2 | 1 | 4 |
| P04 | 0 | 0 | 0 | 2 | 1 | 3 |
| P05 | 1 | 0 | 0 | 2 | 1 | 4 |
| P06 | 1 | 1 | 0 | 2 | 0 | 4 |
| P07 | 3 | 1 | 0 | 1 | 1 | 6 |
| P08 | 1 | 0 | 1 | 2 | 0 | 4 |
| P09 | 0 | 0 | 0 | 0 | 1 | 1 |
| P10 | 1 | 1 | 0 | 0 | 1 | 3 |
| P11 | 0 | 0 | 0 | 0 | 1 | 1 |
| P12 | 0 | 2 | 0 | 0 | 1 | 3 |
| all | 7 | 9 | 2 | 13 | 10 | 41 |

### The 13 rows marked key?

The model says met or partly where the key says missing or can't tell (the key names no line, so every line the model cites is one the key did not name). The reviewer reads them in the local files and decides which, if any, are the key's mistake; no key is changed here.

| Pair | Requirement | Group | Type | Key | Model | Lines the model cited |
|---|---|---|---|---|---|---|
| P01 | r13 | task | experience | missing | partly | L34, L12 |
| P02 | r19 | task | experience | missing | partly | L14, L15 |
| P03 | r6 | must | quality | can't tell | partly | L9, L5 |
| P03 | r9 | nice | tool | missing | partly | L36, L15 |
| P04 | r6 | must | quality | can't tell | partly | L5, L11 |
| P04 | r12 | nice | tool | missing | partly | L37 |
| P05 | r3 | must | quality | can't tell | partly | L9 |
| P05 | r10 | task | experience | missing | partly | L34 |
| P06 | r3 | must | quality | can't tell | partly | L5 |
| P06 | r5 | task | experience | missing | partly | L21 |
| P07 | r1 | must | education | missing | partly | L31 |
| P08 | r5 | must | quality | can't tell | partly | L9, L5 |
| P08 | r6 | must | quality | can't tell | partly | L23, L34 |

## Model D: gpt-oss-120b

- Key requirements: 177. Lined up with a requirement of the model's reading and compared: 153. Not lined up: 24.
- Status agrees with the key: 92 of 153 (60.1%). Disagree: 61.

### 1. Key status against model status

| Key \ model | met | partly | missing | can't tell | refused by the check | no fitting requirement | all |
|---|---|---|---|---|---|---|---|
| met | 19 | 3 | 4 | 2 | 2 | 4 | 34 |
| partly | 0 | 13 | 34 | 5 | 1 | 11 | 64 |
| missing | 0 | 0 | 44 | 1 | 0 | 6 | 51 |
| can't tell | 2 | 2 | 5 | 16 | 0 | 3 | 28 |

By type:

| Type | Compared | Agree | Share | Disagreements by cause |
|---|---|---|---|---|
| tool | 17 | 17 | 100.0% | none |
| experience | 68 | 37 | 54.4% | partly against missing 28; other 1; met against partly 2 |
| education | 8 | 6 | 75.0% | other 2 |
| quality | 34 | 16 | 47.1% | other 10; key? the model found evidence on a line the key did not name 4; the cited line does not hold the evidence 2; partly against missing 2 |
| language | 13 | 10 | 76.9% | other 2; the cited line does not hold the evidence 1 |
| logistics | 13 | 6 | 46.2% | other 2; partly against missing 4; met against partly 1 |

### Counts by cause (61 disagreements)

| Cause | Count | Share |
|---|---|---|
| met against partly | 3 | 4.9% |
| partly against missing | 34 | 55.7% |
| can't tell that cites lines (kept by the rule) | 0 | 0.0% |
| the cited line does not hold the evidence | 3 | 4.9% |
| key? the model found evidence on a line the key did not name | 4 | 6.6% |
| other | 17 | 27.9% |

What "other" holds (key → model): can't tell → missing: 5; partly → can't tell: 5; met → missing: 4; met → can't tell: 2; missing → can't tell: 1.

Of the 61, 8 are a plain "can't tell" with no cited line kept (key → model: partly → can't tell: 5; met → can't tell: 2; missing → can't tell: 1).

### Counts by cause, pair by pair

| Pair | met against partly | partly against missing | the cited line does not hold the evidence | key? the model found evidence on a line the key did not name | other | all |
|---|---|---|---|---|---|---|
| P01 | 0 | 5 | 0 | 0 | 1 | 6 |
| P02 | 0 | 0 | 1 | 4 | 1 | 6 |
| P03 | 0 | 6 | 0 | 0 | 2 | 8 |
| P04 | 0 | 3 | 0 | 0 | 4 | 7 |
| P05 | 1 | 4 | 0 | 0 | 2 | 7 |
| P06 | 0 | 3 | 0 | 0 | 1 | 4 |
| P07 | 1 | 3 | 0 | 0 | 0 | 4 |
| P08 | 0 | 1 | 1 | 0 | 2 | 4 |
| P09 | 0 | 2 | 0 | 0 | 2 | 4 |
| P10 | 0 | 4 | 0 | 0 | 1 | 5 |
| P11 | 0 | 0 | 0 | 0 | 1 | 1 |
| P12 | 1 | 3 | 1 | 0 | 0 | 5 |
| all | 3 | 34 | 3 | 4 | 17 | 61 |

### The 4 rows marked key?

The model says met or partly where the key says missing or can't tell (the key names no line, so every line the model cites is one the key did not name). The reviewer reads them in the local files and decides which, if any, are the key's mistake; no key is changed here.

| Pair | Requirement | Group | Type | Key | Model | Lines the model cited |
|---|---|---|---|---|---|---|
| P02 | r7 | must | quality | can't tell | partly | L5 |
| P02 | r10 | must | quality | can't tell | partly | L34 |
| P02 | r11 | must | quality | can't tell | met | L5 |
| P02 | r12 | must | quality | can't tell | met | L5, L12 |

## 2. Model B's 4 wrong verdicts: P02, P07, P10, P11

Statuses are those after the id read, the can't-tell rule and the language rule. The verdict rule is lib/v2/verdict.ts (Strong 85, Good 65, Stretch 40 of the judged must-haves; a missing language or logistics must is a blocker; qualities are never counted; fewer than 3 judged, or fewer than half of the must-haves judged, is Not enough to judge). "Alone" means: this one row set to the key's status, every other row as the model answered; the level that gives. Nothing here decides anything.

| Pair | Key's verdict | Model's verdict | Levels apart | Rows that differ from the key | Rows the model has and the key does not |
|---|---|---|---|---|---|
| P02 | Long shot | Stretch | 1 | 4 | 13 |
| P07 | Stretch | Not enough to judge | 2 | 6 | 2 |
| P10 | Long shot | Stretch | 1 | 3 | 4 |
| P11 | Long shot | Good | 2 | 1 | 14 |

### P02: key Long shot, model Stretch

| Count the rule used | The key's statuses | The model's |
|---|---|---|
| Must-haves (qualities left out) | 8 | 13 |
| Must-haves judged | 8 | 12 |
| Met / partly / missing / can't tell | 2 / 4 / 2 / 0 | 3 / 7 / 2 / 1 |
| Judged in all (nice-to-haves too) | 14 | 21 |
| Half-points out of the most possible | 8 of 16 | 13 of 24 |
| Share of the judged must-haves | 50.0% | 54.2% |
| Blocker | yes | no |
| The rule that decided | Long shot: a must-have of type language or logistics is missing (50.0% of the judged must-haves would be Stretch) | Stretch: 54.2% of the judged must-haves is at least 40 and under 65 |

| Row | Group | Type | Key | Model | Cause | This row alone gives |
|---|---|---|---|---|---|---|
| r13 | must | logistics | missing | can't tell | other | **Long shot** |
| r15 | task | tool | partly | missing | partly against missing | no change |
| r17 | task | experience | partly | missing | partly against missing | no change |
| r19 | task | experience | missing | partly | key? the model found evidence on a line the key did not name | no change |

4 rows differ; 1 of them move the verdict alone. All 4 set to the key's statuses together: Long shot. The model also has 13 requirement(s) the key does not (must tool partly; must tool partly; must tool met; must tool partly; must experience missing; must quality can't tell; must tool partly; must quality can't tell; must quality can't tell; task tool partly; task tool met; task tool met; task quality partly).

### P07: key Stretch, model Not enough to judge

| Count the rule used | The key's statuses | The model's |
|---|---|---|
| Must-haves (qualities left out) | 4 | 5 |
| Must-haves judged | 4 | 2 |
| Met / partly / missing / can't tell | 2 / 1 / 1 / 0 | 0 / 2 / 0 / 3 |
| Judged in all (nice-to-haves too) | 7 | 5 |
| Half-points out of the most possible | 5 of 8 | 2 of 4 |
| Share of the judged must-haves | 62.5% | 50.0% |
| Blocker | no | no |
| The rule that decided | Stretch: 62.5% of the judged must-haves is at least 40 and under 65 | Not enough to judge: fewer than half of the must-haves judged (2 of 5) |

| Row | Group | Type | Key | Model | Cause | This row alone gives |
|---|---|---|---|---|---|---|
| r1 | must | education | missing | partly | key? the model found evidence on a line the key did not name | no change |
| r2 | must | tool | met | partly | met against partly | no change |
| r4 | must | quality | met | partly | met against partly | no change |
| r6 | must | logistics | partly | can't tell | other | **Stretch** |
| r7 | task | experience | partly | missing | partly against missing | no change |
| r8 | task | experience | met | partly | met against partly | no change |

6 rows differ; 1 of them move the verdict alone. All 6 set to the key's statuses together: Stretch. The model also has 2 requirement(s) the key does not (must logistics can't tell; must logistics can't tell).

### P10: key Long shot, model Stretch

| Count the rule used | The key's statuses | The model's |
|---|---|---|
| Must-haves (qualities left out) | 5 | 6 |
| Must-haves judged | 5 | 4 |
| Met / partly / missing / can't tell | 1 / 2 / 2 / 0 | 2 / 1 / 1 / 2 |
| Judged in all (nice-to-haves too) | 13 | 12 |
| Half-points out of the most possible | 4 of 10 | 5 of 8 |
| Share of the judged must-haves | 40.0% | 62.5% |
| Blocker | yes | no |
| The rule that decided | Long shot: a must-have of type language or logistics is missing (40.0% of the judged must-haves would be Stretch) | Stretch: 62.5% of the judged must-haves is at least 40 and under 65 |

| Row | Group | Type | Key | Model | Cause | This row alone gives |
|---|---|---|---|---|---|---|
| r3 | must | tool | partly | met | met against partly | no change |
| r7 | must | logistics | missing | can't tell | other | **Long shot** |
| r15 | task | experience | partly | missing | partly against missing | no change |

3 rows differ; 1 of them move the verdict alone. All 3 set to the key's statuses together: Long shot. The model also has 4 requirement(s) the key does not (must logistics can't tell; must quality partly; must quality can't tell; must quality can't tell).

### P11: key Long shot, model Good

| Count the rule used | The key's statuses | The model's |
|---|---|---|
| Must-haves (qualities left out) | 6 | 11 |
| Must-haves judged | 6 | 10 |
| Met / partly / missing / can't tell | 3 / 1 / 2 / 0 | 7 / 2 / 1 / 1 |
| Judged in all (nice-to-haves too) | 15 | 26 |
| Half-points out of the most possible | 7 of 12 | 16 of 20 |
| Share of the judged must-haves | 58.3% | 80.0% |
| Blocker | yes | no |
| The rule that decided | Long shot: a must-have of type language or logistics is missing (58.3% of the judged must-haves would be Stretch) | Good: 80.0% of the judged must-haves is at least 65 and under 85 |

| Row | Group | Type | Key | Model | Cause | This row alone gives |
|---|---|---|---|---|---|---|
| r9 | must | logistics | missing | can't tell | other | **Long shot** |

1 rows differ; 1 of them move the verdict alone. All 1 set to the key's statuses together: Long shot. The model also has 14 requirement(s) the key does not (must logistics met; task tool missing; task experience missing; task tool missing; task tool missing; must logistics met; must tool met; must quality partly; must language met; nice tool missing; nice tool missing; nice tool missing; nice tool missing; nice tool partly).

## 3. The evidence bar

The bar counts a row as right when the model and the key agree on whether the requirement has evidence (met or partly) or not (missing, can't tell, refused). A miss is one side with evidence and the other without.

### Model B: 148 of 177 (83.6%); 29 misses

- The model says evidence, the key says none: 13 (key → model: missing → partly: 7; can't tell → partly: 6).
- The key says evidence, the model says none: 16 (key → model: partly → missing: 9; partly → can't tell: 4; partly → refused by the check: 2; met → can't tell: 1).

| Cause | Misses | Share of the misses |
|---|---|---|
| met against partly | 0 | 0.0% |
| partly against missing | 9 | 31.0% |
| can't tell that cites lines (kept by the rule) | 0 | 0.0% |
| the cited line does not hold the evidence | 2 | 6.9% |
| key? the model found evidence on a line the key did not name | 13 | 44.8% |
| other | 5 | 17.2% |

| Type | Compared | Misses |
|---|---|---|
| tool | 19 | 2 |
| experience | 84 | 15 |
| education | 8 | 1 |
| quality | 40 | 6 |
| language | 13 | 0 |
| logistics | 13 | 5 |

### Model D: 101 of 153 (66.0%); 52 misses

- The model says evidence, the key says none: 4 (key → model: can't tell → met: 2; can't tell → partly: 2).
- The key says evidence, the model says none: 48 (key → model: partly → missing: 34; partly → can't tell: 5; met → missing: 4; met → can't tell: 2; met → refused by the check: 2; partly → refused by the check: 1).

| Cause | Misses | Share of the misses |
|---|---|---|
| met against partly | 0 | 0.0% |
| partly against missing | 34 | 65.4% |
| can't tell that cites lines (kept by the rule) | 0 | 0.0% |
| the cited line does not hold the evidence | 3 | 5.8% |
| key? the model found evidence on a line the key did not name | 4 | 7.7% |
| other | 11 | 21.2% |

| Type | Compared | Misses |
|---|---|---|
| tool | 17 | 0 |
| experience | 68 | 29 |
| education | 8 | 2 |
| quality | 34 | 13 |
| language | 13 | 3 |
| logistics | 13 | 5 |

## 4. What if every logistics row matched the key (arithmetic on the saved answers, post hoc, nothing is decided by it)

Each logistics row of the model is set to the key's status; every other row stays as the model answered. This shows how much of the gap one cause holds. It is not a result for any prompt or rule.

**Model B:** 10 logistics rows differ from the key (key → model: missing → can't tell: 5; partly → can't tell: 4; met → can't tell: 1). With them right: status agrees 146 of 177 (82.5%; now 76.8%); has evidence or none agrees 153 of 177 (86.4%; now 83.6%); verdict at the key's level 12 of 12 (now 8); within one level 12 of 12 (now 10).

| Pair | Key | Model now | Model with logistics right |
|---|---|---|---|
| P01 | Long shot | Long shot | Long shot |
| P02 | Long shot | Stretch | Long shot |
| P03 | Stretch | Stretch | Stretch |
| P04 | Long shot | Long shot | Long shot |
| P05 | Long shot | Long shot | Long shot |
| P06 | Long shot | Long shot | Long shot |
| P07 | Stretch | Not enough to judge | Stretch |
| P08 | Long shot | Long shot | Long shot |
| P09 | Long shot | Long shot | Long shot |
| P10 | Long shot | Stretch | Long shot |
| P11 | Long shot | Good | Long shot |
| P12 | Strong | Strong | Strong |

**Model D:** 7 logistics rows differ from the key (key → model: partly → missing: 4; met → partly: 1; missing → can't tell: 1; partly → can't tell: 1). With them right: status agrees 99 of 153 (64.7%; now 60.1%); has evidence or none agrees 106 of 153 (69.3%; now 66.0%); verdict at the key's level 11 of 12 (now 9); within one level 12 of 12 (now 12).

| Pair | Key | Model now | Model with logistics right |
|---|---|---|---|
| P01 | Long shot | Long shot | Long shot |
| P02 | Long shot | Stretch | Long shot |
| P03 | Stretch | Stretch | Stretch |
| P04 | Long shot | Long shot | Long shot |
| P05 | Long shot | Long shot | Long shot |
| P06 | Long shot | Long shot | Long shot |
| P07 | Stretch | Long shot | Long shot |
| P08 | Long shot | Long shot | Long shot |
| P09 | Long shot | Long shot | Long shot |
| P10 | Long shot | Long shot | Long shot |
| P11 | Long shot | Long shot | Long shot |
| P12 | Strong | Good | Strong |

## 5. In three sentences

1. **The biggest cause.** For B's four wrong verdicts it is one: a logistics requirement answered "can't tell" where the key says missing, partly or met (B did so in 10 of the 11 logistics rows the key judges), and that one row alone moves each of the four pairs back to the key's level (section 2); in the 41 status disagreements the largest count is "key?", 13 (31.7%), then these 10 (24.4%) and partly against missing, 9 (22.0%), while D's is partly against missing, 34 of 61 (55.7%).
2. **The model's reading or our rules after it.** The logistics cause is our rules, not B's reading: the prompt and the can't-tell rule say "can't tell" for what the CV does not state, B followed that, while the key judges the same rows (it names a CV line as evidence in 5 of the 10 and says missing in the other 5); the "key?" and the partly-against-missing rows are the model's own judgement (B too generous on 13 rows that the key calls missing or can't tell, D too strict on 34 that the key calls partly), and only the reviewer reading the 13 rows in the local files can say how many of them are the key's mistake.
3. **What it means for the redesign.** Logistics should not be left to the model's "can't tell": plain code should compare it with the facts of the CV (as the language rule already does), which on these answers would take B from 8 to 12 of 12 verdicts at the key's level and from 76.8% to 82.5% status agreement (section 4, post hoc); the remaining gap is the partly-against-missing and the generous "partly", which is where a smaller task for the model and a rule after it must be tried, and B's evidence bar stays under 90% (86.4%) until the 13 "key?" rows are settled.

## 6. Numbers that docs/v2/MATCH-2-OPTIONS.md uses

### 6a. Do the lines the model cited hit the lines the key names?

For each key row with evidence (met or partly), does at least one line the model cited (after the check) appear among the lines the key names? This is what a model that only finds lines would have to do. Saved answers only.

| Model | Key rows with evidence | The model cited a line | ...and one of them is a line the key names | Key rows with evidence where the model cited no line | Lines cited per row that cites (average) | Of those lines, named by the key |
|---|---|---|---|---|---|---|
| B | 98 | 84 (85.7%) | 71 (72.4%) | 14 | 1.61 | 76 of 156 (48.7%) |
| D | 83 | 38 (45.8%) | 34 (41.0%) | 45 | 1.26 | 34 of 53 (64.2%) |

### 6b. A plain rule for met against partly, tried on the saved answers

The rows where the key says met or partly and the model cited at least one line. Against the model's own met or partly, a rule of code that looks only at the cited lines: "met when at least N valid lines are cited, partly otherwise" (the lines the model cited, after the check). Saved answers only; no rule is chosen here.

| Model | Rows | The model's own met or partly agrees with the key | Rule N=1 (all met) | Rule N=2 | Rule N=3 |
|---|---|---|---|---|---|
| B | 84 | 75 (89.3%) | 33 (39.3%) | 34 (40.5%) | 50 (59.5%) |
| D | 38 | 32 (84.2%) | 24 (63.2%) | 19 (50.0%) | 15 (39.5%) |

### 6c. Tokens and dollars of one call, as Day 0C measured them

Prices in DAY0C-PLAN (dollars per million tokens, input / output): B 2 / 10, D 0.33 / 0.71. Average of the saved calls of the run. One pair in the product = one ad reading + one matching (the CV is read once per CV).

| Model | Call | Calls | Input tokens (avg) | Output tokens (avg) | Dollars (avg) |
|---|---|---|---|---|---|
| B | CV reading | 3 | 2447 | 1089 | USD 0.0158 |
| B | ad reading | 12 | 3026 | 1632 | USD 0.0224 |
| B | matching | 12 | 3023 | 1807 | USD 0.0241 |
| B | **one pair (ad reading + matching)** | | 6049 | 3440 | **USD 0.0465** |
| D | CV reading | 3 | 1136 | 481 | USD 0.0007 |
| D | ad reading | 12 | 1726 | 1038 | USD 0.0013 |
| D | matching | 12 | 1752 | 1136 | USD 0.0014 |
| D | **one pair (ad reading + matching)** | | 3478 | 2173 | **USD 0.0027** |

