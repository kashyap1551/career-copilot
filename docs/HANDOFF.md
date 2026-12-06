# Handoff (state on 2026-12-06, CR-41)

## What is live

- Main 4d2be05 (the merge of PR #13, CR-39 and CR-40; no page changed). Before it, e63cbf5 (the merge of PR #12, CR-36 and CR-37) was checked live by the reviewer on 2026-12-05, about 12:50 Berlin time: the board, /plans and the demo board passed. On Vercel: https://career-copilot-theta-seven.vercel.app. Reading your own text needs an access code.
- The demo with invented data, no code and no AI call: https://career-copilot-theta-seven.vercel.app/demo
- Real CVs are let in (the owner's decision, CR-26). The reviewer's live check of the CV step passed on 2026-12-05 (docs/MANUAL-CHECK-9.3.md). No real CV goes into the repository.

## CR-41 (2026-12-06, no AI call, no page changed)

- Branch cr-41-private-drafts, cut from main 4d2be05. **NOT merged.** The owner's rule: a document waiting for his approval lives in `private/`, which git ignores (`.gitignore`, and a line in CLAUDE.md). The business case moved there (git rm of docs/BUSINESS-CASE.md); its two mentions of Germany were removed at his request. The README and the case study now mention it without a link. Older copies stay in the git history and in pull request #12. docs/rounds/CR-41-report.md lists every changed sentence.

## CR-39 and CR-40 (2026-12-06, no AI call)

- Branch cr-39-records, cut from main e63cbf5. **Approved by the reviewer (CR-40) and merged by the reviewer on 2026-12-06 (pull request #13).**
- **Version 2 of the interview pack is shelved** (the reviewer; the table is in DECISIONS 2026-12-06). The live text (pin 18d01ea51c) stays for the launch on Tuesday 8 December. Branch cr-38-pack-v2 stays on GitHub as a record, not merged; its own records (the PLAN-INTERVIEW-PACK section 17) are only there.
- **eval:pack pacing:** at least 65 seconds between starts (as before), longer when Groq's headers ask; after a 429 with a retry-after time, one more try; the total waiting time is printed. No live run. eval-check and demo:pack are unchanged.
- The CR-39 round file's pacing fact was wrong (the eval already waited 65 seconds between starts); the reviewer recorded it as their error, and the decision on version 2 stands on the 13:39 run. Why the later calls failed is still open (DECISIONS).
- CLAUDE.md's retry rule now names the eval:pack exception. Other, older automatic retries exist in the app's calls and in other eval scripts (DECISIONS, CR-40).
- The case study's new paragraph under "The Interview pack" is approved by the reviewer, 2026-12-06.

## The business layer (CR-36 and CR-37, merged)

- The applications board (/applications; in this browser only; status, next-step date, note, filters, CSV), a "People at <company> on LinkedIn" link on the report and the board, two more planned items in the €9 bundle, the business case (in private/ since CR-41), and the case study brought up to date. The demo has a read-only board (/demo/applications) with the LinkedIn button off.
- A saved ad's status, date and note are an optional field of its record (lib/saved/applications.ts); no database upgrade.
- CR-37: the reviewer approved every CR-36 sentence, with one change to the board's privacy claim, and the business case (its arithmetic checked); WORDING_APPROVED_ON 2026-12-05 covers the two new claims.

## The launch push (CR-31 to CR-35, merged)

- Merged by the reviewer on 2026-12-05 (PR #11) and checked live. The Interview pack passed its second eval (docs/PLAN-INTERVIEW-PACK.md sections 15 and 16); its quality notes are there, for later.

## Pins

ad 85357f8fac (instructions 3,347), CV 193e02ee3f (1,496), vocabulary e96370fe4c, READING_VERSION "3", check d8d0785f78 (3,883), every-CV fingerprint c0f9620f98, bullets 5e3da9fa30 (3,011), interview pack 18d01ea51c (3,737).

## Gates

- On cr-41-private-drafts (2026-12-06, CR-41): `npm run verify` green: tsc OK; lint 0 errors, 0 warnings; tests: 249 files, 3,387 passed, 2 skipped; build OK. `npm run e2e` green: 234 passed, and 12 on the demo fixture build.
- The lint gate passes only with 0 errors and 0 warnings (scripts/verifySummary.ts, CR-30).

## Wording

The reviewer approved every sentence of docs/CR-36-CHANGED-SENTENCES.md (CR-37); all earlier words are approved. The five CR-39 case study sentences are approved by the reviewer, 2026-12-06 (CR-40). Waiting: the owner's final look. The business case is in `private/BUSINESS-CASE.md`, not on GitHub, and keeps its "DRAFT for the owner" line until the owner approves it.

## The owner's open steps (before Tuesday 8 December)

1. The access code: the owner does this himself (his words in chat, 2026-12-06); closed here.
2. The final look at the words, where he sees all the new ones (his decision of CR-31, and CR-36's), and the business case.

Later, not a launch step: on fresh Groq allowance and only on the owner's go, a live run of the check, and of the CV bullets with the cut-start rule. No yield with that rule has been measured yet.

## Known limits

See [What is left, and known limits](CASE-STUDY.md#what-is-left-and-known-limits) in the case study. The pack's own: measured once, on eight invented cases; the name check is weak in German; a formal "Sie" that only opens a sentence passes the form-of-address check; an invented hard skill that is on neither list is not caught by the skill check; the board's fit levels do not use the check's answers, which are not saved; no code check proves that advice or an outline is not stretched beyond its CV line.

## Read first

1. [README.md](../README.md)
2. [docs/CASE-STUDY.md](CASE-STUDY.md)
3. The last lines of [docs/DECISIONS.md](DECISIONS.md), and, on the owner's computer only, private/BUSINESS-CASE.md
4. [CLAUDE.md](../CLAUDE.md)

Older state is in [HANDOFF-HISTORY.md](HANDOFF-HISTORY.md). Where the case study or an older record cites "HANDOFF" with a date, a CR number or an item number, it means that file.
