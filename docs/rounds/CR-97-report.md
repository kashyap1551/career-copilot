# CR-97 report (2026-12-15): words that read well. No paid call. Not merged.

Branch cr-90-interview-prep. All switches stay off.

## What changed

- **18 Market view sentences rewritten** (M6, M7, M10, M13, M14, M16, M17, M18, M19, M20, M21, M23, M27, M49, M54, M55, M63, M66) and **one interview sentence** (I22). All DRAFT.
- Old and new side by side, with why, at the end of section 1 in docs/market/WORDS-TO-APPROVE.md and under section 1 in docs/interview/WORDS-TO-APPROVE.md.
- **Numbers have their noun** ("5 of 8 ads"). A count of must-haves never reads "0 of 0": it says why there is nothing to count.
- "Open" (our own word for a Good or Strong fit) is gone from the screen.

## Kept on purpose

Button names, because the privacy page quotes them. The other sentences: plain already, or the same as an approved one. The privacy words and the AI's instructions were not touched.

## Also

A new test (tests/market/words.test.ts) keeps the list and the code saying the same. The README's Market view picture still shows the old wording; `npm run showcase:pictures` retakes it.

## Checks

One browser test quoted the old M19 sentence; that line now quotes the new one (builder's overnight choice, DECISIONS). Tests first; one break (the "0 of 0" guard): red, restored. Verify and browser tests: see HANDOFF, Gates.
