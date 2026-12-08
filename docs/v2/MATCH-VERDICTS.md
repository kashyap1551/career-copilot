# Why the verdicts are too generous (CR-49, part B), qwen/qwen3.8-27b

Read from the saved answers only: no AI call. Statuses are those after the id read and the can't-tell rule (the MATCH-1 numbers). Rows are named by pair and requirement id; no word of an ad or a CV is quoted. The verdict rule is lib/v2/verdict.ts (Strong 85, Good 65, Stretch 40 of the judged must-haves; a missing language or logistics must is a blocker; qualities are never counted); nothing here decides anything.

**What the first table can and cannot show.** The key's verdict of a pair is not written by hand: it is lib/v2/verdict.ts run on the key's statuses (the scorer does it, and the Day 0 plan says the keys' levels were recomputed with the same code). So the statement that the verdict from the key's statuses gives the key's level is true by construction and cannot test the rule against an independent judgement; what it does show is that the scorer and this report use the rule the same way.

| Pair | Key's verdict | Verdict from the key's statuses | Model's verdict | Same level | Levels apart |
|---|---|---|---|---|---|
| P01 | Long shot | Long shot | Long shot | yes | 0 |
| P02 | Long shot | Long shot | Long shot | yes | 0 |
| P03 | Stretch | Stretch | Stretch | yes | 0 |
| P04 | Long shot | Long shot | Long shot | yes | 0 |
| P05 | Long shot | Long shot | Long shot | yes | 0 |
| P06 | Long shot | Long shot | Stretch | no | 1 |
| P07 | Stretch | Stretch | Good | no | 1 |
| P08 | Long shot | Long shot | Good | no | 2 |
| P09 | Long shot | Long shot | Good | no | 2 |
| P10 | Long shot | Long shot | Long shot | yes | 0 |
| P11 | Long shot | Long shot | Good | no | 2 |
| P12 | Strong | Strong | Strong | yes | 0 |

The verdict from the key's statuses gives the key's level in 12 of 12 pairs. The model's verdict is at the key's level in 7 of 12; it differs in 5 (P06, P07, P08, P09, P11), of which 5 are higher than the key's and 0 lower.

### P06

Key: Long shot. Model: Stretch.

| Count the rule used | The key's statuses | The model's |
|---|---|---|
| Must-haves (qualities left out) | 2 | 8 |
| Must-haves judged (met, partly or missing) | 2 | 8 |
| Must-haves met | 1 | 2 |
| Must-haves partly | 0 | 5 |
| Must-haves missing | 1 | 1 |
| Must-haves can't tell | 0 | 0 |
| Nice-to-haves judged | 0 | 0 |
| Nice-to-haves met | 0 | 0 |
| Judged in all | 7 | 8 |
| Half-points of the musts (met 2, partly 1) out of the most possible | 2 of 4 | 9 of 16 |
| Share of the judged must-haves | 50.0% | 56.3% |
| Blocker (a language or logistics must is missing) | yes | no |
| Level | Long shot | Stretch |
| The rule that decided | Long shot: a must-have of type language or logistics is missing (50.0% of the judged must-haves would be Stretch) | Stretch: 56.3% of the judged must-haves is at least 40 and under 65 |
| What the next level up needs | - | Good needs 65: 11 of 16 half-points, 2 more |

Rows whose status the model gave differently from the key (4); each set alone to the key's status:

| Row | Group | Type | Model | Key | Level alone would give | Moves the verdict |
|---|---|---|---|---|---|---|
| r4 | must | language | partly | missing | Stretch → Long shot | yes |
| r2 | must | quality | cant tell | partly | Stretch → Stretch | no |
| r5 | must | experience | partly | missing | Stretch → Stretch | no |
| r9 | must | experience | missing | partly | Stretch → Stretch | no |

1 of those rows move the verdict by themselves, 3 do not. All 4 set to the key's status together: Long shot.
Found by the key only (not in the model's reading; its status is the key's): r3 (must, quality, cant tell). In the model's reading only (its status is the model's): R9 (must, logistics, met).

### P07

Key: Stretch. Model: Good.

| Count the rule used | The key's statuses | The model's |
|---|---|---|
| Must-haves (qualities left out) | 4 | 4 |
| Must-haves judged (met, partly or missing) | 4 | 3 |
| Must-haves met | 2 | 2 |
| Must-haves partly | 1 | 1 |
| Must-haves missing | 1 | 0 |
| Must-haves can't tell | 0 | 1 |
| Nice-to-haves judged | 0 | 0 |
| Nice-to-haves met | 0 | 0 |
| Judged in all | 7 | 3 |
| Half-points of the musts (met 2, partly 1) out of the most possible | 5 of 8 | 5 of 6 |
| Share of the judged must-haves | 62.5% | 83.3% |
| Blocker (a language or logistics must is missing) | no | no |
| Level | Stretch | Good |
| The rule that decided | Stretch: 62.5% of the judged must-haves is at least 40 and under 65 | Good: 83.3% of the judged must-haves is at least 65 and under 85 |
| What the next level up needs | Good needs 65: 6 of 8 half-points, 1 more | Strong needs 85: 6 of 6 half-points, 1 more |

Rows whose status the model gave differently from the key (2); each set alone to the key's status:

| Row | Group | Type | Model | Key | Level alone would give | Moves the verdict |
|---|---|---|---|---|---|---|
| r1 | must | education | partly | missing | Good → Good | no |
| r6 | must | logistics | cant tell | partly | Good → Good | no |

0 of those rows move the verdict by themselves, 2 do not. All 2 set to the key's status together: Stretch.
Found by the key only (not in the model's reading; its status is the key's): r7 (task, experience, partly), r8 (task, experience, met), r9 (task, experience, partly). In the model's reading only (its status is the model's): R7 (must, logistics, met).

### P08

Key: Long shot. Model: Good.

| Count the rule used | The key's statuses | The model's |
|---|---|---|
| Must-haves (qualities left out) | 4 | 5 |
| Must-haves judged (met, partly or missing) | 3 | 3 |
| Must-haves met | 1 | 1 |
| Must-haves partly | 1 | 2 |
| Must-haves missing | 1 | 0 |
| Must-haves can't tell | 1 | 2 |
| Nice-to-haves judged | 0 | 0 |
| Nice-to-haves met | 0 | 0 |
| Judged in all | 7 | 6 |
| Half-points of the musts (met 2, partly 1) out of the most possible | 3 of 6 | 4 of 6 |
| Share of the judged must-haves | 50.0% | 66.7% |
| Blocker (a language or logistics must is missing) | yes | no |
| Level | Long shot | Good |
| The rule that decided | Long shot: a must-have of type language or logistics is missing (50.0% of the judged must-haves would be Stretch) | Good: 66.7% of the judged must-haves is at least 65 and under 85 |
| What the next level up needs | - | Strong needs 85: 6 of 6 half-points, 2 more |

Rows whose status the model gave differently from the key (2); each set alone to the key's status:

| Row | Group | Type | Model | Key | Level alone would give | Moves the verdict |
|---|---|---|---|---|---|---|
| r7 | must | language | partly | missing | Good → Long shot | yes |
| r3 | must | quality | cant tell | partly | Good → Good | no |

1 of those rows move the verdict by themselves, 1 do not. All 2 set to the key's status together: Long shot.
Found by the key only (not in the model's reading; its status is the key's): r2 (must, quality, cant tell), r11 (task, experience, partly), r12 (task, experience, partly). In the model's reading only (its status is the model's): R9 (must, logistics, cant tell), R11 (task, experience, unconfirmed), R12 (task, experience, met).

### P09

Key: Long shot. Model: Good.

| Count the rule used | The key's statuses | The model's |
|---|---|---|
| Must-haves (qualities left out) | 4 | 4 |
| Must-haves judged (met, partly or missing) | 4 | 3 |
| Must-haves met | 1 | 1 |
| Must-haves partly | 1 | 2 |
| Must-haves missing | 2 | 0 |
| Must-haves can't tell | 0 | 1 |
| Nice-to-haves judged | 1 | 1 |
| Nice-to-haves met | 1 | 1 |
| Judged in all | 11 | 10 |
| Half-points of the musts (met 2, partly 1) out of the most possible | 3 of 8 | 4 of 6 |
| Share of the judged must-haves | 37.5% | 66.7% |
| Blocker (a language or logistics must is missing) | yes | no |
| Level | Long shot | Good |
| The rule that decided | Long shot: a must-have of type language or logistics is missing (37.5% of the judged must-haves would be Long shot) | Good: 66.7% of the judged must-haves is at least 65 and under 85 |
| What the next level up needs | - | Strong needs 85: 6 of 6 half-points, 2 more |

Rows whose status the model gave differently from the key (3); each set alone to the key's status:

| Row | Group | Type | Model | Key | Level alone would give | Moves the verdict |
|---|---|---|---|---|---|---|
| r1 | must | language | partly | missing | Good → Long shot | yes |
| r6 | must | logistics | cant tell | missing | Good → Long shot | yes |
| r13 | task | tool | missing | partly | Good → Good | no |

2 of those rows move the verdict by themselves, 1 do not. All 3 set to the key's status together: Long shot.
Found by the key only (not in the model's reading; its status is the key's): none.

### P11

Key: Long shot. Model: Good.

| Count the rule used | The key's statuses | The model's |
|---|---|---|
| Must-haves (qualities left out) | 6 | 6 |
| Must-haves judged (met, partly or missing) | 6 | 6 |
| Must-haves met | 3 | 4 |
| Must-haves partly | 1 | 1 |
| Must-haves missing | 2 | 1 |
| Must-haves can't tell | 0 | 0 |
| Nice-to-haves judged | 4 | 3 |
| Nice-to-haves met | 2 | 2 |
| Judged in all | 15 | 14 |
| Half-points of the musts (met 2, partly 1) out of the most possible | 7 of 12 | 9 of 12 |
| Share of the judged must-haves | 58.3% | 75.0% |
| Blocker (a language or logistics must is missing) | yes | no |
| Level | Long shot | Good |
| The rule that decided | Long shot: a must-have of type language or logistics is missing (58.3% of the judged must-haves would be Stretch) | Good: 75.0% of the judged must-haves is at least 65 and under 85 |
| What the next level up needs | - | Strong needs 85: 11 of 12 half-points, 2 more |

Rows whose status the model gave differently from the key (1); each set alone to the key's status:

| Row | Group | Type | Model | Key | Level alone would give | Moves the verdict |
|---|---|---|---|---|---|---|
| r6 | must | quality | missing | cant tell | Good → Good | no |

0 of those rows move the verdict by themselves, 1 do not. All 1 set to the key's status together: Good.
Found by the key only (not in the model's reading; its status is the key's): r9 (must, logistics, missing). In the model's reading only (its status is the model's): R2 (must, logistics, met), R10 (must, quality, cant tell), R16 (task, quality, missing), R18 (task, experience, missing), R20 (task, quality, missing).
