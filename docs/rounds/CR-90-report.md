# CR-90 report (2026-12-13): interview prep from the ad. Built. Phase B not run. Not merged.

Branch cr-90-interview-prep, from cr-89-ats-check (so a pull request from it also carries CR-87 to CR-89 until those are merged). No paid AI call, $0. No pull request. GitHub: left to the reviewer.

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

## For you

1. Read docs/interview/WORDS-TO-APPROVE.md: section 3 (the new AI instruction) before a real run, sections 1, 2 and 4 before the switch.
2. Phase B, if you want it: say "go CR-90-B", then type `npm run interview:phase-b -- --dry` and `CR90_INTERVIEW_GO=yes npm run interview:phase-b`. 3 requests, at most $0.124, stops before $0.15. It writes private/cr90-interview.md for the reading (pass bars in DECISIONS).
