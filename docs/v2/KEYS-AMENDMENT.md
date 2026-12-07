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

---

# CR-50 (2026-12-07): the reviewer's decisions on the 14 "key?" rows

**Made after Qwen's answers were seen** (the 14 rows are the ones docs/v2/MATCH-ERRORS.md marks "key?": the model found evidence on a line the key did not name). They apply to every model alike. gpt-oss-120b, Claude Haiku 5.5 and Claude Sonnet 5.5 have not run on them. The key files are local (git ignores them); this is the committed record, by pair and requirement id only, with no word of any CV or ad.

**The rule used (the reviewer's):**
- **partly** means the CV shows the same kind of work at a smaller scale or in another domain.
- **missing** means the CV shows no work of that kind.
- A word in a skills list alone is not evidence of work.
- Qualities stay "can't tell".
- Languages are judged by level (lib/v2/languageRule.ts, CR-50 part B).

| Row | Key before | Key now | Decision |
|---|---|---|---|
| P01 r4 | missing | **partly L8,L15** | user-facing tools that make a complex task simple, in another domain |
| P01 r15 | missing | **partly L23** | writing that explains product trade-offs, to another audience |
| P03 r14 | missing | **partly L18** | a tool that turns review counts and price history into insight |
| P01 r5, P01 r14 | missing | missing | no work with designers, engineers or operations teams |
| P01 r13 | missing | missing | a skills-list word only |
| P04 r10, P06 r4, P08 r7, P09 r1 | missing | missing | the language is below the level asked |
| P05 r3, P05 r4 | can't tell | can't tell | qualities |
| P06 r5 | missing | missing | building a support bot is not running a support inbox |
| P07 r1 | missing | missing | a different field of study |

The CV lines of the three new "partly" rows (L8 and L15, L23, L18) are the lines Qwen cited, read against the rule by Claude Code and checked to fit it; the reviewer decided the rows, not the line numbers, so the line numbers are for the reviewer to confirm.

**Only the three rows in `fixtures/answer-keys/v2/pairs/` changed** (P01.key.txt and P03.key.txt). The keys as they were are kept on the owner's computer in `fixtures/answer-keys/v2-before-cr50/`, so the two versions can be scored again.

**The keys' verdict levels, recomputed with the existing rule (lib/v2/verdict.ts): no pair changes level.** P01 Long shot, P02 Long shot, P03 Stretch, P04 Long shot, P05 Long shot, P06 Long shot, P07 Stretch, P08 Long shot, P09 Long shot, P10 Long shot, P11 Long shot, P12 Strong, before and after.

**What the amended keys and the language rule do to Qwen's saved MATCH-1 answers** is in docs/v2/MATCH-1-RESULTS.md, last section ("Rescored with the CR-50 rule and keys (no new call, post hoc)").

## CR-53: the one rule for partly against missing (the reviewer's; the keys of SET-2 follow it)

Decided on 2026-12-07 after the reviewer read the 13 "key?" rows (docs/DECISIONS.md, CR-53). **No old key changes**: Day 0C's keys stay as they are, and the numbers of docs/v2/DAY0C-POSTHOC-CR53.md are scored against them.

| Type | met | partly | missing |
|---|---|---|---|
| Experience | the same work, at about the level asked | the same kind of work at a smaller scale or in another domain, shown by a project or job line | no work of that kind (building a tool for a job is not doing that job; an integration is not a partnership) |
| Tool | the tool itself, used in real work (a comparable tool when the ad says "or comparable") | another tool of the same kind, used in real work (a CRM for a CRM, a BI tool for a BI tool) | no tool of that kind, or a word in a skills list only |
| Education | a degree in the field, or in a field the ad names as related (pursuing when the ad says pursuing) | only when the ad itself accepts something close | a degree in an unrelated field |
| Quality | never: always can't tell, set by code | never | never |
| Language, logistics | the code rules (CR-50, CR-52) | | |

A word in a skills list is never evidence on its own.
