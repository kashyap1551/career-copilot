# Handoff (state on 2026-12-05, CR-32)

## What is live

- Main c25f142 (the merge of PR #10, CR-29 and CR-30; the app is as of PR #9), on Vercel: https://career-copilot-theta-seven.vercel.app. Reading your own text needs an access code.
- The demo with invented data, no code and no AI call: https://career-copilot-theta-seven.vercel.app/demo
- Real CVs are let in (the owner's decision, CR-26). The reviewer's live check of the CV step passed on 2026-12-05 (docs/MANUAL-CHECK-9.3.md). No real CV goes into the repository.

## The launch push (ready by Tuesday 8 December 2026)

- Branch cr-31-launch holds all three rounds, CR-31 to CR-33. It is merged once, after CR-33. NOT merged; the live site does not show it.
- CR-31 (approved by the reviewer): the short report, short notices, the bundle button that sells nothing, /plans.
- CR-32 (no real AI call): the Interview pack, built and tested with a stand-in AI (docs/PLAN-INTERVIEW-PACK.md section 11); new tick words; the demo shows "No prepared pack for this ad.".
- The first eval of the pack (the owner, 2026-12-05): **pass line 5 NOT MET, 1 of 8** (docs/PLAN-INTERVIEW-PACK.md section 12).
- CR-33 (no AI call): the fixes (section 13): language and "du"/"Sie" decided by code, each question names its requirement, checks P9 and P10, line references, causes in the review sheet, the AI service's error type and code recorded. New instruction text and pin.
- Next: the reviewer reads the new instruction text (lib/ai/writePack.ts) and the DRAFT words; the owner runs the eval again; the reviewer reads it; then demo:pack; then CR-34 (which also tells the first eval in the case study).

## Pins

ad 85357f8fac (instructions 3,347), CV 193e02ee3f (1,496), vocabulary e96370fe4c, READING_VERSION "3", check d8d0785f78 (3,883), every-CV fingerprint c0f9620f98, bullets 5e3da9fa30 (3,011), interview pack 18d01ea51c (3,737).

## Gates

- On cr-31-launch (2026-12-05, CR-33): `npm run verify` green: tsc OK; lint 0 errors, 0 warnings; tests: 242 files, 3,329 passed, 2 skipped; build OK. `npm run e2e` green: 218 passed, and 12 on the demo fixture build.
- The lint gate passes only with 0 errors and 0 warnings (scripts/verifySummary.ts, CR-30).

## Wording

DRAFT, waiting for the reviewer: the CR-32 and CR-33 words listed in docs/CR-32-CHANGED-SENTENCES.md sections 3 and 4. The CR-31 words are approved.

## The owner's open steps

1. **The second eval of the pack**, typed by the owner on this branch, after the reviewer has read the new instruction text (8 calls, about 9 minutes, about 36,000 tokens): `AI_ENABLED=true PACK_EVAL_GO=yes EXPECT_REQUEST_HASH=18d01ea51c EXPECT_INSTRUCTIONS_LEN=3737 npm run eval:pack`. Paste the output to the reviewer. Pass lines: docs/PLAN-INTERVIEW-PACK.md section 9, unchanged. A stopped run is not repeated.
2. **Only after the reviewer has read the eval:** the demo's packs (3 calls, about 3 minutes, about 13,000 tokens): `AI_ENABLED=true DEMO_PACK_GO=yes npm run demo:pack`. Afterwards PD2, PK32-4 and the demo's stored words need updating (the round after).
3. A new access code in Vercel, set by the owner himself before he sends his first real CV. **NOT done.**
4. Later, on fresh Groq allowance and only on the owner's go: a live run of the check, and of the CV bullets with the cut-start rule. No yield with that rule has been measured yet.

## Known limits

See [What is left, and known limits](CASE-STUDY.md#what-is-left-and-known-limits) in the case study (it does not name the Interview pack yet). The pack's own: no yield or quality is measured; the name check is weak in German; no code check proves that advice or an outline is not stretched beyond its CV line.

## Read first

1. [README.md](../README.md)
2. [docs/CASE-STUDY.md](CASE-STUDY.md)
3. The last lines of [docs/DECISIONS.md](DECISIONS.md)
4. [CLAUDE.md](../CLAUDE.md)

Older state is in [HANDOFF-HISTORY.md](HANDOFF-HISTORY.md). Where the case study or an older record cites "HANDOFF" with a date, a CR number or an item number, it means that file.
