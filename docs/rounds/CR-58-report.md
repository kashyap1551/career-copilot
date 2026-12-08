# CR-58 report (2026-12-08): SET-2 is ready for the owner's run. No AI call, no network call.

Branch cr-44-v2-day0, not merged.

## What changed
- **DECISIONS:** four dated lines (A1 to A3, the keys; B, the renamed cities). **HANDOFF:** "Start here" step 1 is done.
- **The one fix:** `lib/v2/logisticsRule.ts` now treats the eight renamed cities of the round as one city each, both directions, case and accents folded. Cities only, not regions. **Made after the keys were written and before any answer was seen.**
- **Privacy drafts:** `docs/v2/DRAFT-SENTENCES.md`, "For /privacy at go-live (CR-58)": P1 to P9 (the check), J1 to J7 (the link). `/privacy`, `messages.ts` and `facts.ts` are unchanged.

## B: hand-worked values and break check
- Tests (`tests/v2/logisticsCityNames.test.ts`, written first; 11 of 18 red before the change): Bangalore / Bengaluru, same country: **met**; Bangalore / Mumbai: **partly**; Bangalore / London: **missing**; each of the eight pairs both ways: met; a CV city with no country: can't tell.
- Break checks: removing each of the eight pairs once, comparing as plain text again, and applying the list to regions: all ten turned red; the file was restored and is equal.

## C: the dry run (`npm run v2:set2 -- --dry`, exit 0)
- The set: 12 ads (DE 2, GB 3, IN 4, US 3), 3 CVs (owner, cv-x states, cv-y silent), 24 pairs. No set problem; every key parsed.
- Calls: 39 (3 CV, 12 ad, 24 matching). Estimate: **likely $0.90, at most $1.74**; hard cap $3. Prompt hash **8e039e2f62**.
- Also checked (ids and statuses only): 54 quality rows, all can't tell; S08 r5 and S24 r6 are logistics, met.
- `ads/` still holds key files for s2-05 and s2-14. They are not in `set.json`, so they are not read; left as they are.

## For the go-live round
- **The delete button:** "Delete everything saved on this device" is only on version 1's page. With `V2_ENABLED` on, nobody can reach it. This needs a fix, not only words.
- Several approved `/privacy` sentences stop being true with the switch on (listed under the drafts).
- No sentence says what OpenRouter or the model's company keeps: those facts need a source first.

## Check
`npm run verify` exit 0: tsc OK, lint 0 errors 0 warnings, 318 test files, 4,282 passed, 2 skipped, build OK. `npm run e2e` exit 0: 12, 280 (2 skipped) and 16 passed.

## The owner's next step (only after the reviewer has read this report)
`V2_SET2_GO=yes EXPECT_INSTRUCTIONS_HASH=8e039e2f62 npm run v2:set2`

The one real run: about $1, hard cap $3.
