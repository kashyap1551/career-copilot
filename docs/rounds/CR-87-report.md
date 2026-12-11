# CR-87 report (2026-12-11): Market view, Phase A. No AI call. Not merged.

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

## Phase B (not started): it waits for "go CR-87-B"

1. Open `private/market-labels.html`, name the skill of 50 requirements, and save the download as `private/market-labels.json`. Without it the skill-name check is not run.
2. Approve the two new AI instructions (P1 and P2 in the words file).
3. Type "go CR-87-B" in the chat, then in the terminal: `CR87_B_GO=yes CR87_OWNER_CV=send npm run market:phase-b`

- **Asked:** 24 ad readings and 48 matchings (Haiku 5.5 and Sonnet 5.5), the skill names, 3 gap plans. **Cost:** about $0.50, at most $1.07; it stops before $3. The owner's CV is in 12 of the 24 pairs; Anthropic keeps a batch for 29 days.
- Today's live model is already Sonnet 5.5 (through OpenRouter); its saved Set 2 results cost nothing to score again. The open question is Haiku against Sonnet. Batches say nothing about speed.
- Then the owner reads `private/cr87-gap-plans.md` (bar: no invented experience), and a model is recommended for each step.
