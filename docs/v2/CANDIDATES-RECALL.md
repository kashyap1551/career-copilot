# Recall of the candidate step (CR-47, part C)

The step (lib/v2/candidates.ts, version 1) picks at most 6 CV lines for each requirement before the model. This file measures, on the saved CVs and the hand-written pair keys, what share of the key's **evidence lines** (the lines a key cites for a "met" or "partly") are among the candidates of that requirement. **The bar is at least 90%.** No AI call. Counts, ids and section names only: no ad or CV words.

**This is measured on the set the step was written and adjusted on (the same 12 pairs, with no held-out set), so it is the best the step can show on these, not a forecast.**

| Way of saying what the requirement is | Evidence lines | Found among the candidates | Share | Requirements with every line found | Bar (90%) |
|---|---|---|---|---|---|
| The key's own words and type (a perfect ad reading) | 116 | 73 | 62.9% | 56 of 95 | NOT met |
| qwen/qwen3.8-27b's ad reading (Day 0B), as saved | 104 | 68 | 65.4% | 51 of 84 | NOT met |
| openai/gpt-oss-120b's ad reading (Day 0B), as saved; pairs whose reading did not answer are left out | 88 | 60 | 68.2% | 49 of 74 | NOT met |

## By type, with the key's own words

| Type | limit 6 | limit 8 | limit 10 | limit 12 | limit 15 | limit 20 |
|---|---|---|---|---|---|---|
| tool | 13 of 15 | 14 of 15 | 14 of 15 | 14 of 15 | 14 of 15 | 14 of 15 |
| experience | 27 of 58 | 31 of 58 | 40 of 58 | 44 of 58 | 49 of 58 | 55 of 58 |
| education | 11 of 11 | 11 of 11 | 11 of 11 | 11 of 11 | 11 of 11 | 11 of 11 |
| language | 8 of 8 | 8 of 8 | 8 of 8 | 8 of 8 | 8 of 8 | 8 of 8 |
| logistics | 6 of 6 | 6 of 6 | 6 of 6 | 6 of 6 | 6 of 6 | 6 of 6 |
| quality | 8 of 18 | 8 of 18 | 8 of 18 | 8 of 18 | 8 of 18 | 8 of 18 |
| **all types** | 73 of 116 (62.9%) | 78 of 116 (67.2%) | 87 of 116 (75.0%) | 91 of 116 (78.4%) | 96 of 116 (82.8%) | 102 of 116 (87.9%) |
| **all but quality** (qualities are never counted in the verdict) | 65 of 98 (66.3%) | 70 of 98 (71.4%) | 79 of 98 (80.6%) | 83 of 98 (84.7%) | 88 of 98 (89.8%) | 94 of 98 (95.9%) |

The round's limit is 6 (the first column). The other columns are information only: what the same step would find if it were allowed more lines.

## The key's own words and type (a perfect ad reading)

Missed: 43 evidence lines, in 39 requirements.

- by the requirement's type: experience 31; quality 10; tool 2
- by the section the missed line is in: product work 28; skills 6; experience 5; writing 3; projects 1
- why each missed line was missed: no shared word, in a fitting section (crowded out by the limit of 6) 26; no shared word, and no fitting section 14; shares a word or skill, but ranked below the 6 chosen 3

| Pair.requirement | Type | Missed lines |
|---|---|---|
| P01.r6 | quality | L23 |
| P01.r8 | experience | L34 |
| P01.r12 | experience | L8 |
| P02.r3 | experience | L8 |
| P02.r4 | experience | L7, L14 |
| P02.r5 | experience | L16 |
| P02.r9 | quality | L37 |
| P02.r15 | experience | L9 |
| P02.r18 | experience | L14 |
| P03.r2 | experience | L14, L36 |
| P03.r4 | quality | L23 |
| P03.r12 | experience | L18 |
| P03.r13 | experience | L9 |
| P04.r4 | experience | L37 |
| P04.r5 | quality | L24 |
| P04.r8 | quality | L8 |
| P04.r13 | tool | L8 |
| P04.r15 | experience | L34 |
| P05.r1 | experience | L28 |
| P05.r2 | quality | L12 |
| P05.r5 | quality | L8 |
| P05.r11 | experience | L9 |
| P05.r12 | experience | L29 |
| P05.r13 | experience | L8, L9 |
| P06.r2 | quality | L7 |
| P06.r6 | experience | L36 |
| P06.r7 | experience | L9 |
| P06.r8 | experience | L29 |
| P06.r9 | experience | L29, L9 |
| P07.r3 | experience | L11 |
| P07.r7 | experience | L9 |
| P07.r8 | experience | L9 |
| P07.r9 | experience | L13 |
| P08.r3 | quality | L17 |
| P08.r4 | quality | L8 |
| P08.r11 | experience | L18 |
| P08.r12 | experience | L9 |
| P11.r11 | tool | L9 |
| P11.r12 | experience | L12 |

## qwen/qwen3.8-27b's ad reading (Day 0B), as saved

Missed: 36 evidence lines, in 33 requirements.

- by the requirement's type: experience 23; quality 11; tool 2
- by the section the missed line is in: product work 18; experience 6; skills 5; writing 4; profile 2; projects 1
- why each missed line was missed: no shared word, and no fitting section 19; no shared word, in a fitting section (crowded out by the limit of 6) 15; shares a word or skill, but ranked below the 6 chosen 2

| Pair.requirement | Type | Missed lines |
|---|---|---|
| P01.r6 | quality | L23 |
| P01.r12 | experience | L8 |
| P02.r3 | experience | L8 |
| P02.r5 | experience | L12 |
| P02.r9 | quality | L37 |
| P03.r2 | experience | L14, L36 |
| P03.r4 | quality | L23 |
| P03.r12 | experience | L18 |
| P03.r13 | experience | L9 |
| P04.r4 | experience | L37 |
| P04.r5 | quality | L24 |
| P04.r8 | quality | L8 |
| P04.r13 | tool | L8 |
| P04.r15 | experience | L34 |
| P05.r1 | experience | L28 |
| P05.r2 | quality | L12 |
| P05.r5 | quality | L8 |
| P05.r11 | experience | L9 |
| P05.r12 | experience | L29 |
| P05.r13 | experience | L8, L9 |
| P06.r2 | quality | L7 |
| P06.r6 | experience | L36 |
| P06.r7 | experience | L5 |
| P06.r8 | experience | L29 |
| P06.r9 | experience | L29, L9 |
| P07.r3 | experience | L11 |
| P07.r4 | quality | L24 |
| P08.r3 | quality | L17 |
| P08.r4 | quality | L8 |
| P08.r13 | experience | L5 |
| P11.r11 | tool | L9 |
| P11.r12 | experience | L12 |
| P11.r15 | experience | L8 |

## openai/gpt-oss-120b's ad reading (Day 0B), as saved; pairs whose reading did not answer are left out

Missed: 28 evidence lines, in 25 requirements.

- by the requirement's type: experience 18; quality 8; tool 2
- by the section the missed line is in: product work 13; skills 4; experience 4; writing 3; profile 3; projects 1
- why each missed line was missed: no shared word, and no fitting section 14; no shared word, in a fitting section (crowded out by the limit of 6) 12; shares a word or skill, but ranked below the 6 chosen 2

| Pair.requirement | Type | Missed lines |
|---|---|---|
| P01.r6 | quality | L23 |
| P01.r12 | experience | L8 |
| P02.r9 | quality | L37 |
| P03.r2 | experience | L14, L36 |
| P03.r4 | quality | L23 |
| P03.r12 | experience | L18 |
| P03.r13 | experience | L9 |
| P04.r4 | experience | L37 |
| P04.r5 | quality | L24 |
| P04.r8 | quality | L5, L8 |
| P04.r13 | tool | L8 |
| P04.r15 | experience | L34 |
| P06.r2 | quality | L7 |
| P06.r7 | experience | L5 |
| P06.r8 | experience | L29 |
| P06.r9 | experience | L29, L9 |
| P07.r3 | experience | L11 |
| P07.r7 | experience | L9 |
| P07.r8 | experience | L9 |
| P07.r9 | experience | L13 |
| P08.r3 | quality | L17 |
| P08.r13 | experience | L5 |
| P11.r11 | tool | L9 |
| P11.r12 | experience | L12 |
| P11.r15 | experience | L8 |
