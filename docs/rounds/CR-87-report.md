# CR-87 report (2026-12-11): Market view. Phase A done; Phase B partly done. Not merged.

Branch cr-87-market-view, from main. GitHub: left to the reviewer.

## Where it stands

- **Built and pushed:** the Market view (skills counted across your ads against your CV, the roles that fit best, the 3 skills that would open the most ads, advice for gaps, "This is wrong" notes, a demo with an invented CV and 8 invented ads) and a setting to call Claude directly. Both are switched off, so the live site behaves as before.
- **The owner's answers (2026-12-11):** yes to adding the Market view to the two tests that list every place the app sends or stores data; the Anthropic path may retry twice when the service is busy (now in CLAUDE.md and DECISIONS); the key is in `.env.local`; Phase B uses the owner's own CV.
- **Other existing files changed:** two tests' lists of packages now include `@anthropic-ai/sdk`; one constant in `scripts/v2/set2Main.ts` is now shared.

## Checks

- `npm run verify` green: types, lint, 4,735 tests, build.
- Browser tests green: `npm run e2e` 543 passed (87 skipped by design) and `npm run e2e:market` 24 passed.
- The safety rules were broken on purpose one at a time. A test turned red for each, after fixing the three places where at first none did.
- Click-path audit, two faults fixed, each with a test: the access-code box could open off screen (the click looked dead); a note the browser refused to save vanished without a word.
- Left, small: the keyboard focus is lost after "Add to Market view" and "This is wrong"; no top-bar link to Market view (it is reached after adding an ad).

## Before a switch goes on

1. The owner approves the words in docs/market/WORDS-TO-APPROVE.md; the privacy words go on the privacy page; only then `MARKET_ENABLED`.
2. Moving to Anthropic also needs new words: today's promise Zero Data Retention, which the Anthropic API cannot be asked for per request.

## Phase B: where it stopped (2026-12-11, 11:44)

**Done** (run by the owner after "go CR-87-B"; P1 and P2 approved): 24 ad readings and 48 matchings by Haiku 5.5 and Sonnet 5.5, and 3 gap plans. 75 answers saved, none failed. **Cost: $0.348.**

**Not done:** the skill-name check (bar B2), because `private/market-labels.json` was not there; reading the Set 2 scores (in `private/cr87-phase-b.md`); the owner's reading of the gap plans (`private/cr87-gap-plans.md`, bar B3); the model recommendation. The production model and `AI_PROVIDER` are unchanged.

**Batches running: none.** All three are collected: `msgbatch_011qhzbLazrbrDojUdKeiRx3` (ad readings), `msgbatch_01DM38YKqgkdVFLsMVnH5JRr` (matchings), `msgbatch_01G5kJHqNVraCVNtRTKCdBZM` (gap plans).

**The exact next step:** open `private/market-labels.html` in the same browser, press "Download my labels", then run:
`mv ~/Downloads/market-labels.json private/ && CR87_B_GO=yes CR87_OWNER_CV=send npm run market:phase-b`
It asks only for the skill names (under 1 cent). Then tell Claude Code, which reads the results and recommends a model for each step.
