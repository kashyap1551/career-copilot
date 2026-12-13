# CR-91 report (2026-12-14): hints that only say what the line says. Phase A done. No paid AI call. Not merged.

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

## Phase B, only after "go CR-91-B"

3 requests, same pairs, at most $0.126 if every answer used its limit; the run stops before $0.15. Bars in DECISIONS: I1 to I4, plus at least half of the shown questions keeping a point.
`npm run interview:phase-b -- --dry`, then `CR91_INTERVIEW_GO=yes npm run interview:phase-b`. The sheet for the reviewer is private/cr91-rating-sheet.md.
