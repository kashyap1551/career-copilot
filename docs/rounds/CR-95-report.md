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
- **Interview prep:** the last paid run (CR-94) has no blind rating yet.
- The CR-88 gap rerun was run ($0.039), but HANDOFF still listed it as left. Corrected.
- Paid runs for CR-87 to CR-94: $0.654 in all.
- After a switch goes on, `npm run smoke:live` needs the same switch set in front of it, or it reports different words.

## Not checked

SWITCH-ON.md has not been followed on the live site: nothing is merged or switched on.
