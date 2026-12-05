# Handoff (state on 2026-12-05, CR-37)

## What is live

- Main 96e1fc1 (the merge of PR #11, CR-31 to CR-35; checked live by the reviewer, docs/PLAN-INTERVIEW-PACK.md section 16), on Vercel: https://career-copilot-theta-seven.vercel.app. Reading your own text needs an access code.
- The demo with invented data, no code and no AI call: https://career-copilot-theta-seven.vercel.app/demo
- Real CVs are let in (the owner's decision, CR-26). The reviewer's live check of the CV step passed on 2026-12-05 (docs/MANUAL-CHECK-9.3.md). No real CV goes into the repository.

## The business layer (CR-36)

- Branch cr-36-business (CR-36 and CR-37), cut from main 96e1fc1. **Ready for the reviewer to merge. NOT merged yet;** the live site does not show it. No AI call.
- The applications board (/applications; in this browser only; status, next-step date, note, filters, CSV), a "People at <company> on LinkedIn" link on the report and the board, two more planned items in the €9 bundle, docs/BUSINESS-CASE.md, and the case study brought up to date. The demo has a read-only board (/demo/applications) with the LinkedIn button off.
- A saved ad's status, date and note are an optional field of its record (lib/saved/applications.ts); no database upgrade.
- CR-37: the reviewer approved every CR-36 sentence, with one change to the board's privacy claim, and the business case (its arithmetic checked); WORDING_APPROVED_ON 2026-12-05 covers the two new claims.
- Next: the merge; then the owner's final look at the new words and the business case.

## The launch push (CR-31 to CR-35, merged)

- Merged by the reviewer on 2026-12-05 (PR #11) and checked live. The Interview pack passed its second eval (docs/PLAN-INTERVIEW-PACK.md sections 15 and 16); its quality notes are there, for later.

## Pins

ad 85357f8fac (instructions 3,347), CV 193e02ee3f (1,496), vocabulary e96370fe4c, READING_VERSION "3", check d8d0785f78 (3,883), every-CV fingerprint c0f9620f98, bullets 5e3da9fa30 (3,011), interview pack 18d01ea51c (3,737).

## Gates

- On cr-36-business (2026-12-05, CR-37): `npm run verify` green: tsc OK; lint 0 errors, 0 warnings; tests: 248 files, 3,378 passed, 2 skipped; build OK. `npm run e2e` green: 234 passed, and 12 on the demo fixture build.
- The lint gate passes only with 0 errors and 0 warnings (scripts/verifySummary.ts, CR-30).

## Wording

The reviewer approved every sentence of docs/CR-36-CHANGED-SENTENCES.md (CR-37); all earlier words are approved. Still to come: the owner's final look after the merge. docs/BUSINESS-CASE.md keeps its "DRAFT for the owner" line until then.

## The owner's open steps

1. The final live check, where he sees all the new words (his decision of CR-31, and CR-36's), and the business case.
2. A new access code in Vercel, set by the owner himself before he sends his first real CV. **NOT done.**
3. Later, on fresh Groq allowance and only on the owner's go: a live run of the check, and of the CV bullets with the cut-start rule. No yield with that rule has been measured yet.

## Known limits

See [What is left, and known limits](CASE-STUDY.md#what-is-left-and-known-limits) in the case study. The pack's own: measured once, on eight invented cases; the name check is weak in German; a formal "Sie" that only opens a sentence passes the form-of-address check; an invented hard skill that is on neither list is not caught by the skill check; the board's fit levels do not use the check's answers, which are not saved; no code check proves that advice or an outline is not stretched beyond its CV line.

## Read first

1. [README.md](../README.md)
2. [docs/CASE-STUDY.md](CASE-STUDY.md)
3. The last lines of [docs/DECISIONS.md](DECISIONS.md), and [the business case](BUSINESS-CASE.md)
4. [CLAUDE.md](../CLAUDE.md)

Older state is in [HANDOFF-HISTORY.md](HANDOFF-HISTORY.md). Where the case study or an older record cites "HANDOFF" with a date, a CR number or an item number, it means that file.
