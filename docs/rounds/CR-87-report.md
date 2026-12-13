# CR-87 report (2026-12-13): Market view. Phases A and B done. Not merged.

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

## Phase B (run by the owner; $0.348 of the $3 cap; no batch running)

Pass bars: B1 (counts) passes in tests. B2 (skill names) **not met: 29 of 50**, needs 45. B3 (gap plans) passes; the code checker left out 7 parts. B4 (Set 2): no model passed every bar.

| Model | Evidence right (needs 90%) | Verdict as the key | Bar missed |
|---|---|---|---|
| Sonnet 5.5 through OpenRouter (today's) | 296 of 320 | 22 of 24 | tokens: one pair used 21,750 (limit 15,000) |
| Sonnet 5.5 direct | 287 of 320 | 23 of 24 | evidence |
| Haiku 5.5 direct | 266 of 306 | 21 of 24 | evidence; one verdict two levels off |

Speed was not measured in the batch runs (the scoring shows 0 seconds; that is not a pass).

## The reviewer's notes (given at the owner's request)

1. **B3:** read all 3 plans; 0 sentences claim experience the CV does not show, so B3 passes. Flaws: on S08, the plan for a years-of-experience requirement does not address it; S06's heading stayed in German.
2. **B2:** fails as measured, but most misses are naming differences (a tool against the kind of work, a product's name against a longer form of it, one language against the other where the ad asks for both). A flaw in the test design; the bar is not changed after the run.
3. **Recommendation:** by the bars written before the run, no challenger passed every one, so keep the current setup. Sonnet direct and Sonnet through OpenRouter are the same model and differ by about 3 points on evidence: run-to-run noise.

## Claude Code's check of those notes

- **B2:** of the 21 misses, 7 are the same thing under another name; 5 are rows whose sentence names more than one skill or language; 4 are "no skill" where the owner named one; 5 are a different skill. Counting the first two groups as right gives 41 of 50, still under 45.
- **The two Sonnet runs** did not use the same settings (direct: thinking off, effort medium; the saved run sent neither). The gap may be settings or noise; one run each cannot tell.
- The plan had the owner read the gap plans (B3); the reviewer read them.

## Fix proposed for B2, next round

Fix all of this before the run and keep the 90% bar, on rows not used this time: score only requirements that name one skill; the owner may accept more than one name per row; a short list of same-thing names; the instruction says what a degree requirement is called (new AI text, to be approved). Measure the model that will be used: today's setup would name skills with Sonnet 5.5, and this run measured Haiku.

## Before a switch goes on

The words in docs/market/WORDS-TO-APPROVE.md approved and on the privacy page, and B2 met, before `MARKET_ENABLED`. Moving to Anthropic also needs new words (no per-request Zero Data Retention).
