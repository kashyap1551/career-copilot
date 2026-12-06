# Day 0B results (CR-45b)

Written by `scripts/v2/day0b.ts --model qwen/qwen3.8-27b` (docs/v2/DAY0B-PLAN.md, CR-45c amendment): the same set, keys, prompts and bars as Day 0B for gpt-oss-120b, one model: Model A of Day 0, which was `qwen/qwen3.8-27b`.

## Model A (qwen/qwen3.8-27b)

Tokens used: 19306. Failed calls: 11.

**Incomplete: 11 of 19 calls failed. Not scored.**

8 more calls were never asked (a matching is asked only when its ad was read).

No bars, no verdicts and no splits are shown: a run with calls missing says nothing about the model. The same command asks only what failed or is missing and keeps every answer.

### Calls that failed

| Call | What the service answered |
|---|---|
| cv dev | status 429, type tokens, code rate_limit_exceeded, the output limit was named |
| ad ad-05 | status 429, type tokens, code rate_limit_exceeded, the output limit was named |
| ad v2-01 | status 429, type tokens, code rate_limit_exceeded, the output limit was named |
| ad v2-03 | status 429, type tokens, code rate_limit_exceeded, the output limit was named |
| ad v2-04 | status 429, type tokens, code rate_limit_exceeded, the output limit was named |
| ad v2-07 | status 429, type tokens, code rate_limit_exceeded, the output limit was named |
| ad v2-08 | status 429, type tokens, code rate_limit_exceeded, the output limit was named |
| ad v2-09 | status 429, type tokens, code rate_limit_exceeded, the output limit was named |
| match P04 | status 429, type tokens, code rate_limit_exceeded, the output limit was named |
| match P09 | status 429, type tokens, code rate_limit_exceeded, the output limit was named |
| match P11 | status 429, type tokens, code rate_limit_exceeded, the output limit was named |

### Pairs

| Pair | Ran |
|---|---|
| P01 | yes |
| P02 | not run (the ad reading ad-05 did not answer) |
| P03 | not run (the ad reading v2-01 did not answer) |
| P04 | not run (the matching P04 did not answer) |
| P05 | not run (the ad reading v2-03 did not answer) |
| P06 | not run (the ad reading v2-04 did not answer) |
| P07 | not run (the ad reading v2-07 did not answer) |
| P08 | not run (the ad reading v2-09 did not answer) |
| P09 | not run (the matching P09 did not answer) |
| P10 | not run (the ad reading v2-01 did not answer) |
| P11 | not run (the CV reading dev did not answer) |
| P12 | not run (the CV reading dev did not answer) |

### Tokens and seconds, call by call

| Call | Tokens | Seconds | Repaired | Failed |
|---|---|---|---|---|
| cv owner | 2560 | 2.6 |  |  |
| cv analyst | 842 | 1.8 |  |  |
| cv dev | 0 | 0 |  | status 429, type tokens, code rate_limit_exceeded, the output limit was named |
| ad ad-01 | 2500 | 1.9 |  |  |
| ad ad-05 | 0 | 0 |  | status 429, type tokens, code rate_limit_exceeded, the output limit was named |
| ad ad-08 | 2255 | 1.6 |  |  |
| ad v2-01 | 0 | 0 |  | status 429, type tokens, code rate_limit_exceeded, the output limit was named |
| ad v2-02 | 2729 | 3 |  |  |
| ad v2-03 | 0 | 0 |  | status 429, type tokens, code rate_limit_exceeded, the output limit was named |
| ad v2-04 | 0 | 0 |  | status 429, type tokens, code rate_limit_exceeded, the output limit was named |
| ad v2-05 | 2199 | 1.4 |  |  |
| ad v2-06 | 2628 | 2.4 |  |  |
| ad v2-07 | 0 | 0 |  | status 429, type tokens, code rate_limit_exceeded, the output limit was named |
| ad v2-08 | 0 | 0 |  | status 429, type tokens, code rate_limit_exceeded, the output limit was named |
| ad v2-09 | 0 | 0 |  | status 429, type tokens, code rate_limit_exceeded, the output limit was named |
| match P01 | 3593 | 3.4 |  |  |
| match P04 | 0 | 0 |  | status 429, type tokens, code rate_limit_exceeded, the output limit was named |
| match P09 | 0 | 0 |  | status 429, type tokens, code rate_limit_exceeded, the output limit was named |
| match P11 | 0 | 0 |  | status 429, type tokens, code rate_limit_exceeded, the output limit was named |
