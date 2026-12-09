# CR-84 report (2026-12-09): the owner's approvals and answers are on record. No network, no AI call. Pushed, not merged.

Branch `cr-84-approvals`. GitHub: left to the reviewer. `npm run verify` exits 0 (tsc; lint 0 errors, 0 warnings; 357 files, 4,613 tests passed, 2 skipped; build).

## Four things I did differently from the round, please check
1. **Branch:** cut from `cr-83-approve-sheet`, not from main. Main (28579d0) has no approve sheet, and the round needs it for "0 left". No `git pull` (the round says no network) and no stash (the project rules forbid it): NEXT.md and the two round files simply came along and are committed here.
2. **"Approved all for the rest":** I read it as the sheet's other four rows too, the longer texts L27, L28, L39, L44, because the round wants 0 left and the sheet had 20 rows. If he meant to keep them waiting, it is four rows in docs/v2/DRAFT-SENTENCES.md.
3. **One existing test edited:** `tests/approveSheet.test.ts` AS5 read the real list, which is empty now. It reads a kept copy of the list as it stood (tests/support/words-to-approve-before-cr84.md) with `approved: []`. Its expectations are unchanged.
4. **The case study's before/after sentences are not in this report.** The round asks for them here; the project rule says a round report never quotes a document from `private/`. I kept the rule: the table is in `private/CR-84-case-study-changes.md` (not committed). Say if you want it moved.

## The words
- L29 to L38, L40 to L43, L45, L46 and L27, L28, L39, L44 read "APPROVED 2026-12-09, owner, approval sheet" in docs/v2/DRAFT-SENTENCES.md (16 rows changed, 4 added). docs/WORDS-TO-APPROVE.md has no row left. Code comments and the heading of docs/v2/DEMO-WORDS.md no longer say DRAFT for them; no page showed a DRAFT marker.
- New tests, written first and seen red: A6 (each of those numbers is approved as written and off the list; no number is both DRAFT and approved) and A7 (no word file says DRAFT for them). Break check: one row put back to DRAFT turned A1, A4 and A6 red; restored from a copy, 7 of 7 green.
- `npm run approve-sheet` now writes 0 rows, 0 groups, 0 questions: "0 left".

## The case study (private/CASE-STUDY-SITE.md, not committed)
- His answers are applied: the owner-only block is gone; three places no longer say the CV was his own and say a real CV; "I decided" stays; one sentence says he has run the live site on a real CV, at the end of the cost paragraph; no outside tester stays on record; the one cost figure stays.
- Four sentences changed. Words from "The problem" on: 841 before, 851 after.
