# SET-2 results (CR-52)

Written by `scripts/v2/set2.ts` (CR-52, plan: docs/v2/SET-2-PLAN.md): the set and keys of docs/v2/SET-2-PLAN.md, written by the reviewer before any model answer was seen, Day 0C's bars unchanged, the prompts of hash 8e039e2f62, one model (shown as B). After the model: the id read, the can't-tell rule, the language rule and the logistics rule (lib/v2/logisticsRule.ts, from the facts of the model's own readings). Money spent: $0.87 of the $3 cap. A run with a failed or never-asked call is Incomplete and is not scored. Rows are named by pair and requirement id; no word of an ad or a CV is copied here.

## Model B

Tokens used: 194484. Failed calls: 3.

**Incomplete: 3 of 39 calls failed. Not scored.**

No bars, no verdicts and no splits are shown: a run with calls missing says nothing about the model. The same command asks only what failed or is missing and keeps every answer.

### Calls that failed

| Call | What the service answered |
|---|---|
| cv owner | status 400 |
| cv cv-x | status 400 |
| cv cv-y | status 400 |

### Pairs

| Pair | Ran |
|---|---|
| S01 | not run (the CV reading owner did not answer) |
| S02 | not run (the CV reading cv-x did not answer) |
| S03 | not run (the CV reading owner did not answer) |
| S04 | not run (the CV reading cv-y did not answer) |
| S05 | not run (the CV reading owner did not answer) |
| S06 | not run (the CV reading cv-x did not answer) |
| S07 | not run (the CV reading owner did not answer) |
| S08 | not run (the CV reading cv-y did not answer) |
| S11 | not run (the CV reading owner did not answer) |
| S12 | not run (the CV reading cv-y did not answer) |
| S13 | not run (the CV reading owner did not answer) |
| S14 | not run (the CV reading cv-x did not answer) |
| S15 | not run (the CV reading owner did not answer) |
| S16 | not run (the CV reading cv-y did not answer) |
| S17 | not run (the CV reading owner did not answer) |
| S18 | not run (the CV reading cv-x did not answer) |
| S19 | not run (the CV reading owner did not answer) |
| S20 | not run (the CV reading cv-y did not answer) |
| S21 | not run (the CV reading owner did not answer) |
| S22 | not run (the CV reading cv-x did not answer) |
| S23 | not run (the CV reading owner did not answer) |
| S24 | not run (the CV reading cv-y did not answer) |
| S25 | not run (the CV reading owner did not answer) |
| S26 | not run (the CV reading cv-x did not answer) |

### Tokens and seconds, call by call

| Call | Tokens | Seconds | Repaired | Failed |
|---|---|---|---|---|
| cv owner | 0 | 0 |  | status 400 |
| cv cv-x | 0 | 0 |  | status 400 |
| cv cv-y | 0 | 0 |  | status 400 |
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
