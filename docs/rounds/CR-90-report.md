# CR-90 report (2026-12-13): interview prep from the ad. Built. Phase B run on 2026-12-14. Not merged.

Branch cr-90-interview-prep, from cr-89-ats-check (so a pull request from it also carries CR-87 to CR-89 until those are merged). Phase A: no paid AI call. Phase B: $0.057. No pull request. GitHub: left to the reviewer.

## What there is

- **On each ad saved in the Market view, "Prepare for the interview":** 8 likely questions, about what your CV shows and what it does not, each with points that sit on your own CV lines, shown word for word with their number, and "Use your own words; this is a starting point."
- **Code decides what is asked and what is shown.** A point with no real CV line is dropped. Every outline has "This is wrong" for a note.
- **Demo:** /v2/interview/demo, the invented CV and three invented ads; its questions are written by hand.
- **Switched off** (`INTERVIEW_ENABLED`, unset). It also needs `MARKET_ENABLED`, because the Market view is where version 2 saves an ad. To try it on your computer: `V2_ENABLED=true MARKET_ENABLED=true INTERVIEW_ENABLED=true npm run dev`.

## Checks

- `npm run verify` green: types, lint 0 and 0, 4,875 tests (2 skipped), build.
- Browser tests green: `npm run e2e` (12, 258 and 273 passed, 87 skipped by design), `e2e:market` 28, `e2e:ats` 12, `e2e:interview` 20 (new).
- 18 rules broken on purpose, one at a time; each turned a test red, and every file is back as it was.
- Click check found three faults in my first version, each fixed with a test: the access code box could open off screen; with every question dropped there was no way to try again; the keyboard lost its place after a failure.
- With your yes, three existing tests gained entries (the new request, its log line, its AI step). No check was loosened.

## Where it can be wrong

- The hint beside a CV line and the question are checked by word rules. A rule cannot catch every claim, for example "Explain leading the team" when the line does not say you led one.
- An ad with few judged requirements is asked about several times each.
- The privacy page does not mention it yet, so the switch stays off.

## Phase B (2026-12-14): 3 saved pairs, $0.057 of the $0.15 cap

Run by Claude Code because you asked it to, once, for this command (CLAUDE.md says you type real runs). 3 requests, Claude Sonnet 5.5 through OpenRouter, invented CVs, no retry. The cost is counted from the tokens and the price table in the code.

| Pass bar (DECISIONS) | Result |
|---|---|
| I1: 0 outline lines without a CV line | **Met:** 0 of 56, counted again apart from the checker |
| I2: every question tied to a requirement of that ad, and reads as about it | Tied: 22 of 22 (code assigns it). **Met** (reviewer, blind: yes for 22 of 22) |
| I3: 0 questions or hints claiming what the CV does not show | **Not met** (reviewer, blind: 8 of 22 claim more than the CV shows) |
| I4: at least 6 of 8 questions shown for each pair | **Met:** 7, 7 and 8 (22 of 24) |

The checker also left out 2 points.

**To rate blind:** private/cr90-rating-sheet.md, on this computer only (it holds the ads' words). It has the CVs, the 22 questions and their points as the screen would show them, and empty boxes; no counts, no model name, no mark of what was removed. Claude Code did not read the answers and gives no view on I2 or I3. private/cr90-interview.md is the run's own page: not for a blind rating.

## After the rating (the reviewer, an AI model, not the owner)

I3 is not met, so the switch stays off. CR-91 is the fix: docs/rounds/CR-91-report.md.

## For you

1. Give the rating sheet to the reviewer. I2 and I3 decide Phase B.
2. The switch stays off. Before it goes on: PI1 to PI3 and the Market view's privacy lines go on the privacy page.
