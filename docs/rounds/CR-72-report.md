# CR-72 report (2026-12-09): the owner's approval of L17 to L26 is recorded. No AI call. Not merged.

Branch cr-72-approved, cut from cr-71-readme.

## Decide before merging

1. **One existing test changed.** `tests/wordsToApprove.test.ts` expected a list that is never empty, with two of the sentences kept on it. With all ten approved it would have been red. A2 and A3 now follow the approvals, and the new A5 holds L17 to L26 as approved.
2. **The two ad quotes are still in the git history** of cr-71-readme (its round file, as first written). The reviewer removed them from the file; this branch commits that change and rewords my record line to match.

## What changed

- **L17 to L26** are marked approved on 2026-12-09 in docs/v2/DRAFT-SENTENCES.md and in the code's comments, and are off the list. L24's record now has the words as the owner saw them.
- **No sentence on the site changed.**

## Still DRAFT, and why

- **L27,** the case study's top line, and **L28,** the new words of the README: added in CR-71, which the owner has not seen yet. Both are in docs/WORDS-TO-APPROVE.md.

## 4D

- **Measured:** `npm run verify` exit 0: 341 test files, 4,488 passed, 2 skipped, build OK (a first run on a busy computer had two tests run out of time; the same code passed on the second). `npm run e2e` exit 0: 12, 258 and 132 passed. A5 was seen red before the records changed; break check: L23 put back to DRAFT turned three tests red, file restored equal. GitHub: left to the reviewer.
- **Cut and why:** nothing.
- **Left for Deploy:** the owner's word on L27 and L28, then the merges.

## Closing

- **Out of scope:** the demo (CR-73) and the QA kit (CR-74).
- **A failure that would surprise a junior engineer:** a test that guards a to-do list can fail on the day the list is finished.
- **Did we solve the right problem?** Yes: the record now says what the owner said.
