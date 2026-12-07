# CR-51 report: Day 0C decided, why matching fails, options (no AI call)

**Decision, as `v2:day0c -- --decide` printed it.** No model is named: none meets every bar, and none has both 70% status agreement and every verdict within one level. A Qwen $0.00 (incomplete), B Claude Sonnet 5.5 $0.61 (76.8%, 10 of 12 within one level), C Claude Haiku 5.5 $0.07 (incomplete), D gpt-oss-120b $0.03 (60.1%, 12 of 12 within one level). $0.71 in all. Matching is redesigned; no more runs of this kind. Ad reading is settled with B (all four bars met). A and C are not asked again (C ran out of output limit on all six failed calls). Three DECISIONS lines added.

**Why matching fails** (docs/v2/MATCH-2-ANALYSIS.md, saved answers only):
| B, 41 wrong rows of 177 | Count | Share |
|---|---|---|
| key? (model finds evidence, key says missing or can't tell) | 13 | 31.7% |
| logistics answered "can't tell" | 10 | 24.4% |
| partly against missing | 9 | 22.0% |
| met against partly | 7 | 17.1% |
| refused citation | 2 | 4.9% |

- **B's four wrong verdicts** (P02, P07, P10, P11): in each, one logistics row (key missing or partly, model "can't tell") alone moves the verdict back to the key's level. If logistics matched the key: verdicts at the key's level 12 of 12 (now 8), status 82.5% (now 76.8%), evidence 86.4% (now 83.6%, bar 90%).
- **Evidence bar** (B 148 of 177): 13 misses are "key?", 9 partly against missing, 5 logistics, 2 refused. D's 52 misses: 34 are partly against missing.
- **Whose fault:** logistics is our rule (the prompt and the can't-tell rule say "can't tell" when the CV is silent, and B obeyed). The "key?" rows may be the key's mistakes; only the reviewer can say, by reading the 13 rows locally.

**Options** (docs/v2/MATCH-2-OPTIONS.md; costs per pair are estimates, today B $0.0465, D $0.0027):
1. Finder plus code rules: about $0.04 to $0.05 with B. Weak: B's own met-or-partly is right 89.3%; simple code rules on its lines reach 39 to 60%.
2. Smaller tasks: about $0.06 (3 groups) to $0.13 (one requirement per call) with B. Cannot be tested without a call.
3. Code takes the fact types (logistics next, as the language rule already does): model cost unchanged. Needs the reviewer's written rule for what a silent CV gives for each kind of logistics.
**My choice:** option 3 first, then option 2 for what the model still judges, after the reviewer reads the 13 "key?" rows. Not option 1. Keep B (17 times D's price per pair; the owner's call).

**The next test set needs from the owner:** 12 or more ads, at least 6 from outside Germany (at least 2 each US, UK, India), with real logistics; at least one CV that is not the owner's (one that states place and availability, one that does not); keys written before any model answer is seen; the reviewer's reading of the 13 "key?" rows and the logistics rule; the bars fixed in writing before the run.

**State:** commits c4cf355, 64b9724, 02c79c4, 78217eb, c6014f0 on `cr-44-v2-day0`; new code lib/v2/match2Analysis.ts with a test (break check: red when the guard was removed, equal after restore; the first break turned nothing red, so the test row was strengthened). `npm run verify` exit 0 (tsc, lint 0/0, 289 test files, build). Not merged. HANDOFF not updated (not asked).
