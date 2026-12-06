# Why matching fails (CR-47, part A)

Read from the saved answers only: no AI call, no new run. The keys are the ones in force (amended once, docs/v2/KEYS-AMENDMENT.md); the keys and the bars are not changed here.

**Words are not quoted.** The reviewer asked for short quotes beside the 10 largest disagreements. The rules of this repository forbid copying ad, CV or key text into any file, so each row is named by pair and requirement id, with its group, type and the two statuses. The words are in the owner's local files under those names (the pair key `fixtures/answer-keys/v2/pairs/<pair>.key.txt` and the ad key of the pair's ad).

How a disagreement is given a cause (first that fits): the check refused the model's citation; the model said "can't tell" for a requirement that is not a quality; the two are met and partly; anything else. A key requirement that no requirement of the model's ad reading fits is "not lined up": the bar leaves it out, and it is counted apart.

How the largest are ranked: met against missing is 2 apart, met against partly or partly against missing is 1; a status that is not on that scale (can't tell, refused by the check) is 2 from met and from missing and 1 from partly. Ties go to a must before a nice before a task, then to the pair and requirement number.

## qwen/qwen3.8-27b, Day 0B

Model: qwen/qwen3.8-27b. Source: Day 0B, the second prompts (docs/v2/DAY0B-QWEN-RESULTS.md).

- Pairs with a matching answer: 12.
- Key requirements in those pairs: 177. Lined up with a requirement of the AI's reading: 161. Not lined up: 16.
- Of the 161 lined up (the bar's "compared"): 51 agree with the key (31.7%), 110 disagree.

### Key status against model status, all types

| Key \ model | met | partly | missing | can't tell | refused by the check | no fitting requirement | all |
|---|---|---|---|---|---|---|---|
| met | 9 | 2 | 0 | 21 | 0 | 2 | 34 |
| partly | 1 | 6 | 7 | 38 | 0 | 9 | 61 |
| missing | 0 | 1 | 12 | 38 | 0 | 3 | 54 |
| can't tell | 0 | 2 | 0 | 24 | 0 | 2 | 28 |

### The same for each type

**tool** (19 key requirements, 19 lined up, 5 agree: 26.3%)

| Key \ model | met | partly | missing | can't tell | refused by the check | no fitting requirement | all |
|---|---|---|---|---|---|---|---|
| met | 1 | 0 | 0 | 5 | 0 | 0 | 6 |
| partly | 0 | 1 | 0 | 5 | 0 | 0 | 6 |
| missing | 0 | 0 | 3 | 4 | 0 | 0 | 7 |
| can't tell | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

**experience** (84 key requirements, 72 lined up, 12 agree: 16.7%)

| Key \ model | met | partly | missing | can't tell | refused by the check | no fitting requirement | all |
|---|---|---|---|---|---|---|---|
| met | 1 | 1 | 0 | 4 | 0 | 2 | 8 |
| partly | 0 | 4 | 6 | 23 | 0 | 8 | 41 |
| missing | 0 | 0 | 7 | 26 | 0 | 2 | 35 |
| can't tell | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

**education** (8 key requirements, 8 lined up, 2 agree: 25.0%)

| Key \ model | met | partly | missing | can't tell | refused by the check | no fitting requirement | all |
|---|---|---|---|---|---|---|---|
| met | 1 | 0 | 0 | 5 | 0 | 0 | 6 |
| partly | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| missing | 0 | 0 | 1 | 1 | 0 | 0 | 2 |
| can't tell | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

**quality** (40 key requirements, 37 lined up, 25 agree: 67.6%)

| Key \ model | met | partly | missing | can't tell | refused by the check | no fitting requirement | all |
|---|---|---|---|---|---|---|---|
| met | 2 | 1 | 0 | 2 | 0 | 0 | 5 |
| partly | 1 | 1 | 0 | 6 | 0 | 1 | 9 |
| missing | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| can't tell | 0 | 2 | 0 | 22 | 0 | 2 | 26 |

**language** (13 key requirements, 13 lined up, 5 agree: 38.5%)

| Key \ model | met | partly | missing | can't tell | refused by the check | no fitting requirement | all |
|---|---|---|---|---|---|---|---|
| met | 4 | 0 | 0 | 4 | 0 | 0 | 8 |
| partly | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| missing | 0 | 1 | 1 | 3 | 0 | 0 | 5 |
| can't tell | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

**logistics** (13 key requirements, 12 lined up, 2 agree: 16.7%)

| Key \ model | met | partly | missing | can't tell | refused by the check | no fitting requirement | all |
|---|---|---|---|---|---|---|---|
| met | 0 | 0 | 0 | 1 | 0 | 0 | 1 |
| partly | 0 | 0 | 1 | 4 | 0 | 0 | 5 |
| missing | 0 | 0 | 0 | 4 | 0 | 1 | 5 |
| can't tell | 0 | 0 | 0 | 2 | 0 | 0 | 2 |

### Where the disagreements come from

| Cause | Count | Share of the 110 disagreements |
|---|---|---|
| the matching answer has no result under this requirement's id (the check fills in "can't tell") | 94 | 85.5% |
| "can't tell" given for a requirement that is not a quality | 2 | 1.8% |
| met against partly (either way) | 3 | 2.7% |
| a cited line that does not hold the evidence (the check refused it) | 0 | 0.0% |
| other | 11 | 10.0% |
| the AI's requirement did not line up with the key's (our scoring, not the AI's judgement; not counted in the status bar) | 16 | not part of the 110 |

Of the 94 with no result under their id, 94 are answered in the model's own words: its `requirement` field holds the whole requirement line ("R3: [must, tool] ...") and not only the id "R3", so the check, which looks for the id, finds nothing and fills in "can't tell". The model did judge them; its statuses are in the saved answer.

What "other" holds (key → model): partly → missing: 7; can't tell → partly: 2; missing → partly: 1; partly → can't tell: 1.

Side note: 2 of the 110 disagreements sit on a lined-up pair of requirements whose quotes are only partly alike (similarity under 1), so some of them may be a wrong line-up and not a wrong judgement.

### The 10 largest disagreements

| # | Pair | Requirement | Group | Type | Key | Model | Model before the check | Cause |
|---|---|---|---|---|---|---|---|---|
| 1 | P01 | r1 | must | experience | missing | can't tell | no result | the matching answer has no result |
| 2 | P01 | r4 | must | experience | missing | can't tell | no result | the matching answer has no result |
| 3 | P01 | r5 | must | experience | missing | can't tell | no result | the matching answer has no result |
| 4 | P01 | r9 | must | logistics | missing | can't tell | no result | the matching answer has no result |
| 5 | P02 | r3 | must | experience | met | can't tell | no result | the matching answer has no result |
| 6 | P02 | r6 | must | experience | missing | can't tell | no result | the matching answer has no result |
| 7 | P02 | r13 | must | logistics | missing | can't tell | no result | the matching answer has no result |
| 8 | P03 | r1 | must | education | met | can't tell | no result | the matching answer has no result |
| 9 | P03 | r3 | must | tool | missing | can't tell | no result | the matching answer has no result |
| 10 | P03 | r5 | must | language | met | can't tell | no result | the matching answer has no result |

### The 10 largest, leaving out the rows with no result (the model's own judgement)

| # | Pair | Requirement | Group | Type | Key | Model | Model before the check | Cause |
|---|---|---|---|---|---|---|---|---|
| 1 | P10 | r7 | must | logistics | missing | can't tell | can't tell | "can't tell" given for a requirement that is not a quality |
| 2 | P04 | r1 | must | logistics | partly | can't tell | can't tell | "can't tell" given for a requirement that is not a quality |
| 3 | P04 | r5 | must | quality | partly | met | met | met against partly |
| 4 | P04 | r10 | must | language | missing | partly | partly | other |
| 5 | P05 | r1 | must | experience | partly | missing | missing | other |
| 6 | P05 | r3 | must | quality | can't tell | partly | partly | other |
| 7 | P05 | r4 | must | quality | can't tell | partly | partly | other |
| 8 | P05 | r5 | must | quality | met | partly | partly | met against partly |
| 9 | P05 | r8 | must | logistics | partly | missing | missing | other |
| 10 | P10 | r2 | must | experience | partly | missing | missing | other |

## openai/gpt-oss-120b, Day 0

Model: openai/gpt-oss-120b. Source: Day 0, the first prompts (docs/v2/DAY0-RESULTS.md, model B).

- Pairs with a matching answer: 10 (no matching to read for P08, P11: its ad reading did not answer).
- Key requirements in those pairs: 146. Lined up with a requirement of the AI's reading: 135. Not lined up: 11.
- Of the 135 lined up (the bar's "compared"): 66 agree with the key (48.9%), 69 disagree.

### Key status against model status, all types

| Key \ model | met | partly | missing | can't tell | refused by the check | no fitting requirement | all |
|---|---|---|---|---|---|---|---|
| met | 14 | 5 | 1 | 1 | 4 | 1 | 26 |
| partly | 2 | 13 | 15 | 17 | 1 | 4 | 52 |
| missing | 0 | 2 | 23 | 16 | 1 | 5 | 47 |
| can't tell | 0 | 3 | 1 | 16 | 0 | 1 | 21 |

### The same for each type

**tool** (13 key requirements, 13 lined up, 10 agree: 76.9%)

| Key \ model | met | partly | missing | can't tell | refused by the check | no fitting requirement | all |
|---|---|---|---|---|---|---|---|
| met | 3 | 0 | 1 | 0 | 0 | 0 | 4 |
| partly | 1 | 2 | 0 | 0 | 1 | 0 | 4 |
| missing | 0 | 0 | 5 | 0 | 0 | 0 | 5 |
| can't tell | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

**experience** (74 key requirements, 70 lined up, 26 agree: 37.1%)

| Key \ model | met | partly | missing | can't tell | refused by the check | no fitting requirement | all |
|---|---|---|---|---|---|---|---|
| met | 3 | 2 | 0 | 0 | 1 | 0 | 6 |
| partly | 1 | 9 | 13 | 11 | 0 | 2 | 36 |
| missing | 0 | 1 | 14 | 15 | 0 | 2 | 32 |
| can't tell | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

**education** (6 key requirements, 6 lined up, 5 agree: 83.3%)

| Key \ model | met | partly | missing | can't tell | refused by the check | no fitting requirement | all |
|---|---|---|---|---|---|---|---|
| met | 3 | 0 | 0 | 1 | 0 | 0 | 4 |
| partly | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| missing | 0 | 0 | 2 | 0 | 0 | 0 | 2 |
| can't tell | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

**quality** (32 key requirements, 29 lined up, 17 agree: 58.6%)

| Key \ model | met | partly | missing | can't tell | refused by the check | no fitting requirement | all |
|---|---|---|---|---|---|---|---|
| met | 0 | 2 | 0 | 0 | 1 | 1 | 4 |
| partly | 0 | 2 | 1 | 4 | 0 | 1 | 8 |
| missing | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| can't tell | 0 | 3 | 1 | 15 | 0 | 1 | 20 |

**language** (11 key requirements, 11 lined up, 7 agree: 63.6%)

| Key \ model | met | partly | missing | can't tell | refused by the check | no fitting requirement | all |
|---|---|---|---|---|---|---|---|
| met | 5 | 0 | 0 | 0 | 2 | 0 | 7 |
| partly | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| missing | 0 | 1 | 2 | 0 | 1 | 0 | 4 |
| can't tell | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

**logistics** (10 key requirements, 6 lined up, 1 agree: 16.7%)

| Key \ model | met | partly | missing | can't tell | refused by the check | no fitting requirement | all |
|---|---|---|---|---|---|---|---|
| met | 0 | 1 | 0 | 0 | 0 | 0 | 1 |
| partly | 0 | 0 | 1 | 2 | 0 | 1 | 4 |
| missing | 0 | 0 | 0 | 1 | 0 | 3 | 4 |
| can't tell | 0 | 0 | 0 | 1 | 0 | 0 | 1 |

### Where the disagreements come from

| Cause | Count | Share of the 69 disagreements |
|---|---|---|
| the matching answer has no result under this requirement's id (the check fills in "can't tell") | 0 | 0.0% |
| "can't tell" given for a requirement that is not a quality | 30 | 43.5% |
| met against partly (either way) | 7 | 10.1% |
| a cited line that does not hold the evidence (the check refused it) | 6 | 8.7% |
| other | 26 | 37.7% |
| the AI's requirement did not line up with the key's (our scoring, not the AI's judgement; not counted in the status bar) | 11 | not part of the 69 |

What "other" holds (key → model): partly → missing: 15; partly → can't tell: 4; can't tell → partly: 3; missing → partly: 2; met → missing: 1; can't tell → missing: 1.

Side note: 3 of the 69 disagreements sit on a lined-up pair of requirements whose quotes are only partly alike (similarity under 1), so some of them may be a wrong line-up and not a wrong judgement.

### The 10 largest disagreements

| # | Pair | Requirement | Group | Type | Key | Model | Model before the check | Cause |
|---|---|---|---|---|---|---|---|---|
| 1 | P01 | r1 | must | experience | missing | can't tell | can't tell | "can't tell" given for a requirement that is not a quality |
| 2 | P01 | r4 | must | experience | missing | can't tell | can't tell | "can't tell" given for a requirement that is not a quality |
| 3 | P01 | r5 | must | experience | missing | can't tell | can't tell | "can't tell" given for a requirement that is not a quality |
| 4 | P02 | r6 | must | experience | missing | can't tell | can't tell | "can't tell" given for a requirement that is not a quality |
| 5 | P04 | r10 | must | language | missing | refused by the check | partly | a cited line that does not hold the evidence |
| 6 | P04 | r11 | must | language | met | refused by the check | partly | a cited line that does not hold the evidence |
| 7 | P05 | r5 | must | quality | met | refused by the check | met | a cited line that does not hold the evidence |
| 8 | P06 | r1 | must | education | met | can't tell | can't tell | "can't tell" given for a requirement that is not a quality |
| 9 | P10 | r6 | must | quality | can't tell | missing | missing | other |
| 10 | P10 | r7 | must | logistics | missing | can't tell | can't tell | "can't tell" given for a requirement that is not a quality |
