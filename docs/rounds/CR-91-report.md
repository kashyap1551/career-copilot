# CR-91 report (2026-12-14): hints that only say what the line says. Phases A and B done ($0.102). Not merged.

Branch cr-90-interview-prep. The rating of CR-90 is recorded as the reviewer's (an AI model, not the owner): I2 met, I3 not met.

## What changed

- A point with no passing hint is now left out whole, line and all, and counted on screen.
- A hint passes only if it uses the words of its CV line, plus asking words such as "describe". Words about people, teams, users, choices or "solo" may also come from the requirement.
- Beyond the line there is one shape: "If asked how the order was decided, say how you would decide".
- The AI instruction says the same and quotes the reviewer's 8 cases (DRAFT, hash 50e3b54e29). The demo's hints are rewritten (DRAFT).
- The run command is CR-91's and now also writes the blind rating sheet itself.
- S02 Q3: the model did write a hint there. The old checker removed it and still showed the line.

## Read this before "go CR-91-B"

Run over CR-90's saved answers (no AI), the new check catches all 10 flagged phrases, **and keeps 0 of the 63 points**. Those answers were written under the looser instruction. It works only if the model follows the new one, and the run will show whether it does. If it does not, the questions will show with few or no points.

A narrower check (only the people, teams, users and choices words) would keep 38 of 63 but miss 2 of the 10 phrases. I kept the strict one.

## Checks

- Tests written first, from the 8 cases. 16 rules broken on purpose, one at a time: each turned a test red.
- `npm run verify` green: types, lint 0 and 0, 4,921 tests (2 skipped), build.
- Browser tests green: `npm run e2e` (12, 258 and 273 passed, 87 skipped by design), `e2e:market` 28, `e2e:ats` 12, `e2e:interview` 20.

## Where it can still be wrong

- "If asked about the team, say how you would…" passes, even if the CV shows no team.
- Words that are all on the line can be put in an order that says more than the line does.
- The same 3 pairs will be run, and the instruction quotes their mistakes: a pass does not show it holds for other CVs.

**Rated since:** the reviewer (an AI model, not the owner) found A yes 23 of 23 and B no 23 of 23, so I2 and I3 are met (CR-93).

## Phase B (run on the owner's "go CR-91-B")

The owner told Claude Code to run it (again a one-time exception). 3 requests, same pairs, $0.102 of the $0.15 cap. The instruction used (50e3b54e29) is still DRAFT.

| Pair | Questions shown | Points written | Dropped by the new check | Shown questions with a point |
|---|---|---|---|---|
| S02 | 8 of 8 | 13 | 0 | 5 of 8 |
| S06 | 8 of 8 | 19 | 0 | 7 of 8 |
| S08 | 7 of 8 | 15 | 2 | 7 of 7 |

- I1 met: 0 of 45 outline lines without a CV line.
- I4 met: at least 6 of 8 shown for each pair.
- I5 met: 19 of 23 shown questions keep a point. The other 4 are about something the CV does not show.
- I2 and I3: not judged. The reviewer rates private/cr91-rating-sheet.md. Claude Code did not read the answers.
- The sheet was rewritten by a one-off script into CR-90's shape, numbered in a row so no gap shows a dropped question. A rerun of the command would write the script's own shape again.

**Watch:** cost was $0.102 against $0.057 in CR-90, because the answers are about twice as long. S06 used 3,371 of its 3,500 output tokens; a slightly longer answer would be cut off and fail.
