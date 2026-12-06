# Day 0 test: the plan (CR-44, written before any AI call)

Question (V2-PRD section 8): can a free model read product-type ads into must-haves, nice-to-haves and tasks, and judge them against a CV with valid citations? Two models, blind.

## The set
- **12 ads**: 3 kept from the first set (ad-01 and ad-05 are senior contrast cases, ad-08 is a sales ad) and 9 new ones (v2-01 to v2-09), at most one per company. 5 are in German. 7 are junior product-type roles (v2-01, 02, 03, 04, 07, 08, 09). How each was fetched: `fixtures/real-ads/SOURCES.md`. The ad texts are not in git.
- **3 CVs**: the owner's test CV (not in git), an invented analyst (the demo CV) and an invented developer (`fixtures/known-cases/sam-example-cv.txt`).
- **12 pairs**, 8 of them with the owner's CV, both senior ads included: P01 owner x ad-01, P02 owner x ad-05, P03 owner x v2-01, P04 owner x v2-02, P05 owner x v2-03, P06 owner x v2-04, P07 owner x v2-07, P08 owner x v2-09, P09 analyst x v2-05, P10 analyst x v2-01, P11 developer x v2-06, P12 developer x v2-08.
- ad-08 is read (ad-reading bars) but has no pair.

## The answer keys
Written by the AI builder, **not by a person**, before any call; the reviewer reads three of them. They are not in git (the ad keys describe real ads; the pair keys describe the owner's CV). Counts:
- Ad keys: 101 must-haves, 11 nice-to-haves, 66 tasks (178 requirements, 12 ads).
- Pair keys: 177 rows: 34 met, 60 partly, 54 missing, 29 can't tell.
- Pair key verdicts: 9 Long shot, 1 Stretch, 1 Good, 1 Strong. Most are Long shot because of a language or place blocker. This makes "same level" easy to meet by guessing Long shot, so the report also shows the verdict row by row.

## The bars (V2-PRD section 5), fixed now
| Bar | Target |
|---|---|
| Key requirements found | at least 90% |
| Invented requirements (quote not in the ad) | at most 2% |
| Must or nice right | at least 90% |
| Tasks found | at least 80% |
| Matching: status agrees with the key | at least 75% |
| Matching: has evidence or none agrees | at least 90% |
| After the check, every met or partly cites a valid line | all pairs |
| Verdict: same level as the key | at least 80% of pairs |
| Verdict: within one level | all pairs |
| Verdict: never one with fewer than 3 judged requirements | 0 pairs |
| Budget | at most 15,000 tokens and 90 seconds a pair |

A model passes Day 0 only if it meets every bar. Splits (German, English, junior, senior) are shown, not scored.

## The method
- Per model: read each CV (3 calls), read each ad (12 calls), match each pair (12 calls): 27 calls. Settings: temperature 0, seed 20261206, no automatic retries (`maxRetries 0`), one repair try when the answer is not valid JSON.
- Code decides: quotes must be found in the ad or in the cited CV line, cited line ids must exist, the verdict is computed by `lib/v2/verdict.ts`. A refused citation becomes "couldn't confirm".
- **Blind**: the models are called A and B in every file. The mapping is written only to `local-data/v2-day0/blind.json` (not in git) by a coin flip in code. Nobody reads it until the results file is committed.
- **Budget**: at most 320,000 tokens in all and 170,000 for each model. Before each call the script adds the call's worst case (input estimate plus the output limit) and stops, saving what it has, if that would pass either cap. Free plan: 8,000 tokens a minute; the script waits by Groq's headers.
- **One run.** After a 429 that names a wait, the script waits that long and tries that one call once more (CLAUDE.md names this exception). Nothing else retries. A rerun is for a named fault in our code only; saved answers are reused, never asked again.
- The owner types the run. The script needs `V2_DAY0_GO=yes` and the prompts' hash (printed by `--dry`, `fddb66ae19` at the time of writing).

## After the run
`docs/v2/DAY0-RESULTS.md` is committed first. Only then is `blind.json` read, one line added naming which model was A, and the verdict of the Day 0 test given. If no model meets every bar: stop and propose two fixes.
