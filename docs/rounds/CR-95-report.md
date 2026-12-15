# CR-95 report (2026-12-15): case study for the new version, and how to switch on. No paid call. Not merged.

Branch cr-90-interview-prep. All switches stay off.

## Browser tests CR-94 did not finish

All green, nothing needed fixing: `e2e:ats` 12, `e2e:interview` 20, `e2e` 12, 258 and 273 (87 skipped by design), `e2e:market` 28.

## What was written

- **The case study** for CR-87 to CR-94, under 600 words, in `private/` (not committed). It is a new file: the two older drafts are unchanged.
- **docs/SWITCH-ON.md:** the Vercel variables in order, what to check on the live site after each, and what is missing before each. Written from the code.

## Found while writing

- **CV file check cannot be switched on yet:** its two privacy lines are not on `/privacy`. A short build round is needed.
- **Market view:** its skill names missed their bar, and there is no record that anyone approved its screen words.
- **Interview prep:** the last paid run (CR-94) had no blind rating yet (it has one now, below).
- The CR-88 gap rerun was run ($0.039), but HANDOFF still listed it as left. Corrected.
- Paid runs for CR-87 to CR-94: $0.654 in all.
- After a switch goes on, `npm run smoke:live` needs the same switch set in front of it, or it reports different words.

## Not checked

SWITCH-ON.md has not been followed on the live site: nothing is merged or switched on.

## Added the same day: the rating of CR-94-B

- **The reviewer's blind rating** (an AI model, not the owner): on topic 21 of 21, claiming more than the CV: 0 of 21. I2 and I3 met.
- **The CR-93 instruction is approved** for interview prep by the reviewer, at the owner's request. Demo hints, I21 and I22 are still DRAFT.
- **Hint repair:** a "Say" hint that goes on with a capitalised CV phrase now reads "Mention the line: …". On the saved run it changes one hint, S06 Q7.
- Tests first (tests/interview/sayLine.test.ts, invented lines). One of my own cases was wrong (its line lacked a word) and was corrected. Two breaks: both red.
- No paid call. The case study draft in `private/` now gives the rating.

