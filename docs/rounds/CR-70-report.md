# CR-70 report (2026-12-09): early typing kept, no zero cards, a preference is not a must-have, one list of words to approve. No AI call. Not merged.

Branch cr-70-finish, cut from main after #22.

## Decide before merging

1. **The case study draft did not exist.** There was no `private/CASE-STUDY-DRAFT.md` on this computer, so I wrote a new one from the repository's records. Its top block lists what only the owner can confirm. If an older draft lives somewhere else, say where.
2. **A preference leaves the must-haves only when code is sure.** "…, ideally in X" keeps the requirement a must-have; only X counts as a wish. A line with "must", "required" or "at least" is never moved. A heading above a list ("Nice to have:" on its own line) is not read.
3. **Early typing is a CV-box fix.** The ad box and the access code box do not exist until the page has loaded, so nothing can be typed in them too early. Version 1's page (switched off) is unchanged.
4. **An empty result also loses the verdict's card** ("Not enough to judge"). The sentence stays, and a screen reader still hears the verdict.
5. **One old test changed:** RV4 expected the zero cards.

## What changed

- **Typed before loading:** the CV stays in its box when the page takes over.
- **No must-haves:** the sentence only, no cards.
- **A preference:** listed as "Nice to have" by code, and not counted. The AI's instructions and what it is asked are unchanged.
- **Words to approve:** [docs/WORDS-TO-APPROVE.md](../WORDS-TO-APPROVE.md), L17 to L26.

## The list of wish words (`lib/v2/wishRule.ts`)

- **Before what they speak of:** particularly / especially interested in, particularly / especially keen on or to, ideally, preferably, "nice to have:", "bonus:", "bonus (points) if / for", "plus:", "plus if", "preferred:", "preferred / desired qualifications, skills, experience".
- **After:** is a plus / bonus / advantage, "a plus", bonus points, nice to have, is preferred / desirable / desired / advantageous / beneficial, preferred or desirable at the end.
- **German:** idealerweise, von Vorteil, wünschenswert, ein Plus, gern gesehen.
- **Not wishes:** "bonus schemes", "preferred suppliers", and "not required" does not count as "required".

## New DRAFT words

None. L26, "Not available.", is not new: it had no approval on record and now has a number.

## Commands you skipped

None. `gh` is not installed here, so GitHub's checks were read from its public page for the repository.

## 4D

- **Measured:** `npm run verify` exit 0: 341 test files, 4,487 passed, 2 skipped, build OK. `npm run e2e` exit 0: 12, 258 and 132 passed. GitHub's three jobs on 5086384: verify, e2e and engines green. The three fixes' tests were seen red first. Break checks, each red, file restored equal: "particularly interested in" counted as a must-have (2 tests); typed text wiped on load (V2L-33); zero cards shown (RV4); also a sentence taken off the words list (2 tests).
- **Cut and why:** nothing from the round.
- **Left for Deploy:** the owner's paid check on the Lever ad from 2026-12-08: the Singapore line should now be a nice-to-have. The wish words are not measured on real ads.

## Closing

- **Out of scope:** what version 2 asks the AI; any paid call; the switch; Vercel and OpenRouter settings. A file chosen with "Choose file" before the page has loaded is still ignored: the round asked for typed text.
- **A failure that would surprise a junior engineer:** React does not wipe the typed text when it takes over the page. It keeps it, and wipes it at the next redraw, so the box looked full while the page thought it was empty.
- **Did we solve the right problem?** For the Singapore kind of line, yes. A wish that only a heading marks still rests on the AI, which got "must or nice" right on every row of the test set.
