# Handoff (state on 2026-12-05, CR-38)

## What is live

- Main e63cbf5 (the merge of PR #12, CR-36 and CR-37), on Vercel: https://career-copilot-theta-seven.vercel.app. Reading your own text needs an access code.
- Pull request #12 (CR-36 and CR-37, 5 commits) was merged by the reviewer on 2026-12-05 after all 6 checks passed: merge commit e63cbf5125ce0400d1eacf4d82cf29ea519c47e6. **Live check by the reviewer,** about 12:50 Berlin time, the owner's Chrome: /applications shows "No saved ads yet. ..." and the no-profile line; /plans lists the six bundle items, with the two new ones; /demo, then "Applications", shows the demo board: All (10), To apply (6), Applied (1), Interview (1), Offer (1), Closed (1); Insight Analyst is "Applied", next step 2026-12-11, note "Sent the CV on the company's job page."; its LinkedIn link is off, with its note. **Passed.** The owner's final look is still to come.
- The demo with invented data, no code and no AI call: https://career-copilot-theta-seven.vercel.app/demo
- Real CVs are let in (the owner's decision, CR-26). The reviewer's live check of the CV step passed on 2026-12-05 (docs/MANUAL-CHECK-9.3.md). No real CV goes into the repository.

## Interview pack, version 2 (CR-38)

- Branch cr-38-pack-v2, cut from main e63cbf5. **NOT merged, and to be merged only after the new eval run passes every line;** until then the live pin stays 18d01ea51c. No AI call by Claude Code.
- A new instruction text (points are advice, no weak lines, conditional plans, no praise), new check P12 ("praise the CV line does not show"), new pass lines 7 (repeats: at most 1 in 4) and 8 (no promise, no "soon"). docs/PLAN-INTERVIEW-PACK.md section 17, with a replay of the saved runs: run 2 would fail line 7 (24 of 53).
- Next: the reviewer reads the new instruction text; the owner runs the eval; the reviewer reads it. After a passing run and the merge, the owner runs demo:pack again (a later round).

## The business layer (CR-36 and CR-37, merged)

- The applications board (/applications; in this browser only; status, next-step date, note, filters, CSV), a "People at <company> on LinkedIn" link on the report and the board, two more planned items in the €9 bundle, docs/BUSINESS-CASE.md, and the case study brought up to date. The demo has a read-only board (/demo/applications) with the LinkedIn button off.
- A saved ad's status, date and note are an optional field of its record (lib/saved/applications.ts); no database upgrade.
- CR-37: the reviewer approved every CR-36 sentence, with one change to the board's privacy claim, and the business case (its arithmetic checked); WORDING_APPROVED_ON 2026-12-05 covers the two new claims.
- Still to come: the owner's final look at the new words and the business case.

## The launch push (CR-31 to CR-35, merged)

- Merged by the reviewer on 2026-12-05 (PR #11) and checked live. The Interview pack passed its second eval (docs/PLAN-INTERVIEW-PACK.md sections 15 and 16); its quality notes are there, for later.

## Pins

ad 85357f8fac (instructions 3,347), CV 193e02ee3f (1,496), vocabulary e96370fe4c, READING_VERSION "3", check d8d0785f78 (3,883), every-CV fingerprint c0f9620f98, bullets 5e3da9fa30 (3,011), interview pack 18d01ea51c (3,737) on main and live; on cr-38-pack-v2: 0dfe9f9f7a (4,486).

## Gates

- On cr-38-pack-v2 (2026-12-05, CR-38): `npm run verify` green: tsc OK; lint 0 errors, 0 warnings; tests: 250 files, 3,395 passed, 2 skipped; build OK. `npm run e2e` green: 234 passed, and 12 on the demo fixture build.
- The lint gate passes only with 0 errors and 0 warnings (scripts/verifySummary.ts, CR-30).

## Wording

The reviewer approved every sentence of docs/CR-36-CHANGED-SENTENCES.md (CR-37); all earlier words are approved. Still to come: the owner's final look after the merge. docs/BUSINESS-CASE.md keeps its "DRAFT for the owner" line until then.

## The owner's open steps

1. **The eval of pack version 2,** on branch cr-38-pack-v2, after the reviewer has read the new instruction text (8 calls, about 9 minutes, about 37,000 tokens): `AI_ENABLED=true PACK_EVAL_GO=yes EXPECT_REQUEST_HASH=0dfe9f9f7a EXPECT_INSTRUCTIONS_LEN=4486 npm run eval:pack`. Paste the output to the reviewer. A stopped run is not repeated.
2. The final live check, where he sees all the new words (his decision of CR-31, and CR-36's), and the business case.
3. A new access code in Vercel, set by the owner himself before he sends his first real CV. **NOT done.**
4. Later, on fresh Groq allowance and only on the owner's go: a live run of the check, and of the CV bullets with the cut-start rule. No yield with that rule has been measured yet.

## Known limits

See [What is left, and known limits](CASE-STUDY.md#what-is-left-and-known-limits) in the case study. The pack's own: measured once, on eight invented cases; the name check is weak in German; a formal "Sie" that only opens a sentence passes the form-of-address check; an invented hard skill that is on neither list is not caught by the skill check; the board's fit levels do not use the check's answers, which are not saved; the praise check knows its list of words only; no code check proves that advice or an outline is not stretched beyond its CV line.

## Read first

1. [README.md](../README.md)
2. [docs/CASE-STUDY.md](CASE-STUDY.md)
3. The last lines of [docs/DECISIONS.md](DECISIONS.md), and [the business case](BUSINESS-CASE.md)
4. [CLAUDE.md](../CLAUDE.md)

Older state is in [HANDOFF-HISTORY.md](HANDOFF-HISTORY.md). Where the case study or an older record cites "HANDOFF" with a date, a CR number or an item number, it means that file.
