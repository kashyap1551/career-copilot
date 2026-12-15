# CR-88 report (2026-12-13): fix the test, finish the Market view. Phase A done. Not merged.

Branch cr-87-market-view, so one pull request with CR-87. No AI call was made. GitHub: left to the reviewer.

## The five parts

1. **Skill names (B2):** on the saved CR-87 answers, **old rule 29 of 50, new rule 39 of 50. The bar is 45: still not met.**
   - The rule is in docs/DECISIONS.md, committed before the re-scoring. Its first run read 40: it counted a name inside another name, so I made it stricter and recorded that.
   - 39 is **not a blind test**: the list of same-thing names was written after the answers had been seen.
   - Of the 11 misses, 4 are "no skill" where the owner named one, 1 is a broader name, 6 are a different skill. See them with `npm run market:rescore`.
2. **Gap plans:** a requirement that asks only for years now gets no project and an honest sentence; one that names a subject too says a project cannot add years. Headings are asked for in English.
   - **My reading of "the visitor's language":** the site has no language choice, so it is English. A language switch would be a new feature.
   - The instruction to the AI (P2) changed. **The reviewer read and approved it for the Phase B run (2026-12-13), at the owner's request; the owner did not approve it.** The owner said "go CR-88-B" the same day.
3. **Small fixes:** the keyboard focus stays after "Add to Market view" and "This is wrong"; the top bar links to Market view (only with the switch on). On a phone-width screen the link is hidden, as "Applications" is.
4. **Words:** docs/market/WORDS-TO-APPROVE.md is final copy. Turning the Market view on would make **two sentences already on the privacy page untrue** (R1, R2). Nothing is on the page yet; the switch stays off.
5. **Checks:** verify green (types, lint, 4,785 tests, build); `npm run e2e` 543 passed (87 skipped by design); `npm run e2e:market` 28 passed. Each new rule was broken once on purpose and a test turned red.

## For the reviewer

- One existing test's expectation changed, which the round did not list: tests/privacyInventory.test.ts now includes the top-bar link. Two tests' sample answers gained the new `heading` field.

## Phase B (only after "go CR-88-B"; typed by the owner)

`CR88_GAP_GO=yes npm run market:gap-rerun`

- 3 requests, Claude Sonnet 5.5 through OpenRouter, one each, no retry. Needs the OpenRouter key in .env.local.
- Likely about $0.03. It stops before $0.10; if every answer used its whole limit it would be $0.137, so the third could be left out.
- `-- --dry` shows what would be asked and sends nothing. The plans to read land in private/cr88-gap-plans.md.
