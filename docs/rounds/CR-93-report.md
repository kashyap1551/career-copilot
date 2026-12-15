# CR-93 report (2026-12-14): hints that read well. No paid call. Not merged.

Branch cr-90-interview-prep. Interview prep stays off.

## The reviewer's rating of CR-91-B

An AI model, not the owner: A yes for 23 of 23, B no for 23 of 23. I2 and I3 met, so all of CR-91's bars are met. The finding: hints were honest but often ungrammatical or empty.

## What changed

- The instruction (DRAFT, hash 2a7cc0affc): a noun phrase after "Describe", never a past-tense verb; a "Name …" hint says why it matters for the requirement, in at most 12 words, with the line's words.
- Code repairs a past-tense verb after "Describe" ("Describe wrote" becomes "Describe writing"), and one joined to it. "Describe was …" and "Describe had …" are dropped.

## On CR-91's saved answers (no AI call)

| Hints written | Shown before | Shown now | Repaired | Newly dropped |
|---|---|---|---|---|
| 47 | 45 | 45 | 15 | 0 |

All 15 are in S06 (Q1, Q3, Q4, Q6, Q7, Q8). Claude Code read them: they are now grammatical.

## Still open

- The code does not touch "Name …" hints. All 6 in the saved answers still only list things from their line.
- The new instruction has not been run. The rating above was for the old one.
- A "why" needs words the claim check may not allow, so a run could show fewer points.
- The repair works from a list of verbs; an unlisted irregular one stays as written.

## Checks

- Tests first (tests/interview/readsWell.test.ts), on invented CV lines.
- Nine rules broken on purpose. Two turned nothing red at first: a case was added for each, and then they did.
- `npm run verify` and the browser tests: see HANDOFF, Gates.
