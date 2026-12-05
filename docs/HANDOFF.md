# Handoff (state on 2026-12-05, CR-31)

## What is live

- Main c25f142 (the merge of PR #10, CR-29 and CR-30; the app is as of PR #9), on Vercel: https://career-copilot-theta-seven.vercel.app. Reading your own text needs an access code.
- The demo with invented data, no code and no AI call: https://career-copilot-theta-seven.vercel.app/demo
- Real CVs are let in (the owner's decision, CR-26). The reviewer's live check of the CV step passed on 2026-12-05 (docs/MANUAL-CHECK-9.3.md). No real CV goes into the repository.

## The launch push (ready by Tuesday 8 December 2026)

- Branch cr-31-launch holds all three rounds, CR-31 to CR-33. It is merged once, after CR-33. NOT merged; the live site does not show it.
- CR-31 (no AI call) is built: the short report with "See full report", short notices with "Details", the bundle button that sells nothing, /plans.
- Next: the reviewer reads docs/CR-31-CHANGED-SENTENCES.md and approves docs/PLAN-INTERVIEW-PACK.md; then CR-32 (the Interview pack, and the new tick words).

## Pins

ad 85357f8fac (instructions 3,347), CV 193e02ee3f (1,496), vocabulary e96370fe4c, READING_VERSION "3", check d8d0785f78 (3,883), every-CV fingerprint c0f9620f98, bullets 5e3da9fa30 (3,011).

## Gates

- On cr-31-launch (2026-12-05, CR-31): `npm run verify` green: tsc OK; lint 0 errors, 0 warnings; tests: 229 files, 3,203 passed, 2 skipped; build OK. `npm run e2e` green: 202 passed, and 8 on the demo-bullets fixture build.
- The lint gate passes only with 0 errors and 0 warnings (scripts/verifySummary.ts, CR-30).

## Wording

DRAFT, waiting for the reviewer: the CR-31 words (lib/shell/launchWording.ts; list in docs/PLAN-EVERY-CV.md and docs/CR-31-CHANGED-SENTENCES.md). The tick still says "I have read this" while the full notice is now behind "Details".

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
