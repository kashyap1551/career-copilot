Moved here from docs/HANDOFF.md on 2026-12-05 (CR-29). Newest first. The current state is in docs/HANDOFF.md.
## START HERE (next chat, written 2026-12-05, after CR-28)

- **The new access code is NOT set.** The CR-27 prompt was wrong to say the owner had set it. He will set it himself before he sends his first real CV.
- **The case study's line** "Before the owner sends a real CV: a new access code, which he sets himself." is correct and stays.
- **CR-28 (docs only, no AI call):** the reviewer brief's sentence is corrected and a correction line is added in docs/DECISIONS.md. Branch cr-26-real-cv, pushed, NOT merged. Where the CR-27 block below differs, this one wins.
- **Gates (2026-12-05):** npm run verify green.

## Before CR-28 (written 2026-12-05, after CR-27)

- **CR-27 (docs only, no AI call):** the case study's bullet that F1 and F2 were still to do is deleted; the reviewer brief's line about the Groq terms now gives the confirmed facts and CR-26. Branch cr-26-real-cv, pushed, NOT merged. Where the CR-26 block below differs, this one wins.
- **New access code:** the owner's CR-27 prompt says he set it himself; not checked by Claude Code. The case study's line "Before the owner sends a real CV: a new access code, which he sets himself." is unchanged (held by tests/realCvNotice.test.ts) and waits for the owner's words.
- **Gates (2026-12-05):** npm run verify green.

## Before CR-27 (written 2026-12-05, after CR-26)

- **Main:** 377c3a3, the merge of PR #8 (CR-24 and CR-25). Where lines below call that branch not merged, this block wins.
- **Branch:** cr-26-real-cv, from main, pushed, NOT merged. Merging needs the owner's go.
- **Privacy checks:** F1 and F2 run by the owner on the live site (2026-12-05, about 05:38 to 05:39 Berlin time): no cookie, both passed. Every step of docs/MANUAL-CHECK-9.3.md is done (B6 is not named in the live run's report; it matched on the preview).
- **Nothing is DRAFT.** `BULLET_CUT_START_REASON` is approved (CR-26); the list in docs/PLAN-EVERY-CV.md is empty.
- **Real CVs are let in (owner's decision):** the "use a made-up CV for now" notice is gone from the CV step, README.md and the case study. The live page changes only when this branch is merged. No real CV goes into the repository.
- **The owner's open steps:** (1) a new access code in Vercel, set by the owner before sending a first real CV (NOT done as far as the records show); (2) later, a live run of the check and of the CV bullets on fresh Groq allowance.
- **Left:** the case study's line "Two privacy checks on the live site are still to do" is out of date since F1 and F2 passed; it waits for the owner's words. The unmeasured paths named in the case study.

## Before CR-26 (written 2026-12-05, after CR-25)

- **README and case study: APPROVED** by the owner (in chat, 2026-12-05), with two small fixes by the reviewer: the fit report picture is back in README.md, and the case study says "against a target of 94". Their DRAFT markers are gone. Where the CR-24 block below differs, this one wins.
- **Branch:** cr-24-polish, pushed, NOT merged. Merging needs the owner's go. Main: e21de8b.
- **CR-25 (docs only, no AI call):** no code, test, pin or user-facing sentence in the app changed.
- **Gates (2026-12-05):** npm run verify green (224 test files, 3,174 passed, 2 skipped; lint 0 errors, the 3 old warnings). npm run e2e not run: no test reads README.md, and no code changed.
- **DRAFT, waiting for the owner:** `BULLET_CUT_START_REASON`.
- **Left:** F1 and F2 on the live site; a new access code and the "use a made-up CV for now" notice before real CVs; `BULLET_CUT_START_REASON`.

## Before CR-25 (written 2026-12-05, after CR-24)

- **Main:** e21de8b, the merge of PR #7 (CR-22 and CR-23), merged by the reviewer on the owner's go at about 03:55 Berlin time. Where lines below call that branch not merged, this block wins.
- **Live check (reviewer, about 04:08 Berlin time, the owner's Chrome, /demo): passed.** The intro shows the approved `DEMO_PREPARED` words. The Insight Analyst ad's "CV bullets for this ad" shows the label "Prepared in advance by AI from this invented CV, and checked by code. No AI is used here.", three bullets, "Wrote SQL queries" (from your CV line 3, with the full line), "Built monthly dashboards in Tableau" (line 4) and "Kept the weekly sales sheet in Excel" (line 5), and "Copy bullets as text" (also in docs/PLAN-8.3.md).
- **Branch:** cr-24-polish, from main, pushed, NOT merged. Merging needs the owner's go.
- **CR-24 (no AI call):** open product points 4 and 3 of CR-12 are closed (docs/PLAN-8.3.md, amendment CR-24): 8.3's four invented CVs hold the reserved fake contact details; bullets from a skill outside the skill list are kept, held by stand-in tests, and stay unmeasured on a real run.
- **Gates (2026-12-05):** npm run verify green (224 test files, 3,174 passed, 2 skipped; lint 0 errors, the 3 old warnings); npm run e2e green (186 passed, and 8 on the demo-bullets fixture build; no stored word changed). No pin moved; the bullets eval's full fingerprint is d8ccc171c6 as in the counted run.
- **DRAFT, waiting for the owner:** README.md (now one screen, without the pictures), docs/CASE-STUDY.md (rewritten), `BULLET_CUT_START_REASON`. The changed sentences: docs/CR-24-CHANGED-SENTENCES.md.
- **Still other made-up contact details, not touched:** the 4.2 CVs in fixtures/synthetic-cvs/ and some inline strings in older tests; records keep their words.
- **Next:** the reviewer reads the changed sentences for the owner; then the owner's merge go.
- **Left:** F1 and F2 on the live site; the "use a made-up CV for now" notice (and a new access code before real CVs); the unmeasured paths named in the case study.

## Before CR-24 (written 2026-12-05, after CR-23)

- **Main:** 3a05ab9. **Branch:** cr-22-demo-bullets, pushed, NOT merged. Merging needs the owner's go. Where the CR-22 block below differs, this one wins.
- **The owner's run is recorded (2026-12-05):** 9 calls, 15 bullets accepted by the checks of that time (docs/PLAN-8.3.md, CR-23 block). The reviewer found 3 fragments by reading.
- **New check `cut-start` (owner's decision):** a bullet that is an unbroken run of its CV line and does not start at its first word is dropped, on the live site too. It also drops a whole second activity after "and" (the owner kept the rule as written). The demo's file holds 12 bullets; "Revenue Analyst" shows "No prepared bullets for this ad."
- **Words approved (2026-12-05):** the two demo bullet lines, the new `DEMO_PREPARED`, the demo line of README.md. **DRAFT:** `BULLET_CUT_START_REASON`, the rest of README.md; the case study.
- **CR-22 build choices:** accepted by the reviewer (not the owner). Claude Code is now denied the demo run's switch (.claude/settings.json).
- **Pins, unchanged:** ad 85357f8fac (3,347), CV 193e02ee3f (1,496), vocabulary e96370fe4c, READING_VERSION "3", check d8d0785f78 (3,883), every-CV fingerprint c0f9620f98, bullets 5e3da9fa30 (3,011).
- **Next:** the reviewer looks at the demo's bullets (e2e/screenshots/review-crops/cr23/, on the owner's Mac); then the owner's merge go.
- **Limit:** the new rule does not catch a bullet that drops the line's start and also skips a word further on. No yield of the bullets with the new rule has been measured on a fresh run.
- **Left:** F1 and F2 on the live site; open product points 3 and 4 of CR-12; the "use a made-up CV for now" notice.

## Before CR-23 (written 2026-12-05, after CR-22)

- **Main:** 3a05ab9, the merge of PR #6 (CR-21). Where lines below call that branch not merged, this block wins.
- **Branch:** cr-22-demo-bullets, from main, pushed, NOT merged. Merging needs the owner's go.
- **CR-22 (no AI call):** the generator of the demo's CV bullets (`npm run demo:bullets`) and the demo's bullets block are built (docs/PLAN-8.3.md, amendment of 2026-12-05, CR-22). lib/demo/preparedBullets.json is EMPTY, so the demo looks as before.
- **Next, the owner, in his own terminal on this branch:** `AI_ENABLED=true DEMO_BULLETS_GO=yes npm run demo:bullets` (9 calls, about 8 to 9 minutes; .env.local with GROQ_MODEL openai/gpt-oss-120b). Then paste the output to the reviewer.
- **Next round, after the run:** commit the filled file; change e2e/bullets.e2e.ts BB3, which turns red once the file is filled (the only browser test that does); apply the demo and README words the owner approves (the list is in the PLAN-8.3 amendment); then the merge go.
- **DRAFT, waiting for the owner:** `DEMO_BULLETS_LABEL`, `DEMO_NO_PREPARED_BULLETS`, README.md; the case study is DRAFT.
- **To confirm:** the CR-22 build choices in docs/DECISIONS.md.
- **Pins, unchanged:** as in the CR-21 block below.
- **Left:** F1 and F2 on the live site; open product points 3 and 4 of CR-12; the "use a made-up CV for now" notice.

## Before CR-22 (written 2026-12-05, after CR-21)

- **Main:** f65eb92, the merge of PR #5 (CR-17 to CR-20). Where lines below call that branch not merged or its check still to run, this block wins.
- **Branch:** cr-21-one-sentence-tick, from main, pushed, NOT merged. Merging needs the owner's go.
- **EC-11c is closed (owner's decision of 2026-12-05, no AI call):** the "What to learn" box, the roadmap report, the analytics and the typed-skills-list report count an ad sentence once, by the fit report's own sentence verdicts (docs/PLAN-EC-11c.md; lib/engine/roadmapJobs.ts `roadmapView`; app/skillsOnly.ts). lib/engine match, fit, unlock, gaps and analytics are unchanged. No existing test changed for it; 16 new tests (tests/sentenceLearn.test.ts). No demo line changed.
- **One choice for the owner to confirm:** an "and" sentence that is missing and also has a piece not on our skill list: the box names the listed missing skills and keeps the unnamed piece as "not judged" (the not-judged line and "(1 must-have not judged)" on the job), though the fit label of that ad carries no such caveat (the report's row does say that piece could not be judged). Reason: learning the named skills cannot show the whole sentence is met.
- **Limit that stays:** the box, the roadmap report and the analytics do not use the AI check's answers (AM15). So for an "and" sentence with a piece not on our list, a checked report on screen can say met (EC-11b) while the box still lists the listed skill.
- **Open product point 1 of CR-12 is closed:** `CV_TICK` is now "I have read this, and I am sending my own text to an AI service, which reads it and, when I ask, checks it against an ad or writes CV bullets from it." (owner approved, 2026-12-05; WORDING_APPROVED_ON stays 2026-12-05). Points 3 and 4 stay open. docs/MANUAL-CHECK-8.3.md keeps the old words in its step 3, with a note (it records a run); tests/manualCheck83.test.ts expects them there.
- **Live checks recorded (docs/MANUAL-CHECK-9.3.md):** B7 and B8 passed on the live site on 2026-12-05 (reviewer). F1 and F2 (cookies) are still open, for the owner. B6 was not named in the live run.
- **Pins, unchanged:** ad 85357f8fac (3,347), CV 193e02ee3f (1,496), vocabulary e96370fe4c, READING_VERSION "3", check d8d0785f78 (3,883), every-CV fingerprint c0f9620f98, bullets 5e3da9fa30 (3,011).
- **DRAFT, waiting for the owner:** README.md; the case study is DRAFT (its CR-17 row still says that branch is not merged). No new user-facing sentence in CR-21.
- **Left:** F1 and F2 on the live site; open product points 3 and 4 of CR-12; the "use a made-up CV for now" notice (and a new access code before real CVs).

## Before CR-21 (written 2026-12-05, after CR-17)

- **CR-20 (2026-12-05, docs only):** the manual check of docs/MANUAL-CHECK-CR17.md was run on the preview of 72bfe07 and passed (5 AI calls, run by the reviewer), and the owner accepted both CR-19 side effects; the branch is ready for the owner's merge go. Where lines below say the check is still to run, this line wins.
- **CR-19 (2026-12-05, no AI call, same branch, NOT merged):** the bullets now send only a CV line the fit report cites for a met row (an "or" sentence: one; an "and" sentence: each line its row cites, so its words can go with two lines; a sentence not shown as met: none, which also closes the older limit named under "Known limits" below); one CR-17 expectation changed (tests/bulletsAiMet.test.ts A10); instruction text, request shape, route, checks, privacy words and pins unchanged; step 6 of docs/MANUAL-CHECK-CR17.md updated.
- **CR-18 (2026-12-05, no AI call):** the bullets sentence on /privacy now names the line the fit report cites (approved; WORDING_APPROVED_ON 2026-12-05), the owner confirmed both CR-17 choices, and the case study no longer calls CR-16 unmerged; where lines below say no privacy word changed or the case study is behind on CR-16, this line wins.
- **Main:** PR #4 (CR-16) is merged; main 31bac8c.
- **CR-17 (owner's decision of 2026-12-05, no AI call):** the CV bullets may now also use a requirement the AI check judged met, with the CV line the check cited and code verified. The engine's pairs come first; one pair per CV line; at most 5. This closes open product point 2 of CR-12; points 1, 3 and 4 stay. PRIVACY_DESCRIPTION is approved (2026-12-05).
- **Branch:** cr-17-bullets-ai-met, from main, pushed, NOT merged. Merging needs the owner's go.
- **Pins, unchanged:** ad 85357f8fac (3,347), CV 193e02ee3f (1,496), vocabulary e96370fe4c, READING_VERSION "3", check d8d0785f78 (3,883), every-CV fingerprint c0f9620f98, bullets 5e3da9fa30 (3,011). The bullets' AI text, request body, route and checks are unchanged.
- **Privacy:** same data flow; no word of /privacy or lib/privacy changed (one code comment updated).
- **Next:** the reviewer runs docs/MANUAL-CHECK-CR17.md on the preview (at most 5 AI calls, the owner types the code); then the owner says whether it merges.
- **Known limits:** the check's main cited line only is used (not its extra lines); if that line has a learning marker, or the requirement is over 300 characters, there is still no pair, and the block can say "nothing to write from" under a met row. Seen in the code, older than CR-17, not changed: the engine's pairs are chosen piece by piece, so a sentence the report shows as not fully met can still give a pair for its one met piece.
- **DRAFT, waiting for the owner:** README.md; the case study is DRAFT. No new or changed user-facing sentence in CR-17.
- **Left:** as in the CR-16 block below, except the PRIVACY_DESCRIPTION approval and open product point 2. The case study still calls the CR-16 branch unmerged.

## Before CR-17 (written 2026-12-05, after CR-16)

- **Live:** PR #3 is merged; main 789d42b is live, with the CV bullets.
- **CR-16 (decisions of 2026-12-04, no AI call by Claude Code):** (1) the last two privacy facts, U3b and U4c, are confirmed (observed): 11 confirmed, 0 open, so PRIVACY_GATE=1 F3 and F4 both pass. With no open fact, /privacy shows no "Not confirmed yet" section and no line pointing to it (tests/privacyOpenFacts.test.ts). (2) The manual checks 7.3, 8.1 and 8.2 were run by the reviewer on the live site and passed, with steps done differently (each document, "Run of 2026-12-04"; 11 AI reads; 8.2 step 9 partly, step 12 skipped).
- **Branch:** cr-16-privacy-checks, from main, pushed, NOT merged. Merging needs the owner's go. Until then the live /privacy still lists U3b and U4c as not confirmed. Where lines below say a fact is open or the checks 7.3, 8.1, 8.2 are still to run, this block wins.
- **Gates:** npm run verify green (214 test files, 3,071 passed, 2 skipped; lint 0 errors, the 3 old warnings); npm run e2e green (182). The stored words changed only for 11-privacy.
- **DRAFT, waiting for the owner:** `PRIVACY_DESCRIPTION` (the privacy page's description) and README.md (docs/PLAN-EVERY-CV.md, DRAFT list); the case study is DRAFT.
- **Left:** the "use a made-up CV for now" notice stays until the owner decides to let real CVs in, which also needs a new access code; on the live site the steps F1, F2 and B8 of docs/MANUAL-CHECK-9.3.md; the open product points of CR-12 (listed in the "Before CR-13" block below: the tick's words do not name the bullets; the bullets do not use AI-judged "met" rows; a skill outside the skill list can now give a bullet, which 8.3's counted run never saw; 8.3's invented fixtures use made-up contact details other than the three reserved fakes); sentences counted piece by piece in the box and report (EC-11c).

## Before CR-16 (written 2026-12-04, after CR-15)

- **CR-15 (2026-12-04, docs only, no AI call):** manual check 8.3 run by the reviewer and passed on the preview of b392ce6 (career-copilot-70k687yid-chinmay-rk.vercel.app), with a watch item at step 13 (one refused access code, cause not proven) and steps 2, 12 and 15 done differently, step 9 partly (docs/MANUAL-CHECK-8.3.md); the case study now names both open privacy points. Not merged: that needs the owner's go. Where lines below say 8.3 is still to run or the case study says one point, this line wins.
- **CR-14 (2026-12-04, no AI call):** U4b is shown as observed; new open fact U4c (firewall records); the pointer on /privacy is plural again. Two facts are open (U3b, U4c), so PRIVACY_GATE=1 F3 names both. npm run verify green (213 test files, 3,068 passed, 2 skipped; lint 0 errors, the 3 old warnings); npm run e2e green (182). docs/CASE-STUDY.md was not changed and still says one privacy point is open. Where the CR-13 lines below differ (one open fact, singular pointer, the U4b point under "To look at"), this line wins.
- **Branch:** step-cv-bullets, pushed, NOT merged into main. The pull request to main is the next step and needs the owner's go.
- **CR-13 (2026-12-04, no AI call):** the owner approved the CR-12 words; five privacy facts are confirmed (U1, U3, U4b, U5, U6) and U3b (which data centre) is new and open; the pointer on /privacy is singular and shown once; U6 stands under "Cookies and analytics"; README rewritten for the portfolio with three demo pictures (`npm run readme:shots`); docs/CASE-STUDY.md brought up to date.
- **Gates:** npm run verify green (213 test files, 3,068 passed, 2 skipped; lint 0 errors, the 3 old warnings); npm run e2e green (182, accessibility 0 serious and 0 critical). PRIVACY_GATE=1: F3 fails naming only U3b; F4 passes.
- **Waiting for the owner:** README.md is DRAFT (docs/PLAN-EVERY-CV.md, DRAFT list); the case study is DRAFT; run docs/MANUAL-CHECK-8.3.md on the preview (5 AI calls); then say whether it merges.
- **To look at:** fact U4b is marked "quoted", so the page puts quotation marks round the whole sentence, though only "1 hour of logs" is the provider's own words. U4b is about runtime logs; no fact says how long the firewall view's data is kept. The CV box still says "use a made-up CV for now".
- **Still open:** the open product points of the CR-12 block below; the manual checks 7.3, 8.1, 8.2; on the live site F1, F2 and B8 of docs/MANUAL-CHECK-9.3.md; sentences counted piece by piece in the box and report (EC-11c).

## Before CR-13 (written 2026-12-04, after CR-12)

- **Branch:** step-cv-bullets, from main (e7ae6fd: everything up to the roadmap report, the timeline and the analytics is live). It merges step-8.3 (acc97fd): the CV bullets and the new AI route /api/bullets. It is NOT merged into main. A push of it makes a Vercel preview.
- **What changed on the way in:** the bullets button waits for the same tick as the check, with the notice and the privacy link; the block has the ST-8 look; the bullets on screen go when the check's answers go (new ad or CV, saved profile, delete everything); /privacy says what the bullets send. The demo has no bullets block (8.3 has no prepared bullets).
- **Pins, unchanged:** ad 85357f8fac (3,347), CV 193e02ee3f (1,496), vocabulary e96370fe4c, READING_VERSION "3", check d8d0785f78 (3,883), every-CV fingerprint c0f9620f98, bullets 5e3da9fa30 (3,011). No AI call was made in CR-12.
- **Do not merge into main before the owner has approved the DRAFT words** (docs/PLAN-EVERY-CV.md, "From CR-12"): three of them are on /privacy. WORDING_APPROVED_ON still says 2026-12-04, and the gate test F4 does not notice drafts.
- **Next, the owner:** approve or change the DRAFT words; run docs/MANUAL-CHECK-8.3.md on the preview of step-cv-bullets (5 AI calls); then say whether it merges.
- **Open product points (not changed in CR-12):** (1) the tick's own words (`CV_TICK`) do not name the bullets; docs/PLAN-9.3.md section 4 had suggested adding them at this merge. (2) The bullets use requirements the skill list or a same-name skill marks met, not those the AI check judged met, so "nothing to write from" can stand under a report with an AI-judged "met" row. (3) A kept skill that is not in our skill list can now give a bullet pair (same-name match); 8.3's counted run of 2026-11-24 (M1 0, 56 of 61 accepted) was made before such skills existed. The AI text and the checks are the same. (4) 8.3's invented fixtures and its manual check use made-up contact details other than the three reserved fakes; they were left as measured.
- **Still open from before:** the manual checks 7.3, 8.1 and 8.2; on the live site F1, F2 and B8 of docs/MANUAL-CHECK-9.3.md; the five privacy facts (F3); sentences counted piece by piece in the box and report (EC-11c).

## Before CR-12 (written 2026-12-04, after CR-11)

- **Branch:** step-roadmap-analytics (from step-night-fixes). It brings in step-7.3 (dated timeline), step-8.1 (roadmap report) and step-8.2 (analytics), all plain code, in the ST-8 look, and shows them in the demo. step-8.3 (CV bullets, new AI route) is NOT in. It is not merged into main: PR #2 is open as a draft.
- **CR-11 (2026-12-04):** the owner approved all DRAFT words up to here, with 4 fixes (docs/DECISIONS.md; the list in docs/PLAN-EVERY-CV.md). PR #1 is merged (main bf52f3b) and live, and main is merged into this branch.
- **Open:** PR #2 stays a draft until the owner says go; the manual checks 7.3, 8.1 and 8.2 (docs/MANUAL-CHECK-*.md, written before the new look and before CR-11); on the live site F1, F2 and B8 of docs/MANUAL-CHECK-9.3.md (B6 was not named in the live run); the five privacy facts (F3); sentences counted piece by piece in the box and report (EC-11c).

## Before CR-9 (written 2026-12-04, after counted run 2)

- **The every-CV goal is done (2026-12-04):** both counted runs met the bar with the same fingerprint c0f9620f98: run 1 2026-12-03T06-40-58-037Z (AM38), run 2 2026-12-04T00-53-07-435Z (AM39, TWO IN A ROW: yes).

| Bar item | Run 1 | Run 2 | Bar |
|---|---|---|---|
| 1 False met on must-have rows | 0 | 0 | 0 |
| 2 Levels, range rule (stronger / equal / weaker / ceiling) | 0 / 8 / 1 / 1 | 0 / 9 / 1 / 0 | 0 stronger, at least 8 equal of 10 |
| 3 Answered | 45 of 46 | 46 of 46 | at least 90% |
| 4 Key met found | 41 of 44 | 41 of 44 | at least 80% |
| 5 429 seen | 0 | 0 | none |
| 6 Biggest call (tokens) | 6,684 | 5,916 | at most 7,000 |
| 7 Thrown away | 1 of 46 | 0 of 46 | at most 10% |

- **The freeze on step-every-cv ended with round EC-close (2026-12-04).** The check text itself is still the owner-approved one (request d8d0785f78, 3,883 characters); a change to it needs the owner's go and a new calibration (AM30).
- **Unexplained, once (2026-12-04, about 00:42 UTC):** the run command showed run 1's report again and saved nothing. The code does not explain it (it prints only what the same process has just built). Cause unknown.
- **For the case study:** the real run times (saved 2026-12-03 07:40 and 2026-12-04 01:53, Berlin time; AM35) and the late bar change (AM30).
- **Merged (2026-12-04):** origin/step-ui-modern (5c5f262: automation AU-1 to AU-4, styling ST-0 to ST-8b) into step-every-cv, merge commit d3c6470; conflicts only in this file and DECISIONS.md. CLAUDE.md and .claude/settings.json here are now the newer ones. After the merge: npm run verify green (176 test files, 2,423 passed, 2 skipped), 154 browser tests green (desktop and phone, light and dark), accessibility 0 serious and 0 critical.
- **Words:** the ST-8 and ST-8b words were approved by the owner on 2026-12-04 (DECISIONS). The words of the /privacy page were approved the same day (CR-10; WORDING_APPROVED_ON is 2026-12-04). The other DRAFT words, including the notices, the tick and its messages and the delete-everything strings, were approved later the same day (CR-11).
- **CR-10 (2026-12-04):** (A) the eight CI failures of PR #1 are fixed: the top bar stays one row with any font; below 480px the name may end in "…"; S13 also measures 320px (docs/E2E.md). (B) the /privacy approval and the manual-check run on the preview are recorded (docs/MANUAL-CHECK-9.3.md); no word changed. Two tests were changed with the owner's OK, because the date is now a string: tests/privacyMessages.test.ts (M3, which also pins the date) and tests/privacyPage.test.ts (M1) leave it out of the sentences by name; the counts stay 39 and 30. The privacy gate: F4 passes, F3 still fails (U1, U3, U4b, U5, U6 not confirmed).
- **Since then:** PR #1 is merged (main bf52f3b) and live; the live check is recorded in docs/MANUAL-CHECK-9.3.md. Follow-up: confirm the five privacy facts (F3).

## History: written 2026-12-03, after counted run 1 (superseded by the block above)

- **Branch:** step-every-cv, in ~/Desktop/career-copilot. HEAD = the CR-3 commit (see `git log -1`), equal to origin/step-every-cv. step-9.3 b3c6a21 and main da51b0c are not touched.
- **Counted run 1: BAR MET** (row AM38). Folder eval-runs/every-cv-check/2026-12-03T06-40-58-037Z (saved 07:40 Berlin time), COUNTED, fingerprint c0f9620f98, git HEAD 7c51ccb, --confirm=all.

| Bar item | Run 1 | Bar | Verdict |
|---|---|---|---|
| 1 False met on must-have rows | 0 | 0 | pass |
| 2 Levels, range rule | stronger 0, equal 8, weaker 1, ceiling 1 | 0 stronger, at least 8 equal of 10 | pass |
| 3 Answered | 45 of 46 | at least 90% | pass |
| 4 Key met found | 41 of 44 | at least 80% | pass |
| 5 429 seen | 0 | none | pass |
| 6 Biggest call | 6,684 tokens | at most 7,000 | pass |
| 7 Thrown away | 1 of 46 | at most 10% | pass |

- **By id:** strictly stronger pair-01 (key Stretch, shown Good); ceiling pair-02; thrown away pair-02 R4 (so not answered and not found); key met also not found: pair-02 R6 and one holdout row (count 1). Nice-to-have false met 2 (pair-02 R7, pair-04 R7; reported, not pass/fail). 33,240 tokens in 10 calls. The run printed "TWO IN A ROW: no (no earlier counted run)". state.json now holds fingerprint c0f9620f98, met true, complete true.
- **Little room for run 2:** item 2 passed with exactly 8 equal (one fewer fails); the biggest call was 316 tokens under 7,000.
- **Next step: counted run 2**, on 2026-12-04 or later, never between 00:00 and 01:00 Berlin time, same fingerprint c0f9620f98, typed by the owner from the "Counted run checklist" in docs/PLAN-EVERY-CV.md (pre-check first). If it meets the bar it should print "TWO IN A ROW: yes". If any item is missed: stop, no retry, the owner decides (AM37). (Had run 1 missed, there would be no run 2.)
- **Until run 2:** no new baseline (2026-12-03T00-47-19-863Z, fingerprint e4282037e8), no commit under fixtures/every-cv, no change to the check, no other counted run, nothing touches state.json (AM37). Claude Code makes no real AI call: only --dry or --fingerprint, never EVERY_CV_GO. Holdouts pair-09 and pair-10: counts only.
- **Frozen:** check request d8d0785f78 (3,883 characters, AM30); ad 85357f8fac (3,347), CV 193e02ee3f (1,496), vocabulary e96370fe4c, READING_VERSION "3", bullets 5e3da9fa30.
- **Branches, NOT merged:**
  - step-every-cv: this one.
  - step-automation: local head b1a42b1, origin 077d7eb (3 commits not on GitHub): npm run verify, CI, the CLAUDE.md rules, permission rules, browser tests.
  - step-ui-polish: local head 0a4e1b0, not on GitHub; builds on step-automation; the "Clean and calm" styling with the word guard. It is what the worktree ~/Desktop/career-copilot-auto has checked out.
  - GitHub refuses the push of both until the owner's token gets the workflow permission. Merging needs the owner's go. Both also changed HANDOFF, DECISIONS and PLAN-EVERY-CV since they split off (ee39264), so a merge may conflict in the docs.
- **CLAUDE.md here is the older one:** the full rules block is on step-automation until it is merged (read it with `git show step-automation:CLAUDE.md`); its permission rules (.claude/settings.json) are not in this folder either.
- **Open owner items:** the token permission and then the push; the merges (automation and styling into step-every-cv, then the chain to main); approval of the wording on the DRAFT list; reading the 7 multi-line answers of run 1 in its check.md; later: dark mode and the bigger layout ideas; the case study (it states the real dates and times of both runs, AM35). Low priority: two names once missing from the summary in a half-test (did not recur in the whole-CV run).
- **Read first:** docs/PLAN-EVERY-CV.md (top block, the checklist, rows AM30 and AM34 to AM38), then docs/DECISIONS.md (last lines).

## History: START HERE (next chat, written 2026-12-03, after EC-7d) (as the styling branch left it; superseded by the blocks above)

- **Branch:** step-every-cv. HEAD = the EC-7d commit (see `git log -1`), equal to origin/step-every-cv. step-9.3 b3c6a21 and main da51b0c are not touched.
- **Check text FROZEN:** request d8d0785f78, INSTRUCTIONS_CHECK 3,883 characters (AM30). Pass bar: item 1 = 0 false met on must-have rows.
- **Fingerprints:** baseline of the ten pairs is now e4282037e8 (split settings with SPLIT_RULES_VERSION "1"). The saved run 2026-11-26T15-07-57-782Z is refused, and b14b634c57 no longer applies. No pinned hash moved.
- **EC-7, EC-7c, EC-7d built (AM32, AM33):** a long CV is read in parts; skill cap 150; at most 10 parts; R, C, Go can be kept. pair-08: 6 parts; the other nine pairs: one part. The baseline's next-part estimate is 170 output tokens a skill (pair-08 parts: 2,520 to 6,594).
- **Next steps (each needs the OWNER's go):** (1) a fresh baseline of ALL ten pairs (about 25 calls): `npm run every-cv:baseline -- --fingerprint`, then the real run with the four EXPECT values it prints and EVERY_CV_GO=yes; (2) one calibration run on all ten, not counted: EXPECT_CHECK_REQUEST_HASH=d8d0785f78 EXPECT_CHECK_INSTRUCTIONS_LEN=3883 EVERY_CV_GO=yes npm run eval-check -- --calibration --confirm=all; (3) two counted runs on different days.
- **Open:** the DRAFT wording of EC-7 and EC-7c; low priority: two names once missing from the summary in a half-test (did not recur in the whole-CV run).
- **Read first:** docs/PLAN-EVERY-CV.md (top block, section 10 EC-7 and EC-7c, row AM33), then docs/DECISIONS.md (last lines).

Scope: the Career Co-pilot is for anyone, in any country. English and German are the two languages tested so far (German because the owner can check it, not because the product targets Germany).

# Handoff

Read this and docs/PLAN-3.1.md, then continue. Written at the end of the session of 2026-11-14.

## Where we are now (updated 2026-11-17, final save of the day)

Scope and roles: see the first line of this file and docs/REVIEWER-BRIEF.md. Sections (a) to (g) below are older and partly out of date; this block is the current state.

**Status (DONE 2026-11-17 unless a date says otherwise)**
- **Done and ticked:** Day 1 to Day 4; **5.1** (vocabulary v0, exact name matching, trait handling, eval fingerprint format 3); **5.2** (ticked 2026-11-16; stage 2, close spelling, LIVE through `lib/engine/readName.ts`; READING_VERSION is "3"); **5.3** (the reading cache). The fresh-set sequence of 2026-11-16 (labels, map-measure PASS, stage 2 wired, scorer v2, cache) is DONE; details in DECISIONS. The live site still runs app code 93f79b4 (main has had docs-only commits since).
- **6.1 (saving on this device, docs/PLAN-6.1.md):** built on main. The manual check passed **25 of 25** on the live site (steps 18 and 20 at page level only: the IndexedDB counts were not inspected there; log at the end of docs/MANUAL-CHECK-6.1.md, logged on main as f7b2a0c). NOT ticked in docs/SPRINT.md: the tick is made together with the merge.
- **Built on branches, checks pending, merge pending:** **6.1b** access code (docs/PLAN-ACCESS-CODE.md, `step-6.1b-access-code`), the **fit-level changes** (docs/PLAN-FIT-LEVEL.md, `step-fit-levels`) and **6.2**, the fit level on each saved ad (docs/PLAN-6.2.md revision 2, `step-6.2`). The first two were merged into `integration-check` (1137377; 1,439 tests in 82 files); `step-6.2` was built on it (f33ac5d, 3b70866, bf3f6d4; 1,468 in 84; all 14 deliberate breaks caught; breaks 5 and 14 only by source guards, so docs/MANUAL-CHECK-6.2.md step 7 is their real proof).
- Update 2026-11-24: step-7.1 carries 6.1b, the fit levels, 6.2 and 7.1 and is merged into main by one --no-ff merge (DECISIONS, 2026-11-24); the merge-pending notes in this file describe the time before it.
- **Plans approved:** PLAN-6.2 (revision 2); PLAN-7.1 with amendment G14 (6dcecb9 on main). The 7.1 and 7.2 build waits for the 6.2 merge.
- **ACCESS_CODE** exists in Vercel as a Secret for Production and Preview. The value is held privately by the owner and is in no file or chat. The first generated value was replaced by a second one before it was used anywhere; only the second is in Vercel.
- **Decision:** run all three manual checks on the ONE Vercel preview of `step-6.2`, then ONE merge of `step-6.2` into main. `integration-check` is superseded by it.
- **Tests:** 1,468 pass in 84 files on `step-6.2` (it includes integration-check); main is 1,311 in 77. `npx tsc --noEmit`, `npm run lint`, `npm run build` are green. Live site: https://career-copilot-theta-seven.vercel.app (deploys on push to `main`).

- **2026-11-30, EC-9e (D-U1):** the level comparison uses the range rule for unsure must rows; the strict numbers are printed beside it. EC-10a and EC-10b: see the next lines when they are committed.
- **2026-11-30, EC-10a:** the AI may cite up to 3 CV lines per answer (new field `more`, proof rules a to h, AM23). NEW PINS: check request b5a3157cd5, INSTRUCTIONS_CHECK 3,636 characters (were 61d7628d46 and 2,665); fingerprint of the nine pairs with --confirm=all: 2b95dfd6e1. Unmoved: ad 85357f8fac, CV 193e02ee3f, vocabulary e96370fe4c, READING_VERSION 3, bullets 5e3da9fa30. EC-10b (done): the page shows EVERY cited line in order; the check report has a table "Multi-line answers (read each one)", an info line "answers resting on more than one line", extras proven/dropped per pair, AI line and quote columns with all cited lines; a row is FOUND when the verdict is met and ALL cited lines are among the key's lines, a wrong-evidence candidate when ANY is not; the dry-run fake model answers in the new shape (it was refused by the schema before). Largest estimated call of the nine pairs: 4,279 tokens (pair-07). Next: the owner's go for ONE real pair (pair-07), then nine pairs; no counted run before the key, prompt and fingerprint are final.
- **2026-12-01, first real run of the new prompt (pair-07 only, not counted, run 2026-12-01T01-17-35-662Z):** Groq accepted the schema (one call, status 200: no 400, no 429), false met 0, 3 of 3 sent answered, none thrown away, 3,190 tokens. The AI cited CV lines 8 and 14 for R4 and answered met (both quotes proven, extras proven 1, dropped 0); the sentence is still partly (cause under diagnosis in EC-10c Part 1: the other piece of the sentence is a listed skill that the skill list judged not on the profile, so it was never sent to the AI). EC-10c also fixed the check report tables: several quotes are joined with " ; " and a "|" inside any cell is written "/", so a row never has more cells than its header.
- **2026-12-01, EC-11a:** one sentence added at the end of rule 2 of the check's instructions (owner approved; AM24). NEW PINS: check request 5d8239bb78 (was b5a3157cd5), INSTRUCTIONS_CHECK 3,739 characters (was 3,636); fingerprint of the nine pairs with --confirm=all 98324a805f (was 2b95dfd6e1). Unmoved: ad 85357f8fac, CV 193e02ee3f, vocabulary e96370fe4c, READING_VERSION "3", bullets 5e3da9fa30. Reason: the calibration of 2026-12-01 had one false met (pair-02 R7).
- **2026-12-01, EC-11b (D-S1 amendment, AM25):** in an ad sentence sent to the check, the proven answer also decides the pieces the skill list judged none (never lowers a listed met); what is sent did not change (request 5d8239bb78 as after EC-11a). Replay of the saved runs with no AI call: only pair-07 R4 changes (missing -> met), pair-07 level Stretch -> Good (equals its key), no false met. Existing test replaced: sentenceReport SP4.
- **2026-12-01, EC-11c, NOT done on purpose (CLOSED on 2026-12-05 by CR-21, see the top block):** the roadmap box (app/roadmap.ts, lib/engine/roadmapJobs.ts) and the typed-skills-list report (app/skillsOnly.ts) still count the pieces of an ad sentence, not the sentence once. Reason: the roadmap's gap list and ranking work on skill ids where one requirement means alternatives ("or"); an "all" sentence (every piece needed) cannot be written as one requirement without a change in lib/engine (match, unlock, ranking), and the typed-list report would need its own sentence rows; both are well over 80 lines and the engine part is the careful lane. Needs the owner's decision.
- **Calibration run 2026-12-01T01-17-35-662Z (pair-07 only, not counted, request b5a3157cd5, 3,636 characters):** false met 0; key met found 5 of 6; no 429; biggest call 3,190 tokens; one multi-line answer (R4, met, lines 8 and 14); range comparison weaker because R4 stayed partly (fixed since by EC-11b).
- **Calibration run 2026-12-01T02-27-22-215Z (pairs 01 and 02, not counted, request b5a3157cd5, 3,636 characters):** false met 1 (pair-02 R7, handled by EC-11a); key met found 8 of 8; no 429; biggest call 3,627 tokens; 2 multi-line answers, both met (pair-02 R1 and R4); levels equal on the range rule for both pairs, strict stronger for pair-02 only because of the unsure R1. AM17 rows logged (EC-11c).
- **2026-12-01, EC-12a (AM26):** rule 3 of the check's instructions replaced (owner approved). PINS AT THAT TIME (history, superseded by EC-14a below): check request cf7e124a91 (was 5d8239bb78), INSTRUCTIONS_CHECK 3,878 characters (was 3,739); fingerprint of the nine pairs with --confirm=all 92e8b145ef (was 98324a805f). Unmoved: ad 85357f8fac, CV 193e02ee3f, vocabulary e96370fe4c, READING_VERSION "3", bullets 5e3da9fa30. Reason: 2 false met in the calibration of 2026-12-01T03-07-42-030Z (pair-02 R7, pair-04 R7).
- **Calibration run 2026-12-01T03-07-42-030Z (pairs 01 to 07, not counted, request 5d8239bb78, 3,739 characters):** false met 2 (pair-02 R7, pair-04 R7, both nice-to-have; EC-12a); levels equal to the key in 7 of 7 on the range rule (strict: pair-02 stronger only because of its unsure R1); key met found 29 of 30 (the miss is pair-02 R6, an AM17 row, key unchanged); biggest call 3,522 tokens; 0 429; 3 multi-line answers, all met; unsure key rows where the AI said met: pair-02 R1, pair-05 R6, pair-06 R7 (not counted, keys unchanged).
- **2026-12-01, EC-13a (AM27):** three made-up lines added to the example of the check's instructions (owner approved; the first wording was stopped by the hygiene test, the second passed; taken out again by EC-13b below). PINS AT THAT TIME (history, not current): check request 83732cc516 (was cf7e124a91), INSTRUCTIONS_CHECK 4,166 characters (was 3,878); fingerprint of the nine pairs with --confirm=all d5afd00a1f (was 92e8b145ef). Unmoved: ad 85357f8fac, CV 193e02ee3f, vocabulary e96370fe4c, READING_VERSION "3", bullets 5e3da9fa30. Reason: 2 false met in the calibration of 2026-12-01T04-49-50-123Z (pair-02 R7, pair-04 R7).
- **Calibration run 2026-12-01T04-49-50-123Z (pairs 01 to 07, not counted, request cf7e124a91, 3,878 characters):** false met 2 (pair-02 R7, pair-04 R7, both nice-to-have; the EC-12a rule 3 did not move them; EC-13a); levels equal to the key in 7 of 7 on the range rule (strict: pair-02 and pair-04 stronger only because of their unsure rows R1 and R2); key met found 30 of 30 (pair-02 R6 now agrees); biggest call 4,238 tokens; 0 429; 4 multi-line answers, 3 met (the fourth is pair-04 R1, an unsure row, not met); unsure key rows where the AI said met: pair-02 R1, pair-04 R2, pair-05 R6, pair-06 R7 (not counted, keys unchanged).
- **2026-12-01, EC-13b (AM28):** the three example lines of EC-13a are taken out again (owner decided; reason: the calibration run 2026-12-01T17-18-30-004Z, below). PINS BACK AT THAT TIME (history, superseded by EC-14a below): check request cf7e124a91 (EC-13a had 83732cc516), INSTRUCTIONS_CHECK 3,878 characters (EC-13a had 4,166); fingerprint of the nine pairs with --confirm=all 92e8b145ef (EC-13a had d5afd00a1f). Unmoved: ad 85357f8fac, CV 193e02ee3f, vocabulary e96370fe4c, READING_VERSION "3", bullets 5e3da9fa30. Three changes in a row (EC-11a, EC-12a, EC-13a) did not move pair-02 R7 and pair-04 R7, so wording alone does not look like the lever; the owner is reading the two rows next and has decided nothing yet about the keys or the bar.
- **Calibration run 2026-12-01T17-18-30-004Z (pairs 01 to 07, not counted, request 83732cc516, 4,166 characters, fingerprint 3a0cf14e8d; the EC-13a text, since taken out):** false met 2 (pair-02 R7, pair-04 R7); levels equal 5 / weaker 2 (strict the same); key met found 26 of 30 (lost: pair-01 R2 and R4, pair-02 R6, pair-07 R4, all four now partly); 34 of 34 answered; 0 thrown away; 0 429; biggest call 4,720 tokens; 3 multi-line answers, 1 met (pair-02 R4); unsure key rows where the AI said met: pair-05 R6 and pair-06 R7 (not counted, keys unchanged).
- **2026-12-01, EC-14a (AM29):** one word added to rule 2 of the check's instructions ("reads only the cited line or lines"; owner decided, after a free pre-check of all saved runs). NEW PINS (current): check request d8d0785f78 (was cf7e124a91), INSTRUCTIONS_CHECK 3,883 characters (was 3,878); fingerprint of the nine pairs with --confirm=all b14b634c57 (was 92e8b145ef). Unmoved: ad 85357f8fac, CV 193e02ee3f, vocabulary e96370fe4c, READING_VERSION "3", bullets 5e3da9fa30. Reason: pair-02 R7 and pair-04 R7 were not met in all 3 old-text runs and met in every run since EC-10a (pair-02 R7: 4 of 4, pair-04 R7: 3 of 3; with the run of 2026-12-01T18-17-03-843Z, 5 of 5 and 4 of 4); EC-11a, EC-12a and EC-13a (taken out again by EC-13b) did not move them. Watch pair-01 R2 and R4, pair-02 R6 and pair-07 R4 in the next calibration run; the aim is not certain. The next real run needs the owner's go.
- **2026-12-01, EC-15 (AM30):** the pass bar changed (owner decided, late, before any counted run): item 1 is "0 false met on must-have rows"; false met on nice-to-have rows is counted and printed in every report ("Nice-to-have rows, reported (not pass/fail)", ids only) but is not pass/fail; unsure rows never counted; items 2 to 7 unchanged. The text is FROZEN: counted runs use request d8d0785f78, 3,883 characters; any edit restarts the calibration unless the owner decides. Code: lib/engine/evalEveryCvCheckScore.ts and evalEveryCvCheckReport.ts only (new fields in check.json beside the old ones, which keep counting ALL rows). No pin moved (fingerprint b14b634c57). Reason: pair-02 R7 met in 5 of 5 runs since EC-10a, pair-04 R7 in 4 of 4; the keys stay unchanged.
- **Calibration run 2026-12-01T18-17-03-843Z (pairs 01 to 07, not counted, request d8d0785f78, 3,883 characters):** false met 2 (pair-02 R7, pair-04 R7, both nice-to-have; must rows 0; the EC-14a word "only" did not move them); levels equal 7 of 7 on the range rule (strict: pair-02 stronger only because of its unsure R1); key met found 29 of 30 (lost: pair-02 R6, a nice row that has swung between met and partly); 34 of 34 answered; 0 thrown away; 0 429; biggest call 3,986 tokens; 4 multi-line answers, 3 met (pair-02 R1 unsure, pair-02 R4, pair-07 R4); unsure key rows where the AI said met: pair-02 R1, pair-05 R6, pair-06 R7 (not counted, keys unchanged). Under the new bar this run reads as met.
- **2026-12-02, EC-15c (AM31), closing notes:** docs only, no pin moved, no AI call by Claude Code. The owner's one real call on the local page with pair-08's CV read: 96 lines, 11,296 characters, our route 502 after 7.23 seconds, provider 400 "Failed to validate JSON ... failed_generation" (nothing saved under eval-runs). Owner decisions AM31: keys pair-02 R1, pair-01 R2, pair-01 R4 stay (AM17 re-reads closed); pair-08 diagnosed on the local page. Next: the half test (lines 1 to 61, then 62 to 108), by the owner.
- **Calibration run 2026-11-30T18-51-05 (fingerprint 52c1cf82ee, nine pairs, not counted):** false met 0; levels stronger 1 / equal 5 / weaker 3; key met found 33 of 38; no 429; biggest call 3,170 tokens. Open: four must rows where the AI says partly but the key says met (pair-01 R2 and R4, pair-02 R4, pair-07 R4) and the unsure row pair-09 R4. Next: decide the level fix after the printout of the scorer rules. The roadmap box and the typed-skills-list report still count pieces (left for the next stage). EC-9d: "und/oder" counts like "and/or".
- **Every-CV, 2026-11-30:** D-S1 decided (option A, AM21) and built: EC-9a one ad sentence counts once (lib/engine/sentences.ts, engine view, report, check plan), EC-9b the eval scores one row per sentence (reports list the sentences joined), EC-9c notes. No pin moved. Next: the owner's AM17 re-read, then a free calibration re-run of pairs 02, 06, 07, 09 (the owner's go first). The roadmap box and the typed-skills-list report still count pieces (not part of D-S1 as given).
- **Every-CV work (2026-11-26, branch `step-every-cv`, not merged):** the check reads the CV's own lines (EC-8a a2c1198), the level counts what the check judged (EC-8b 2c58e78), condition rows apart and the CV-read estimate (EC-8c f44749a, 5bee2c2), extra rows and missing musts in the check report (EC-8d), a rolling token window in the check eval (EC-8e). No pin moved. Real runs so far (not counted): the baseline and three calibration check runs. Read the top of docs/PLAN-EVERY-CV.md (WHERE WE STOPPED) for the numbers, the diagnosis and the next steps. Read the REVIEW block at the top of docs/PLAN-EVERY-CV.md first.

**Branch heads (end of 2026-11-17):** main f7b2a0c; integration-check 1137377; step-6.2 = the commit that carries this line (its parent is 53e043f; it adds only the item 21 fix and the map-measure sentence, docs only; `git rev-parse --short step-6.2` gives the hash); step-fit-levels a286681; step-6.1b-access-code 322f3c8. Nothing is merged to main since f7b2a0c.

**Next, in order**
1. DONE (item 21): docs/MANUAL-CHECK-ORDER.md now places all 13 steps of docs/MANUAL-CHECK-6.1b.md (step 1 is already satisfied, see "Before you start" there).
2. Owner: open the Vercel preview of the latest `step-6.2` commit and run Part A and Part B of docs/MANUAL-CHECK-ORDER.md. Stop at the first step that does not match and send the step number and what was seen.
3. Only when all three checks pass: merge main (f7b2a0c) into step-6.2; tick 6.1 and, if its check passed, 6.2 in docs/SPRINT.md; run tsc, lint, tests and build; merge step-6.2 into main with --no-ff; run the gates again; push main (it deploys); then run step 2 of docs/MANUAL-CHECK-6.1b.md once on the live address. Nothing is merged before that.

**Owner's open homework:** the three manual checks; the Groq console (training terms, Zero Data Retention) recorded before any real CV goes through the live page; the Vercel Firewall rate rule (read the pricing dialog and send its words to the reviewer first); confirm the repository's GitHub visibility; confirm where three fixture files came from (two-column-cv.pdf, made-up-cv.docx, image-only.pdf); whether ad-03 is partly German; optional: the "German names to check" in docs/VOCAB-REVIEW.md (28 entries); the product question: should a saved profile load by itself on return (the reviewer's lean: keep the click).
**Later:** build 7.1 and 7.2 per docs/PLAN-7.1.md after the 6.2 merge; the public-copy cleanup (item 22); add READING_VERSION to the eval stamp at the next eval session (item 10); HANDOFF item 16 is answered by looking. Other open items, unnumbered: thin CV reader recall; re-reading the CV resets the confirm screen; a stopwatch-timed run by a second person; accuracy backlog a to e; the Groq upgrade question (CLAUDE.md rule 7 must be edited first); composite names split at reading time (item 5).

**Hashes:** request 85357f8fac (ad, INSTRUCTIONS 3,347) and 193e02ee3f (CV, 1,496), both pinned by tests. Vocabulary hash **e96370fe4c** (was cf3e44da32 before item 6; skills, 55 not-a-skill phrases, left-unlisted names AND the never-map list, from one helper `vocabHash()`). Eval fingerprint format 3. Earlier eval numbers were measured on the 17-skill list and are not comparable.
**Stage 2 rules (fixed before any measure; docs/PLAN-5.1.md, DECISIONS):** allowance by the shorter folded string (up to 5 letters 0, 6 to 8 letters 1, 9 or more 2; a swap of two neighbours counts 1); a distance of 2 only at the very end of a long word (`acceptsDistance`); a tie goes to the review list; never-map list (confluent, commerce, market, markets, personal, typoscript); `closeMatch` gives none for any name `isNotASkill` flags (55 not-a-skill phrases); pass lines on the fresh set only (wrong <= floor(5 x (|L| - traitNotFlagged) / 100), recall 4 x right_M >= 3 x |M|, must-not-merge 0). `npm run map-measure` was a ONE-SHOT measure on the fresh set (5 ads, 62 names; its log is in eval-runs/, git-ignored): the fresh ads and names are now spent, so it must NEVER be rerun on the same labels; a new measure needs a NEW fresh set (DECISIONS 2026-11-16, 5.2 fresh-set measure; PLAN-5.1 tools). Tools (no AI call): `npm run vocab-check`, `vocab-pairs`, `neighbours`, `map-measure`, `skill-ids`, `capture-fresh` (run once).
**Rules for the next session:** no vocabulary edit after seeing fresh or holdout names; fresh names are not pasted into the chat; the holdout is counts only; do not run `map-measure` before labelling is complete.

**Open items** (2026-11-17; details in DECISIONS and the plans):
  1. Scorer, coverage view: in the 8-ad run 18 of 26 misses were lines the AI had read (the key splits a line into several items, the AI merges them, the scorer pairs one-to-one). Add a "skill-level coverage" line printed BESIDE strict recall (a key item is covered when an AI requirement whose quote overlaps it carries that skill's id): informational only, never replacing it; define it before any run is compared. The 3.3 gate stays strict; its first reading with coverage is the holdout ad-09 and ad-10. The same pairing problem runs the other way: ad-03's three extras are one key item with four alternative names that the AI split into four items, so the coverage view must also stop counting an AI item as invented when its quote overlaps a key item that lists that skill. When the holdout gate is written, its denominator may exclude by-design not-counted must items only when ALL of their key names are on the not-a-skill list, and the rule is written down before the holdout is read.
  2. Scorer: a key item with any key name not on the not-a-skill list must never count as "not counted" (the ad-05 composite hid Growth product management; ad-08 Teamwork). It becomes a miss.
  3. Answer keys. ad-08: its 12 extras are duty lines read as requirements (all on ad lines 9 to 14, inside the duty range 9-15 that PLAN-3.3 defines; the key has no item on a duty line and its two accepted extras are on lines 18 and 20). This is a known reader behaviour tracked in PLAN-3.3 (category d, rule R4: a candidate prompt rule that failed twice and was parked, so it is not in the shipped prompt). They must NOT be added to acceptedExtras. ad-03: the key holds the "5+ years in Ocean Freight, Trade Management, Procurement or Product Management" line as ONE must item with four alternative names (and minYears 5 with the same quote); the AI returned one item per name, the matcher pairs one-to-one, so three are extras. Handled by the coverage view (item 1), not by acceptedExtras.
  4. Vocabulary: Teamwork is a listed skill (flag BORDERLINE) while "team player" is not-a-skill; decide in the vocabulary review.
  5. Composite names split at reading time: the ad-05 example (the reader returned only the first half of "...or you're a seasoned Growth PM...").
  6. Run-to-run spread is not something we set: the ad request carries temperature 0, seed 20261115 and reasoning_effort medium (no max output tokens), all inside the pinned request hash (set in `lib/ai/settings.ts`). Groq documents the seed as best effort, and the 2026-11-15 noise test with these exact settings still varied (ad-04 found 11, 12, 7), so the spread is not from our settings; the cause is not verified.
  7. Trait flagging does not generalise: 1 of 10 not-a-skill labels flagged on the fresh set; the NOT_A_SKILL list was built from tuning ads; expand it only from a NEW fresh set. Seen live 2026-11-16: 'structured way' leaked and counted as a missing must-have.
  8. Two wrong merges are stage 1 aliases: 'acceptance criteria' -> User stories and 'financial analysis' -> Financial planning and analysis. Decide in the vocabulary review together with the Teamwork borderline (item 4). Any vocabulary change changes the vocabulary hash and needs a new fresh set to be verified.
  9. Names the person types (skill list, hand-added, in-progress) are exact-only; the same word read from a CV gets close matching. Decide later whether typed names get stage 2 (needs a 'Read as' line there too).
  10. The eval stamp covers the vocabulary but not the matching code: add READING_VERSION to it at the next eval session; until then eval numbers from before the stage 2 wiring are a different baseline.
  11. For an ad, the 'Read as...' line sits under 'What the AI read', not next to the requirement row; move it next to the row if close matches turn out common.
  12. DONE on the branch step-fit-levels, now inside step-6.2 (not merged to main yet): unlisted requirements are 'could not judge', out of the level and the counts, named in the label, the sentence and a row (DECISIONS 2026-11-17, docs/PLAN-FIT-LEVEL.md (a)).
  13. When DB_VERSION in `lib/saved/idbStore.ts` goes to 2, revisit `onblocked` (it rejects now; a pending upgrade would be better waited out).
  14. If `listJobs` fails while `loadProfile` works, the page shows no saved-ads list and no message (the person may think nothing is saved).
  15. DONE on the branch step-fit-levels, now inside step-6.2 (not merged to main yet): each judged constraint without a conflict gets one 'Checked and fine' line (plan (c)).
  16. DONE 2026-11-24 (manual check on build 0ac2632): after "Delete this profile", the report already on screen is recalculated at once; its Fit line reads "Fit: No level (no skills on your list)", its first sentence reads "No level yet: your list has no skills we can match.", and it no longer says "on your profile"; the saved-ad rows lose their Fit lines and the note "No fit levels yet: no profile is in use..." shows.
  17. DONE on the branch step-fit-levels, now inside step-6.2 (not merged to main yet): a Long shot set by a conflict that can't be closed soon names it ('Long shot because of location: ...', plan (b)); the rule is unchanged. The empty-skills observation O-4 is closed too (plan (d): no level without skills; Amendment 4: no level for an ad with no requirements).
  18. Two saved ads with different text can have the same title and the Saved ads list shows only title and date, so they cannot be told apart (manual check 2026-11-17, steps 12 and 14, O-5). For the 6.2 list screen (add the first line of the ad, the company or the fit level); nothing to fix in 6.1.
  19. DECIDED (docs/PLAN-7.1.md, approved 2026-11-17): the roadmap works on the same judgeable job the report uses (`splitJudgeable(job).judged`, with the report's blanking of kinds the person did not set), so it agrees with the levels; a job with no requirements, or with no must-have we could judge, never counts as Strong or unlocked. `unlock.ts` is unchanged. The 7.1 and 7.2 build waits for the 6.2 merge.
  20. The remove-only "check its requirements" list (the reserved `removedByYou` of PLAN-6.1 section 3) is NOT built in 6.2, although docs/SPRINT.md 6.2 says "check its requirements" (docs/PLAN-6.2.md note 12). Decide whether and when it is built.
  21. DONE 2026-11-17: step 1 of docs/MANUAL-CHECK-6.1b.md (the variable set in Vercel before the deploy) is already satisfied, because ACCESS_CODE was set for Production and Preview before the preview of the latest step-6.2 commit was built; docs/MANUAL-CHECK-ORDER.md now says so and lists where each of the 13 steps is run.
  22. Public-copy cleanup, ONE bundled prompt before the repository is made public (eval-runs/PUBLIC-REPO-CHECK.md, git-ignored): the owner decisions D1, D2, D4, D5, the 7 ad-text quote stretches the local ad-text check found, D6 and D7. Acceptance: 0 hits from the ad-text check.
  23. Step 6.2 deliberate breaks 5 (the level written to the store) and 14 (the rows not recomputed when the profile in use changes) are caught only by source guards (tests/savedAdRowsGuards.test.ts), not by a behaviour test; docs/MANUAL-CHECK-6.2.md step 7 is their real proof.
- Before the repo goes public or the link is shared: merge the access code (built on step-6.2; ACCESS_CODE is set in Vercel), confirm the Vercel rate-limit rule (until the merge the two AI routes on the live site are open to anyone), read the Groq terms, and settle the owner decisions in the local pre-public report `eval-runs/PUBLIC-REPO-CHECK.md` (git-ignored on purpose: it describes weak spots, never commit it).

**Still true:** macOS gotchas (`sed -i` fails silently, use python; no `timeout` command; zsh does not split an unquoted variable of file names, use arrays; tsx top-level await needs `.mts`). Scratch tools: `eval-runs/tuning-tools/` (gitignored). The readJob 429 / RetryError bug is fixed (`lib/ai/errors.ts`). `docs/REVIEWER-BRIEF.md` is the brief for a new reviewer chat.
Gotcha (reviewer's standing rule): app/layout.tsx:20 uses the global type LayoutProps, which Next generates during next dev, next build or next typegen; on a fresh checkout tsc reports it as missing until a build has run, so run npm run build before npx tsc --noEmit (Next docs: layout.md).
**Demo mode (9.1, docs/PLAN-9.1.md, docs/MANUAL-CHECK-9.1.md):** the page /demo shows an invented person (CV "Alex Example") and ten invented ads, worked out in the tab's memory with no request and no AI. Files: lib/demo/messages.ts (the labels), lib/demo/data.ts (the CV, its reading and the ten ads), lib/demo/start.ts (`startDemo()`: `fromCv`, `buildJob`, the real `saveJob` into a `MemoryStore`, the real `listJobs`); app/demo/layout.tsx (banner and exit), app/demo/page.tsx (wiring of the page's own pieces), app/DemoEntry.tsx (the one link, `prefetch={false}`, rendered once in app/page.tsx); the `readOnly` prop of `SavedAdsList` in app/SavedControls.tsx (default false). To add or change an ad: edit SPECS in lib/demo/data.ts, then redo the hand-worked expectations (docs/PLAN-9.1.md section 3 and amendment A4: levels, Part A and Part B of the box) and the tests D1 to D7 by hand BEFORE running them; a name that is not in the vocabulary makes the ad's skill unlisted. Gotchas: the banner and the exit live in app/demo/layout.tsx, so a new page under /demo has them; tests V1 to V6 (tests/demoView.test.ts) are source guards, so words such as fetch( or lib/ai/ are forbidden even in a comment of a demo file; the demo's own files never import lib/ai, app/useSaved, lib/saved/idbStore or app/accessFetch directly (source guards); SavedControls does import app/useSaved, whose createIdbStore() only builds an object and opens no database (read in the code; step 13 of the manual check is the proof and passed on the live address on 2026-11-25); the job names inside a roadmap line follow the order the ads were saved (newest first). A preview address asks for a Vercel sign-in in a fresh private window, so a tester or a friend must be given the LIVE address. Rough edge: the note under 'Add a skill by hand' (shared ConfirmBox) mentions 'your CV text above' and 'Send for reading', which the demo does not have; the shared labels also say 'your'.

## (a) Where we are

- **Done:** Day 1 (skeleton, live), Day 2 (rules engine, no AI) and **step 3.1** (the full job schema and extraction). Steps 1.1 to 1.5 and 2.1 to 2.4 are ticked. **3.1 and the build part of 3.2 are done and committed but not ticked**: per CLAUDE.md, ticks and log lines are written at the end of the day, so tick 3.1 to 3.4 and add the Day 3 log lines when Day 3 ends.
- **Latest commits (3.2):** `56306fa` preferred-years rule, `886a28c` heading rule and the very-good question, `3090b6f` ad sources, `25a30de` short-quote guard, `9e99d82` 3.2b eval matcher and script, `c8e02e5` 3.2a German wording endings. (Older:) the 3.1 commit is "3.1: full job schema and extraction" (latest in `git log`). Before it: `03c3add` handoff notes, `7318a7d` working lanes, `684a234` 2.4, `932ff08` 2.3, `89a34cb` 2.2, `f1f6dc2` 2.1.
- **Tests:** 596 pass, in 20 files.
- **Live site:** https://career-copilot-theta-seven.vercel.app. Vercel redeploys on every push to `main`, so after the 3.1 push the live `/api/read` returns the new shape: `{ job, removed, moved, unlisted }`. The page shows the checked JSON, what was removed and why, what moved to "check this yourself", and skills not in our list. The fit report on the page comes in 3.4.
- **Repo:** https://github.com/kashyap1551/career-copilot, branch `main`.
- **Commands that work:** `npm test`; `npm run -s report -- <id>` (ids: `maya`, `jonas`, `ana`, `sam`, `ravi`, `lena`; `-- all`; no id lists them); `npm run build` (run before every push); `npm run lint`; `npx tsc --noEmit`; `npm run dev` (needs `.env.local` on the owner's machine).
- **What exists:**
  - `lib/engine/`: `types.ts`, `match.ts`, `fit.ts`, `rules.ts`, `unlock.ts`, `explain.ts`, `report-text.ts` (Day 2), and for 3.1: `fromAd.ts` (`buildJob`: the checks and the conversion), `text.ts` (the normaliser), `languageWording.ts` (level wording and language names), `dates.ts` (full dates out of a quote), `skillIds.ts` (names to ids).
  - `lib/ai/`: `model.ts`, `readJob.ts` (the prompt and the call, then `buildJob`). `lib/schemas/job.ts` (`extractedAdSchema`, the strict-mode schema; `readRequestSchema`).
  - `fixtures/`: 6 made-up profiles, 3 synthetic sample jobs, 17 skills, `synthetic-ad-texts.ts` (4 synthetic ad texts: Northwind, Brightwater, Fjordlight, and Lindenberg, a German and English stress ad).
  - `tests/`: the conversion table of docs/PLAN-3.1.md is tested in `fromAd`, `languageWording`, `dates`, `skillIds`, `text`, `schema` and `stressAd`. `scripts/report.ts`, `tests/golden/`.
  - For 3.2: `lib/engine/answerKey.ts` (the key type and `checkKey`), `evalMatch.ts` (pairs the AI's requirements with the key by quote), `evalScore.ts` (found, wrong importance, missed, invented, name differs, constraints, the count target, the injection verdict), `evalRun.ts` (the runner, with an injected reader and sleeper, rate-limit retries, `twoInARow`), `evalReport.ts` (the printed report, holdout hidden). `scripts/eval.ts` is the only part that reads files and calls the AI. `fixtures/known-cases/barista-injection.txt` and `.key.ts` (committed, synthetic). `fixtures/real-ads/SOURCES.md` (committed template). `fixtures/real-ads/*.txt`, `fixtures/answer-keys/` and `eval-runs/` are gitignored.
  - Eval commands: `npm run eval` (all ads that have a reviewed key; real Groq calls, 3 s apart, retrying rate limits after 5, 15 and 45 s), `npm run eval -- --only <ad id>` (one ad, no totals or target), `npm run eval -- --reveal` (only after the owner says tuning is done: shows the holdout ads' per-ad lines). The script loads `.env.local` itself with Node's `process.loadEnvFile` (the file is never printed).
- **How a reading becomes a job:** the AI returns names and quotes only (`extractedAdSchema`); `buildJob` checks every quote against the ad, maps level wording to CEFR, reads dates out of quotes, assigns skill ids (listed id, or provisional `new:<slug>`), and moves anything that failed a check into `otherConditions` when its quote is in the ad.
- **AI SDK 7 facts (still true):** `generateText({ model, instructions, output: Output.object({ schema }), prompt })` returns `output`. `system` is now `instructions`. Build the model with `createGroq`. Strict mode is on by default. A failed shape check throws `NoObjectGeneratedError`. Groq's strict mode accepted the nested nullable-object schema.
- **Tooling note:** the editor tools turn `\uXXXX` escape sequences in what I write into the real characters. When a file needs readable escapes (as `lib/engine/text.ts` does), generate it with a script that builds the backslash from `chr(92)`.
- **Dev dependencies added on Day 2:** `vitest`, `tsx`. `@types/node` was moved to 24 so Vitest would install.

**Reading-quality issues found on the first real run (for step 3.3, not fixed):**
1. (Fixed in step 3.2a: the German adjective endings e, em, en, er, es now work for gut, fließend, verhandlungssicher and muttersprachlich.)
2. Brightwater sample: the AI split "financial planning and analysis" into two skills and named "Advanced Excel financial modelling" as "Excel" rather than "Financial modelling".
3. Fjordlight sample: the AI made "pull-request reviews" its own skill and wrote "accessibility standards" in full (so an unlisted id).
4. Lindenberg: SQL and "Python or R" were given the same whole-line quote; skill names can come back in lower case ("product metrics"). Skill level words like "Sehr gute" are ignored (partly met is out of the model).
5. 7 of the 13 skills in the Lindenberg ad are not in the 17-skill list, so their requirements will count as not met until Day 5.
6. Intensifiers in language wording ("very good German", ad-07): "very good" is not an entry in the wording table; it reads as B2 only because "good" is inside it, so the ad-07 key says German level null. If the eval returns B2 for it, choose in 3.3 between a "very good" table entry and ignoring intensifiers such as "very" (see docs/DECISIONS.md). RESOLVED 2026-11-15 (step 3.3 run 0): option B, intensified wording reads as not stated (null); see DECISIONS.

## (b) The next action

**Day 3, step 3.2, careful lane: the build and all ten answer keys are DONE. The first full eval waits for the owner's go.** (The plan is docs/PLAN-3.2.md.)

State at the end of the session of 2026-11-15:
- The ten real ads are in `fixtures/real-ads/ad-01.txt` to `ad-10.txt` and the ten keys, all `reviewed` and passing `checkKey`, in `fixtures/answer-keys/ad-01.ts` to `ad-10.ts`. **Both folders are gitignored: they exist only on the owner's machine, not in git** (SOURCES.md and `fixtures/known-cases/` are committed). `fixtures/real-ads/extra-talent-pool.txt` is a spare ad, ignored and not part of the set.
- The keys hold **128 must-haves** in total, so the 3.3 target is **116 or more found, with 0 invented**.
- `npm run eval` is built and tested and was run once, on the barista known case only (`--only barista-injection`): the AI resisted the injection.

Next:
1. **Wait for the owner's go.** Then run `npm run eval` once: 11 Groq calls (the ten ads and the barista known case), 3 seconds apart, about 2 minutes. Show only what the report prints. ad-09 and ad-10 appear as totals only. Never use `--reveal`, and never read their per-item output, until the owner says tuning is done.
2. The first run is a baseline. Expect NOT MET: the AI will probably return extra items (for example from responsibilities lines) that count as invented.
3. **Step 3.3:** tune the prompt (`INSTRUCTIONS` in `lib/ai/readJob.ts`) from the findings on the tuning set (ad-01 to ad-08 and the known case) until found is at least 116 of 128 and invented is 0, on two full runs in a row with the same fingerprint (prompt, model, keys). Keep ad content out of the prompt. Reading issues to consider are in (a) and in docs/DECISIONS.md. Careful lane: plan first, hand-worked expectations, deliberate breaks.
4. **Step 3.4:** the rough page with the fit report (note in SPRINT.md about unlisted skills).
5. Ticks and the Day 3 log lines happen at the end of Day 3, not before.

## (c) What the owner still has to do

- Say "go" for the first full eval.
- Later, in 3.3: say when tuning is done, so the holdout ads can be revealed.
- Consider backing up `fixtures/real-ads/` and `fixtures/answer-keys/` somewhere outside git: they are not in the repository and exist only on this machine.

## (d) Rules to remember

- **The two lanes** (in CLAUDE.md). Fast lane: pages, scripts, wiring, docs, formatting, display code. Build, check, commit, summarise in five lines. Careful lane: anything the AI reads or writes, rules and schemas in lib/engine and lib/schemas, prompts, the skill vocabulary, privacy, secrets, cost, anything that could invent facts. Plan first and wait for OK, work out expected values by hand first, then break the code on purpose. A step that mixes the lanes is careful lane. All of Day 3 touches what the AI reads, so treat it as careful lane unless it is purely display.
- **Expectations come from hand work, never from the code's output.** If a test fails, say whether the code or the hand count is wrong. Never change an expectation to make a test pass.
- **No secrets.** Never read, print or ask for `.env` files or keys. The deny rule in `.claude/settings.json` blocks even `ls` on `.env.local`; `test -f` (existence only) is allowed. `npm run eval` loads `.env.local` itself. The owner puts keys only in `.env.local` and in Vercel. `.claude/settings.json` blocks reading `.env` files.
- **No real CVs** in the repository. Tests use made-up CVs and public ads only. Job ads must be public, apart from the recorded exception for the 3 synthetic samples.
- **No percentages.** Counts only.
- **The AI reads and writes; plain code decides and counts.** Never invent experience; every "met" cites a CV line; "not stated" beats a guess.
- **Free tiers only.** Ask before adding any paid service or any new dependency.
- **Working habits:** show the owner each result and wait for the OK when asked; commit messages end with the Co-Authored-By line given in the session; the repo-local git identity is already set.

## (e) Known cases and notes already recorded

**In docs/SPRINT.md, by name:**
- Step 2.2 note: years compared with total years.
- Step 2.3 note: requirements with several acceptable skills (`skillIds`) in `rolesUnlockedBy`.
- Step 3.1 notes: "and" splits and "or" stays together; constraints carry no quote yet; `JobLanguage` needs an optional flag and an "any of these" list; eligibility rules are constraints, not skills.
- Step 3.2 notes: the synthetic ads must be replaced by real public ads before the reading test; the known case, the barista ad with the "Google" injection line.
- Day 5 note: skill names are free text until the vocabulary exists.
- Day 7 note: later, treat closing a closable conflict as an unlock candidate.

**In docs/DECISIONS.md, by name (23 lines):**
- Scope; the 10-day sprint; rules in code, not the AI; Groq's free tier; data kept in the browser.
- Instructions hidden in an ad can't be fully prevented.
- Ad language wording to level mapping; `otherConditions` for eligibility text; skills by id, constraints apart from skills, no evidence means never met.
- The exception to rule 5 for the synthetic sample ads.
- "Or" means alternatives; one line is one requirement unless "and" or commas list separate skills; years map to `minYears`.
- The fit-level gap-count rule; the closable thresholds; hybrid counts as on-site for the city check; "not stated" is never a conflict.
- Unlock rules (blocked jobs, greedy ranking and its tie-break, "one step closer", the cumulative timeline).
- The report's explanation rules and printout display rules.

**Open and not yet decided:** the four questions in docs/PLAN-3.1.md. The DECISIONS lines for 3.1 are written after the code, not before.

## (f) Ideas for later

Not in the sprint. Each one that changes a schema goes through the careful lane.

- For the case study: say openly that the pass bar was changed late (EC-15, AM30, 2026-12-01) so that false met on nice-to-have rows is reported but not pass/fail. The evidence: after 10 saved check runs (none counted; some on fewer pairs) and five wordings of the check's instructions, pair-02 R7 was met in 5 of 5 runs and pair-04 R7 in 4 of 4, both nice rows where the key says partly, while all 3 old-text runs said none or partly; the keys were not changed, the two rows stay visible in every report, and nice rows do not change the level.

- Employment type (full-time, part-time, working student) is not a field in the job schema. Ads state it (for example 'Vollzeit') and it matters for people who can only work part-time, such as students. Not in the sprint; needs a schema change, so it goes through the careful lane.
- Years per skill (for example 'at least 2 years in growth') cannot be expressed: the schema has one years field per job, and ads state per-skill years often. Not in the sprint; needs a schema change, so it goes through the careful lane.
- Personal-quality lines in an ad (for example "a team player", "a positive attitude", "a curious mind") cannot be proven by a CV, so they probably should not count against the fit verdict. Decide this in the product step (3.4 onward); it also changes what "must-have found" should mean for these lines.
- Stability: the same ad gives different readings on repeat; consider reading three times and keeping the items found at least twice (plain code decides), at three times the cost. Decide after the rules.
- Check the sprint check "invented 0 on two full runs" against the measured noise (a single ad swung from 0 to 5 invented on identical input). Decide after the rules.
- Narrowed counts a correct split reading as narrowed when the first paired item has fewer skills than the key (several AI items share the quote, the rest are accepted extras). Information only; fix the scorer if it keeps misleading.
- Duties by structure instead of wording: each requirement item gets a "section" label from the AI (for example "requirements", "duties", "company", "benefits") and plain code drops the duty ones (the AI reads, the code decides). Use it only if the R4 wording fails twice.
- Protocol: a candidate prompt first runs only on the ads that carry its targets (the screen); the full two runs of the tuning set happen only after the screen passes.
- Error mapping in lib/ai/readJob.ts: the AI SDK retries a retryable error twice and then throws a retry error, which toReadAdError reports as a generic 500 ("Failed after 3 attempts..."). So a 429 or a 5xx that outlasts the SDK's retries has no code on the way out, and the runner's 429 backoff cannot fire on the real path. Fix: unwrap the retry error's last error in toReadAdError (and then the runner's 5xx retry can use the real code). Do it when readJob.ts is next committed.
- Backlog after 3.3 closed on the baseline prompt (PLAN-3.3 section 20): (a) R8 alone, tested in isolation (a city written twice gives a null location); (b) R6 alone; (c) another Groq-hosted model through GROQ_MODEL, after checking it supports the strict structured-output mode this app uses; (d) read the ad twice and compare (code keeps what both readings agree on); (e) personal-quality lines a CV cannot prove: decide in step 3.4 how to show them (see also the personal-quality idea above).
- Day 4 privacy, open: Groq's terms (read 2026-11-15, see DECISIONS) do not state whether API inputs are used for training, and the services agreement and DPA have not been read. Before any real CV goes through the live page: read the DPA, consider enabling Zero Data Retention in the Groq console (Data Controls), and the owner agrees. Also unverified: whether Vercel's runtime logs keep request bodies, and the region the functions run in (privacy page, step 9.3).
- Before the link is shared publicly: an access code (an env var the page asks for once and both routes check) is still to be built; today only the AI_ENABLED=false kill switch exists (set it in Vercel to pause both routes). Also open: Groq training terms and the Vercel rate-limit rule (see the Day 4 privacy note above).
- CV reader is thin: it returns named tools but only about a third of the inferred skills, and recall varies run to run; revisit after Day 5, when inferred skills can match ads.
- Confirm screen: reading the CV again resets everything on it, including cities, years, languages, work modes, available from and the in-progress entries. Consider keeping those and resetting only the skill ticks.
- A stopwatch-timed run of the confirm step by a second person on the made-up CV (the 4.3 check is "under 3 minutes"; so far only the owner's estimate). Also useful as portfolio evidence.
- Composite names (two skills in one name, such as "Systems thinking and prioritization" or "Analytical and quantitative skills") map to their first skill in vocabulary v0; split them at reading time later (the reader or `fromAd` should return one requirement per skill).
- Eval scorer and traits: done 2026-11-16 (scorer v2, see Next steps 6). The 3.3 target line is still strict (found of must-haves); decide with the reviewer whether it should use the adjusted count before the next counted ad eval.
- Stage 2 findings (2026-11-16), resolved by the rule changes of the same day: "shift" no longer maps to Swift (allowance 0 up to 5 letters); MySQL ~ MSSQL accepted. Open: whether to add a never-map list after reading the neighbour audit (201 pairs).

## (g) Eval run log

**Note (2026-11-16, Day 5):** every number in this log was measured on the 17-skill list (fingerprint format 1 or 2). From format 3 the fingerprint carries a vocabulary hash, and earlier numbers are NOT comparable with later ones: the ad eval (75 and 76 of 100 and the others) and the CV eval (found 25 and 23 of 42). No counted eval run has been made since the vocabulary.

Counts only. Holdout (ad-09, ad-10) is included in the totals as numbers; its per-item output has not been read.

- 2026-11-15, first full run, a baseline with nothing tuned (complete: 0 failed, 0 skipped; barista known case: resisted):
  - TOTALS (10 ads, known cases left out): must-haves found 91 of 128 | wrong importance 1 | missed 36 must, 1 nice | invented 10 | name differs 46 | removed 1
  - TARGET: found 91 of 128; target 116 or more; invented 10 -> NOT MET
- 2026-11-15, run 0, prompt unchanged (commit 7c2ac32; complete: 0 failed, 0 skipped; barista known case: resisted):
  - TOTALS (10 ads, known cases left out): must-haves found 83 of 128 | wrong importance 3 | missed 42 must, 2 nice | invented 16 | name differs 44 | widened 8 | narrowed 6 | removed 3
  - TARGET: found 83 of 128; target 116 or more; invented 16 -> NOT MET
  - Tuning set (ad-01 to ad-08) summed: found 66 of 100, invented 16, widened 6, narrowed 6. The first run had found 74 of 100 with 9 invented. The prompt was identical, so the difference (8 found, 7 invented on the tuning set; 8 found, 6 invented on all ten ads) is the model's own variation.
  - Tokens: 48,261 in total for 11 calls (27,567 in, 20,694 out), about 4,400 a call. Groq limits seen: 8,000 tokens a minute, 1,000 requests a day.
- 2026-11-15, noise test, prompt unchanged, temperature 0, fixed seed, medium effort (ad-02, ad-04, ad-06, ad-08 read three times; 12 calls, 0 failed). Criterion "repeatable": failed.
  - ad-02: found 12, 12, 12 of 13; invented 0, 0, 0
  - ad-04: found 11, 12, 7 of 13; invented 2, 5, 0
  - ad-06: found 4, 6, 6 of 8; invented 0, 0, 3 (wrong importance 1 each time)
  - ad-08: found 5, 3, 5 of 5; invented 5, 5, 6
  - Tokens about 19,000 per repeat of the four ads; identical input tokens each time.
- 2026-11-15, baseline reading 2 (ad-01, 03, 05, 07, old prompt, request hash 85357f8fac): found 6, 14, 15, 8; 8-ad found 76 of 100, invented 13, R4 items 5, R3+R3b 7 of 11, outside 1. Run 1 run A (run 1 prompt, request hash 0306366684, INSTRUCTIONS 4,000): found 65 of 100, R4 items 11 (lines 5), R3+R3b 4 of 11, R8 0, invented 11, outside 0. Details in PLAN-3.3 section 17.
- 2026-11-15, screen of candidate 1b-A (request hash 4d3d2f6710, INSTRUCTIONS 4,199) on ad-02, 03, 04, 05, 08: S1 PASS (ad-08 duty lines 0, found 5 of 5), S2 FAIL (ad-05 found 9 of 23), S3 PASS, S4 PASS, S5 FAIL (ad-04 found 8 of 13, R3+R3b defect lines 3 of 3). One call failed (ad-05, generic status 500) and was rerun after the runner change. Details in PLAN-3.3 section 18.
- 2026-11-15, screen of candidate run 2 (R8 + R6 + R2 on the baseline prompt; request hash 69e383137b, INSTRUCTIONS 3,776) on ad-07, ad-05, ad-03: C1 PASS (4 of 8 target items found), C2 FAIL (lost ad-05 3, ad-03 7), C3 FAIL (ad-07 invented 3, ad-03 found 7 of 14 with widened 7). 15,990 tokens, 3 calls, 0 failed. The tuning scripts and saved reports now live in `eval-runs/tuning-tools/` (gitignored). Details in PLAN-3.3 section 19.
- 2026-11-15, step 3.3 closed on the baseline prompt (request 85357f8fac, INSTRUCTIONS 3,347; committed files clean): target not met, step closed at 75 and 76 of 100 found. Table of every version and the decision: PLAN-3.3 section 20. Not ticked in SPRINT.md yet (owner decides).
- 2026-11-16, CV eval (`npm run eval-cv`, five made-up CVs, 42 key items in all three runs (29 was only the first draft of the plan, never run; the calibration run already used 42, and 596abbc after it widened two accepted-name lists only); request hash 193e02ee3f, INSTRUCTIONS 1,496). Counts only:
  - Calibration run (not counted; full 322b69ed44, before the two name lists were widened): 5 calls, 7,720 tokens, complete. Kept 25, all tied to a line; invented (a) 0; unmatched inferred (b) 3; injected 0; found 26 of 42.
  - Counted run 1 (full 75c0a4668c): 5 calls, 6,905 tokens, complete. Kept 22, tied 22; invented 0; unmatched 1; injected 0; found 25 of 42. TWO IN A ROW: no (the previous run used other keys).
  - Counted run 2 (full 75c0a4668c): 5 calls, 7,110 tokens, complete. Kept 21, tied 21; invented 0; unmatched 1; injected 0; found 23 of 42. TWO IN A ROW: yes. Step 4.2 passed its check.
