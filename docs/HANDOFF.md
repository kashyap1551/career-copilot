# Handoff (state on 2026-12-05, CR-30)

## What is live

- Main 8e5a831 (the merge of PR #9, CR-26 to CR-28), on Vercel: https://career-copilot-theta-seven.vercel.app. Reading your own text needs an access code.
- The demo with invented data, no code and no AI call: https://career-copilot-theta-seven.vercel.app/demo
- Real CVs are let in (the owner's decision, CR-26). The reviewer's live check of the CV step passed on 2026-12-05 (docs/MANUAL-CHECK-9.3.md). No real CV goes into the repository.
- CR-29 and CR-30 (records, this short file, the old lint warnings, a lint gate that allows none; no app code, no AI call) are on branch cr-29-handoff. Merging needs the owner's go.

## Pins

ad 85357f8fac (instructions 3,347), CV 193e02ee3f (1,496), vocabulary e96370fe4c, READING_VERSION "3", check d8d0785f78 (3,883), every-CV fingerprint c0f9620f98, bullets 5e3da9fa30 (3,011).

## Gates

- `npm run verify` on cr-29-handoff (2026-12-05): tsc OK; lint 0 errors, 0 warnings; tests: 225 files, 3,177 passed, 2 skipped; build OK.
- Browser tests: green in CI on PR #9; not run again in CR-29 or CR-30.
- The lint gate passes only with 0 errors and 0 warnings (scripts/verifySummary.ts, CR-30).

## Wording

Nothing is DRAFT. A new or changed sentence a person can read is DRAFT until the owner approves it (the list is in docs/PLAN-EVERY-CV.md).

## The owner's open steps

1. A new access code in Vercel, set by the owner himself before he sends his first real CV. **NOT done.**
2. Later, on fresh Groq allowance and only on the owner's go: a live run of the check, and of the CV bullets with the cut-start rule. No yield with that rule has been measured yet.

## Known limits

See [What is left, and known limits](CASE-STUDY.md#what-is-left-and-known-limits) in the case study.

## Read first

1. [README.md](../README.md)
2. [docs/CASE-STUDY.md](CASE-STUDY.md)
3. The last lines of [docs/DECISIONS.md](DECISIONS.md)
4. [CLAUDE.md](../CLAUDE.md)

Older state is in [HANDOFF-HISTORY.md](HANDOFF-HISTORY.md). Where the case study or an older record cites "HANDOFF" with a date, a CR number or an item number, it means that file.
