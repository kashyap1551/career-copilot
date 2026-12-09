# CR-74 report (2026-12-09): the QA kit, the dead-click sweep, three audits and their fixes. No AI call. Not merged.

Branch cr-74-qa-kit, cut from cr-73-demo. Findings in full: docs/rounds/CR-74-findings.md.

## Decide before merging

1. **The sweep counts one more thing as a result than the round lists:** the clicked control's own tick or pressed state changes (a tick box and a theme button show their result on themselves).
2. **Small look changes:** what is already chosen (theme, board filter) no longer looks clickable; "Privacy" and "Applications" in the top bar are plain marked text on their own page, not a link. Short titles break evenly; digits line up; controls give a little under the finger.
3. **A failed check says different things now:** "The AI service could not be reached" (L40) and "Something went wrong on our side" (L41), both DRAFT. The wrong-shape sentence stays for a wrong shape only.
4. **"Next", "Back" and "New check" now scroll to the new step.** "New check" lands on the CV box, not the page top.
5. **There is no terms page,** so the sweep has none to open; plans, applications and the demo board are in it.
6. **ECC's licence:** MIT asks for its notice with a copy of a substantial part. The files name ECC, its licence and the copyright line; the full licence text is not added (I made no network call).
7. No existing test was edited. `.claude/skills` and `.claude/agents` are now in the repository: every builder's Claude Code sees them.

## What changed

- QA kit committed (docs/qa-kit/), copied to `.claude/`, credited in the README, the rule added to docs/HANDOFF.md.
- `e2e/sweep.e2e.ts`: the sweep, the audit's tests (CP-1 to CP-6), the focus walk, the time measure. `tests/polish.test.ts`, `tests/v2live/silentFailure.test.ts`, `tests/savedListFailure.test.ts`.

## The sweep (computer 1280 by 800, phone 390 by 844)

| | Pages and states | Controls found | Clicked | Skipped | Dead clicks | Under 40 by 40 px |
|---|---|---|---|---|---|---|
| Before | 6 pages (15 addresses), 23 and 24 states | 90 each size | | | 11 clicks, 4 controls | 6 controls |
| After | the same | 90 each size | 77 each size | 13 each size | 0 | 0 |

Skipped, with reasons: the feedback email link (14, leaves the site), the theme button already chosen (6) and the board filter already chosen (2), the phone's colour theme list (4, the browser opens it outside the page).

## Audit, hunt, polish

- **Click-path:** 5 HIGH and 1 MEDIUM fixed with tests; 1 MEDIUM and 1 LOW listed. The worst: with a long CV, "Next: the job ad" left the new step above the screen; a refusal, the access code box and a link problem appeared below the screen.
- **Silent failures:** 2 HIGH and 1 MEDIUM fixed with tests, 4 LOW listed. The worst: every failure with no status was told to the visitor, and logged, as a wrong answer of the AI; a saved-ads list that could not be read showed as "no saved ads".
- **Polish:** table in the findings file; `tests/polish.test.ts` fails on any `transition: all`.

## New DRAFT words, word for word

- L40: "The AI service could not be reached. Please try again."
- L41: "Something went wrong on our side. Please try again."
- README: "The three checklists in docs/qa-kit/ are adapted from ECC (MIT licence, © 2026 Affaan Mustafa). ECC itself is not installed." (part of L28)

## 4D

- **Measured:** dead clicks 11 before, 0 after; hit areas under 40 px: 6 before, 0 after. Time to first result from the front page (page time; the AI stood in): the demo 1 click and 0.2 s on a computer, 2 taps and 0.2 s on a phone; the visitor's own CV 3 clicks and 2 pastes, 0.7 s, plus the AI's real time (not measured). `npm run verify` exit 0: 345 files, 4,515 passed, 2 skipped, build OK. `npm run e2e` exit 0: 12, 258 and 229 passed. Break checks, each seen red and restored equal: a button that does nothing (the sweep, both sizes); a refusal left below the fold (CP-1 and CP-2); `transition: all` (PO2); a 30 by 30 button (the phone sweep). GitHub: left to the reviewer.
- **Cut and why:** nothing; the four LOW silent failures and two click-path findings are listed, not fixed.
- **Left for Deploy:** the owner's look; L40 and L41.

## Closing

- **Out of scope:** new features, the AI prompts, prices, ECC's installer and hooks.
- **A failure that would surprise a junior engineer:** the test pointer was on a card that lifts when hovered, so the page moved 2 px when the click moved it, and "a word left the screen" passed as the click's work.
- **Did we solve the right problem?** For the owner's rule, yes: every click that showed nothing, or showed it out of sight, on the pages a visitor reaches is fixed and now guarded.
