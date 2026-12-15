# CR-96 report (2026-12-15): skill names that match. No paid call. Not merged.

Branch cr-90-interview-prep. All switches stay off.

## Result: 32 of 50. The bar is 45: not met.

| How it is counted | Score |
|---|---|
| Before (29), with only capitals and spaces ignored | 29 of 50 |
| **Now, as the app counts it** | **32 of 50** |
| CR-88's test-only rule (not what the app does) | 39 of 50 |

39 is higher because it counted a tool as its kind of work. The app does not, so 32 is the number a visitor's counts rest on.

The answers are the saved CR-87 ones that CR-88 scored again (CR-88 asked for no new names). **32 is not a blind score:** the rules were written after the misses were known.

## What was built

- **One file, lib/v2/market/skillMap.ts:** other names and abbreviations; spelling, plural and punctuation; two rules that read the requirement. Each entry has a test.
- The counting now also joins two spellings of a skill that is not on the list.
- The list the AI is shown is unchanged, so its instruction is unchanged.

## Which rule came from which miss

| Rule | Came from | Fixed |
|---|---|---|
| A degree the AI gave no name is "University degree" (or "Master's degree") | s2-03:R4, s2-08:R13 | 2 |
| A language requirement is named after the language it is about | s2-08:R14 | 1 |
| Synonyms, abbreviations, spelling, plural | the round's examples and common usage, no miss | 0 |

No rule is written for one label.

## Still missed (18)

| Why | Rows |
|---|---|
| The AI chose a different skill | s2-10:R7, s2-11:R14, s2-06:R11, s2-09:R18, s2-13:R13, s2-04:R22, s2-04:R23, s2-10:R9 |
| The AI gave no name | s2-01:R4, s2-01:R6 |
| A tool or a part, where the label is the kind or the whole | s2-07:R14, s2-08:R21 |
| A product's part, where the label is the product | s2-09:R19, s2-09:R20, s2-09:R21 |
| The same thing in longer words; no general rule joins them safely | s2-10:R10, s2-07:R16 |
| The label seems to be for the row beside it | s2-08:R15 |

The names themselves are in private/cr96-misses.md.

## What this means

Code cannot reach 45 without rules written for single labels. Going further means changing the AI's instruction (new words to approve, a paid run, and fresh rows to label), or switching the Market view on knowing about a third of names may be counted apart or wrongly.

## Note

"PM" is read as product management, as the round asks. It can also mean project management.

## Checks

Tests first (tests/market/skillMap.test.ts). Nine rules broken on purpose: all red, files restored. Verify and browser tests: see HANDOFF, Gates.
