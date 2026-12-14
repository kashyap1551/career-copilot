# CR-94 report (2026-12-14): ready to switch on. One paid run ($0.108). Not merged.

Branch cr-90-interview-prep. All switches stay off.

## Privacy page

- With the Market view on: a new section (PH, PM1 to PM6) and two replaced sentences (R1, R2). With interview prep on too: PI1 to PI3 end that section. Switches off: the page is as before.
- Who approved: PI1 to PI3, the reviewer. The Market view's lines: this round calls them approved; no earlier record of that exists.
- The page reads the switches when the site is built, so a changed switch counts after a new deployment. Checked on built pages, on and off.
- Two existing tests changed, with the owner's yes: the storage guard lists the new words file, and the run command's test has CR-94's names.

## Phase B with the CR-93 instruction (2a7cc0affc, still DRAFT)

The round told Claude Code to run it (again a one-time exception). 3 requests, the same pairs, $0.108 of the $0.15 cap.

| Pair | Questions shown | Points shown | Dropped by the hint check | Shown questions with a point |
|---|---|---|---|---|
| S02 | 7 of 8 | 13 | 1 | 5 of 7 |
| S06 | 7 of 8 | 17 | 0 | 7 of 7 |
| S08 | 7 of 8 | 12 | 1 | 7 of 7 |

- I1 met: 0 of 42 outline lines without a CV line. I4 met: at least 6 of 8 each. I5 met: 19 of 21 keep a point.
- I2 and I3: the reviewer rates private/cr94-rating-sheet.md. Claude Code did not read the answers.
- No hint began "Describe wrote": the repair had nothing to do. The longest answer used 3,425 of 6,000 tokens.
- One question per pair did not pass the question check (CR-91's run: one in all).

## Still open

- PI1 says the server asks once more after a wrong form. A cut-off answer is not asked again.
- The privacy sentences name the model and the daily caps: a changed setting in Vercel would make them wrong.

## Checks

`npm run verify` green. **Browser tests not finished** (stopped when the owner left): see HANDOFF, Gates. Six breaks of the switch logic: all red.
