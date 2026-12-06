# Answer keys amended to one rule (CR-45c, 2026-12-06)

The reviewer read three keys (P03, P07, P12) and found them sound; the disagreements sat where "partly" meets "can't tell". So the keys follow the same rule as the Day 0B matching prompt:

- **"Can't tell"** only for something a CV cannot show: qualities, interests, and availability that is not stated.
- **For a skill, tool, degree, language or experience,** "not on the CV" is "missing", and some of it is "partly".

The key files are local (`fixtures/answer-keys/` is ignored by git); this file is the committed record. No requirement or CV text is copied here: rows are named by pair and requirement id only.

## The steps, as done

1. **A script lists every key row that breaks the rule:** `npx tsx scripts/v2/keysCompare.ts --audit` (code in `lib/v2/keysRule.ts`, tests in `tests/v2/keysRule.test.ts`). It lists a "can't tell" on a tool, experience, education or language as a BREAK, and a "can't tell" on logistics as READ (allowed only if the CV does not state the fact). Qualities are allowed. Result on the 12 pair keys (177 rows, 29 of them "can't tell"): **1 break, 2 to read.**
2. **Each was re-decided by the rule alone,** reading the requirement and the CV's lines (not copied here), and without looking at any model's answer for it:

| Pair | Row | Type | Old | New | Why, by the rule |
|---|---|---|---|---|---|
| P06 | r9 | task, experience | can't tell | **partly L29,L9** | Type experience: a CV shows it or it does not, so "can't tell" is not allowed. Lines L29 and L9 show something related but smaller, so "partly" with those lines. |
| P08 | r9 | must, logistics | can't tell | can't tell (unchanged) | Availability: no line of the CV states it, so a CV cannot show it. |
| P12 | r3 | must, logistics | can't tell | can't tell (unchanged) | Availability: no line of the CV states it, so a CV cannot show it. |

The other 26 "can't tell" rows are requirements of type quality (traits, attitudes, interests): allowed by the rule and unchanged. After the amendment: 177 rows, 28 "can't tell" (26 qualities, 2 availability).

3. **This file is the committed list of changes.** The old keys are kept beside the new ones on the owner's computer (`fixtures/answer-keys/v2-before-amendment/`), so the two versions can be scored again.
4. **Day 0 scored against both versions** (saved answers only, no call; `npx tsx scripts/v2/keysCompare.ts --compare local-data/v2-day0 fixtures/answer-keys/v2-before-amendment`). **Day 0B is not scored:** the run was stopped (docs/v2/DAY0-RESULTS.md); the same command scores it against the new keys when it is finished, and the same script compares both versions.

## Day 0 against both key versions

Model B is `openai/gpt-oss-120b`, model A is `qwen/qwen3.8-27b` (most of its calls were refused, so its numbers measure the refusals).

| Bar | B, keys before | B, keys after | A, keys before | A, keys after |
|---|---|---|---|---|
| Ad reading: key requirements found | 75.3% (134 of 178) | 75.3% (134 of 178) | 38.2% (68 of 178) | 38.2% (68 of 178) |
| Matching: status agrees with the key | 48.9% (66 of 135) | 48.9% (66 of 135) | 22.9% (19 of 83) | 22.9% (19 of 83) |
| Matching: has evidence or none agrees | 68.1% (92 of 135) | **67.4% (91 of 135)** | 45.8% (38 of 83) | 45.8% (38 of 83) |
| Verdict: same level as the key | 4 of 12 | 4 of 12 | 0 of 12 | 0 of 12 |
| Verdict: beats always answering the most common key level | no (33.3% against 75.0%) | no (the same) | no | no |
| Every bar met | no | no | no | no |

**What this says:** the amendment moves exactly one number, by one case (model B's "has evidence or none agrees", 92 to 91 of 135): on P06 r9 the key now says "partly", with evidence. No key level of any of the 12 pairs changed (the key verdicts are the same before and after), no bar changed from met to not met or the reverse. So the disagreements between the models and the keys are the models', not the keys': the keys already followed the rule except in one row.
