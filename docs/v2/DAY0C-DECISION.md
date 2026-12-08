# Day 0C: the letters named and the decision (CR-50)

Written by `npm run v2:day0c -- --decide` from the saved answers only (no AI call, no network), after docs/v2/DAY0C-RESULTS.md was committed. The rule is the one fixed in docs/v2/DAY0C-PLAN.md before any call.

| Letter | Model | Through | Dollars spent in the run | Status agrees | Verdict same level | Within one level | Every bar met |
|---|---|---|---|---|---|---|---|
| A | Qwen | groq | $0.00 | incomplete, not scored | - | - | - |
| B | Claude Sonnet 5.5 | openrouter | $0.61 | 76.8% (136 of 177) | 66.7% (8 of 12) | 10 of 12 pairs | no |
| C | Claude Haiku 5.5 | openrouter | $0.07 | incomplete, not scored | - | - | - |
| D | gpt-oss-120b | openrouter | $0.03 | 60.1% (92 of 153) | 75.0% (9 of 12) | 12 of 12 pairs | no |

## The decision

**No model is named.** No model meets every bar, and none has both at least 70% status agreement and every verdict within one level. No model is named. The next round redesigns matching, and no more runs of this kind are made.

Total spent: $0.71. Prices as read by the reviewer on 2026-12-07; they may change.
