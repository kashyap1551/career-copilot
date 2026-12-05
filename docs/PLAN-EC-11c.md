# EC-11c: one count per ad sentence in "What to learn" (CR-21)

Owner's decision, in chat, 2026-12-05: the "What to learn" box, the roadmap report, the analytics and the typed-skills-list report count an ad sentence the way the fit report does (EC-9a, lib/engine/sentences.ts). No AI call, no change to any instruction text, request body, route or pin. Careful lane. Written before the tests and the code; invented data only.

## 1. The rule, in the report's own terms

A sentence is the requirements of one ad reading with the same words. It is a must if any piece is a must; every piece below carries that weight.

| The report says the sentence is | The box, the roadmap report and the analytics |
|---|---|
| met | never list any of it as missing |
| "or", not met (no piece met) | one requirement; any one of its skills unlocks it |
| "or", not judged | one requirement set aside as "could not judge"; none of its skills is listed |
| "and", not met | one requirement, met only when every piece is met; each missing piece we list is named as a skill to learn |
| "and", not judged (every listed piece met, one not on our list) | one requirement set aside; nothing of it is listed or counted |

A requirement alone in its sentence is unchanged.

One case where the box says more than the fit label (choice, recorded for the owner): an "and" sentence that is missing and also has a piece not on our list. The report counts it as a missing must-have and its row says that piece could not be judged. The box names the listed missing skills, and keeps the unnamed piece as "not judged": in the not-judged line and in the job's "(1 must-have not judged)", because learning the named skills cannot show the whole sentence is met.

## 2. Hand-worked cases

Invented person and ad (tests/support/roadmapFixtures.ts): the ad is "Reporting Analyst, Northlake Foods Ltd", Berlin, hybrid; the person set only the city Berlin. "Kombucha brewing" is not on our skill list. The roadmap is shown from 1 ad in these cases.

| Case | Ad sentence(s) | Person has | Fit report | Box, roadmap report, analytics | Before this change |
|---|---|---|---|---|---|
| C1 "or", partly met | "You use SQL or Excel." (SQL, Excel) | SQL | Strong, 1 of 1 | nothing missing; Already Strong 1; ranking none | Excel listed as missing |
| C2 "or", none met | the same | Python | Good, missing "SQL or Excel" | Excel and SQL each "must-have in 1 ad", the several-skills note; ranking: "1. Excel: unlocks 1 job" and nothing after it (alphabetical tie) | "Excel: together with SQL", then SQL |
| C3 "and", one met | "You know SQL and Excel." | SQL | Good, missing "Excel" | Excel must-have in 1 ad; "1. Excel: unlocks 1 job" | the same |
| C4 "and", one piece a nice-to-have | "SQL and Excel are needed." (SQL must, Excel nice) | SQL | Good, missing "Excel" (the sentence is a must) | Excel must-have in 1 ad; not Already Strong; Excel unlocks it | Already Strong, Excel a nice-to-have |
| C5 "and", none met | "You know Excel and Python." | SQL | Good, one must-have missing "Excel and Python" | both listed; "1. Excel: together with Python", "2. Python: unlocks 1 job" | the same |
| C6 two separate sentences | "You use SQL." and "You use Excel." | Python | Stretch, 2 of 2 missing | both listed; "1. Excel: together with SQL", "2. SQL: unlocks 1 job" | the same |
| C7 "or" with a piece not on our list | "You use Excel or Kombucha brewing." | Python | No level (no must-have we could judge) | the ad is not counted | counted, Excel listed |
| C8 "and" met so far, one piece not on our list | "You know SQL and Kombucha brewing." plus "You write Python scripts." | SQL | At best Good, 1 must-have not judged | Python listed and unlocks the job "(1 must-have not judged)"; 1 requirement not judged; the analytics do not count SQL for this ad | SQL counted as asked |
| C9 "and" missing, one piece not on our list | "You know Excel and Kombucha brewing." | SQL | Good, missing | Excel listed and unlocks the job "(1 must-have not judged)"; 1 requirement not judged | the same |
| C10 the ten ads of docs/MANUAL-CHECK-TEN-ADS.md | each has one "SQL is required." sentence | SQL | Strong | unchanged: each Already Strong once | the same |
| C11 timeline, "or" none met | "You use Tableau or Python." | SQL; Tableau in progress, 2027-03-01 | Good | "By 2027-03-01 (Tableau): 1 more Strong match" | 0 more |
| C12 "or" met by the same name | "You do Excel or wound care." | the kept skill Wound care | Strong | nothing missing; no internal id on screen | Excel listed as missing |

## 3. The typed-skills-list report

It gets the same sentence rows as the fit report: one row for the sentence, the label joined with "or" or "and", each shown piece's own line joined with " | " (an "or" sentence that is met shows the first met piece only). Counts and the explanation count the sentence once; the missing words are all of an "or" sentence, and only the unmet pieces of an "and" sentence. No new sentence is written: every piece's text is one the typed-list report already shows.

| Case | Typed list | Row | Counts, label |
|---|---|---|---|
| T1 (C1) | SQL | met, "SQL or Excel": SQL from line 1 | 1 of 1, Strong (skills only) |
| T2 (C2) | Python | missing: "SQL: not on your list \| Excel: not on your list" | 0 of 1, Good (skills only); "One must-have is missing: SQL or Excel." |
| T3 (C3) | SQL | missing, "SQL and Excel": SQL from line 1, then Excel not on your list | 0 of 1, Good (skills only); "One must-have is missing: Excel." |
| T4 (C7) | Python | could not judge, one row | No level (no must-have we could judge) |

## 4. Code

- lib/engine/roadmapJobs.ts: a new `roadmapView(job, built)` builds what the box counts, from `engineView`'s own sentence verdicts; `roadmapBasis` uses it. lib/engine/match.ts, fit.ts, unlock.ts, gaps.ts and analytics.ts are not changed: an "or" sentence is one requirement that accepts several skills, and an "and" sentence is its pieces, which must all be met.
- app/roadmap.ts: counts the views of `roadmapView`.
- app/skillsOnly.ts: sentence rows. The sentence's label and missing words move to lib/cv/engineView.ts so both reports share them.
- Expected size: about 100 changed lines. Over about 150: stop and tell the owner.

## 5. Limits that stay

- The box, the roadmap report and the analytics have never used the AI check's answers (they count saved ads, and answers are not saved; AM15). One case is left where a checked report on screen can say met and the box still lists the skill: an "and" sentence with a piece not on our list, where the check's answer also decides a listed piece (EC-11b). An "or" sentence cannot do this: without the answers it is met or not judged, so nothing of it is listed.
- The command-line report (`npm run report`, made-up fixtures) is not changed.
- The demo's ads have one requirement per sentence, so no demo line is expected to change from this part.
