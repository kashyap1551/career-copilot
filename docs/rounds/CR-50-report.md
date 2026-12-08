# CR-50 report (2026-12-07): key review, language rule, OpenRouter, Day 0C

No AI call was made by Claude Code. Branch `cr-44-v2-day0`, not merged. Instructions hash (Day 0B's, used by Day 0C): **005a88c15d**.

## A. The key decisions, as recorded (docs/v2/KEYS-AMENDMENT.md, CR-50 section)
Made **after Qwen's answers were seen**; they apply to every model alike; gpt-oss, Haiku and Sonnet have not run on them.

| Row | Before | Now |
|---|---|---|
| P01 r4, P01 r15, P03 r14 | missing | **partly** (lines L8,L15 / L23 / L18; the line numbers are Qwen's, checked against the rule: reviewer to confirm) |
| P01 r5, r13, r14; P04 r10; P06 r4, r5; P07 r1; P08 r7; P09 r1 | missing | stays missing |
| P05 r3, r4 | can't tell | stays (qualities) |

Only the three rows changed; the old keys are in `fixtures/answer-keys/v2-before-cr50/` (local). **No pair's key level changes** (recomputed with the existing rule).

## B. The language rule (lib/v2/languageRule.ts; tests/v2/languageRule.test.ts, 25 tests)
- The four rows by structure (German C1 against "working towards B1"; German and English C1 against German "learning"; "sehr gute ... (mind. C1)" against B2; "native or near native" against B2): all give **missing**.
- Two languages in one requirement, one met and one below: missing. A CV with no level for the language keeps the model's status; a language not on the CV is missing.
- German words (fließend, verhandlungssicher, gute, Grundkenntnisse, Muttersprache) and LinkedIn's English scale ("professional working proficiency" is B2, "limited" B1, "full professional" C1, "native or bilingual" C2); "Fluent Spanish required" against "Spanish (B1)": missing. JLPT and HSK are left to the model.
- Two readings I had to choose (not in the round): a level belongs to the nearest group of languages ("Native German speaker with strong English" asks nothing of English), and "native or near native" counts as the lower, C1.
- **Break check:** the rule switched off turned 10 of 25 tests red; restored, 25 green.

## Qwen's post hoc rescore (docs/v2/MATCH-1-RESULTS.md, last section; the original table is unchanged)
| | Original | Amended keys only | Language rule only | Both |
|---|---|---|---|---|
| Status agrees (bar 75%) | 73.3% | 75.2% | 75.8% | 77.6% |
| Evidence agrees (bar 90%) | 77.6% | 79.5% | 80.1% | 82.0% |
| Verdict same level (bar 10 of 12) | 7 | 7 | 10 | 10 |
| Within one level (bar 12 of 12) | 9 | 9 | 11 | 11 |

The rule applied to 4 of 14 language requirements (P04 r10, P06 r4, P08 r7, P09 r1), all of which the key calls missing. **Qwen still does not meet every bar** (evidence 82.0%, one pair two levels off, tasks found 75.8%). The numbers are post hoc.

## C. OpenRouter (scripts/v2/openrouter.ts)
Every request body carries `provider: { zdr: true, data_collection: "deny" }`, added by a fetch wrapper (tests: the first call and the repair call; a request that fails is never repeated without it). Docs read 2026-12-07, https://openrouter.ai/docs/guides/routing/provider-selection: "Restrict routing to only ZDR (Zero Data Retention) endpoints." and "use only providers which do not collect user data". **The page does not say what a request no ZDR endpoint can serve gets back;** the code treats any failure alike. The wrapper lives in `scripts/` because the privacy inventory test forbids an external address and any `fetch` in `lib/`; `lib/v2/callModel.ts` is unchanged.

## D. Day 0C (docs/v2/DAY0C-PLAN.md committed before any call)
Cost estimate (dry run; prices as read by the reviewer, **may change**): **likely $0.77, at most $1.39**; cap $3, worst case incl. the repair call, checked before each call; a 402 stops cleanly with "Stopped: OpenRouter credits". Tests: 21 for the plan, letters, cap, 402 and the decision (all five break checks turned red).

## The reviewer's answers (2026-12-07), applied
1. Qwen through Groq: accepted. 2. The ids and prices of Haiku, Sonnet and gpt-oss-120b are confirmed by the reviewer. 3 and 4. A wrong reasoning setting or structured-output fault fails its first call at no cost: accepted. 5. **The stopping rule is now:** among the models with at least 70% status agreement and every verdict within one level, name the one with the highest status agreement (in DAY0C-PLAN.md section 4, `decide()` and its tests X2 to X6). 6. The CV lines of the three "partly" rows are confirmed. 7. The `sed -i` slip (a comment in `day0cMain.ts`) is noted.

## The owner's commands (each with `--dry` first)
- `npm run v2:day0c -- --dry`
- `V2_DAY0C_GO=yes EXPECT_INSTRUCTIONS_HASH=005a88c15d npm run v2:day0c` (needs `OPENROUTER_API_KEY` and `GROQ_API_KEY` in `.env.local`)
- After the results file is committed: `npm run v2:day0c -- --decide` (no call; names the letters and applies the rule)

## Gates
`npm run verify`: tsc OK, lint 0 errors 0 warnings, tests 288 files 3,745 passed 2 skipped, build OK. `npm run e2e`: see the end of this file.
