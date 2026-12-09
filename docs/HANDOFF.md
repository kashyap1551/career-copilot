# Handoff (state on 2026-12-09, CR-78)

## Start here

- **Version 2 is live** since 2026-12-08 (`V2_ENABLED=true` in Vercel). CR-66 to CR-69 are merged into main (the last, pull request #22).
- **Done:** CR-70 is merged (pull request #23). CR-71 is on branch cr-71-readme, pushed, **not merged**: the README describes version 2 as live, with new pictures in docs/img/; the case study says it is version 1's. Report: docs/rounds/CR-71-report.md. The reviewer's queue of rounds is docs/rounds/NEXT.md.
- **CR-72** (branch cr-72-approved, from cr-71-readme, pushed, not merged): the owner approved L17 to L26; no sentence on the site is waiting. Report: docs/rounds/CR-72-report.md.
- **CR-73** (branch cr-73-demo, from cr-72-approved, pushed, not merged): `/demo` is version 2, a split view with ten invented ads already checked; no AI there. Code: app/v2/DemoSplit.tsx and lib/v2/demo/. Report: docs/rounds/CR-73-report.md.
- **CR-74** (branch cr-74-qa-kit, from cr-73-demo, pushed, not merged): the QA kit (docs/qa-kit/, copied to .claude/skills and .claude/agents), the dead-click sweep (e2e/sweep.e2e.ts), the click-path audit, the silent-failure hunt and the polish check, with fixes. Report: docs/rounds/CR-74-report.md; findings: docs/rounds/CR-74-findings.md. origin/main now holds CR-71 and CR-72 (pull requests #24 and #25).
- **CR-75** (branch cr-75-typos, from cr-74-qa-kit, pushed, not merged): a small misspelling in the CV no longer loses a match: `quoteNearText` (lib/v2/quoteInText.ts) gives the CV's own words, the row shows them with a note (L42), the result counts them (L43); the demo stays word for word. Report: docs/rounds/CR-75-report.md.
- **CR-76** (branch cr-76-ci-live, from cr-75-typos, pushed, not merged): the browser tests on GitHub are three parallel jobs (e2e, live, sweep); `npm run smoke:live` checks the live site read-only and gave **SHIP** (56 of 56 checks). Report: docs/rounds/CR-76-report.md.
- **CR-77** (branch cr-77-readme, from cr-76-ci-live, pushed, not merged): a short README in the first person with one picture of the demo (49 lines); the long parts are in docs/HOW-IT-WORKS.md. Report: docs/rounds/CR-77-report.md.
- **CR-78** (branch cr-78-deploy-main-only, from main after CR-77 was merged, pushed, not merged): only `main` deploys on Vercel (`vercel.json`); a branch has no preview. For a manual check use `npm run dev`, or the live site after the merge. The old MANUAL-CHECK-*.md files that say "open the preview" are records of checks already run. Report: docs/rounds/CR-78-report.md.
- **Left:** the reviewer merges; the owner approves or changes L27 (the case study's top line), L28 (the README's new words, the credits line too), the demo's words L29 to L39 and the two failure words L40 and L41, the two typo words L42 and L43, and looks at the demo on a phone and a computer, and the case study draft (private/CASE-STUDY-DRAFT.md, on the owner's computer only). Kept for later, not built: a misspelled skill in a CV (DECISIONS, CR-71 A3).
- **Before every push that touches the interface** (CR-74), follow docs/qa-kit/click-path-audit.md for the pages you changed.
- **A local build can be stale** (seen in CR-69 with the style sheet): if a change to `app/globals.css` seems to do nothing, delete `.next` and build again.
- **Keep the defaults:** do not set `V2_MODEL`, `V2_DAILY_CHECK_CAP` or `LINK_READS_DAILY_CAP` in Vercel; the privacy sentences name them.

### Go-live steps (1 to 4 are done)

4. Done: the reviewer's live check of 2026-12-08 (DECISIONS, CR-68 A1): the link reads, a refused site, a page that is not a job ad, and two paid checks with an invented CV. Its five findings are fixed (CR-68, and the preference in CR-70).
5. Done: the reviewer's paid check after CR-70, on the Lever ad (DECISIONS, CR-71 A2). A check with the owner's own CV is not on record.
6. To go back at any time: remove `V2_ENABLED` in Vercel and deploy again.

## What is live

- Main cca8e65 (pull request #23, CR-70). Earlier: 9651f86 (pull request #22, CR-68 and CR-69). Earlier: db47475 (the merge of PR #14, CR-41; no page changed), 4d2be05 (the merge of PR #13, CR-39 and CR-40) and e63cbf5 (the merge of PR #12, CR-36 and CR-37); e63cbf5 was checked live by the reviewer on 2026-12-05, about 12:50 Berlin time: the board, /plans and the demo board passed. On Vercel: https://career-copilot-theta-seven.vercel.app. Reading your own text needs an access code.
- The demo with invented data, no code and no AI call: https://career-copilot-theta-seven.vercel.app/demo
- Real CVs are let in (the owner's decision, CR-26). The reviewer's live check of the CV step passed on 2026-12-05 (docs/MANUAL-CHECK-9.3.md). No real CV goes into the repository.

## CR-44 to CR-62b: version 2 (merged into main on 2026-12-08; the switch has been on since 2026-12-08)

- Plan: docs/V2-PRD.md. Day 0 (two models, blind, 12 real ads, 3 CVs, 12 pairs): docs/v2/DAY0-PLAN.md and DAY0-RESULTS.md. No model met every bar; qwen was refused by the service (429), gpt-oss-120b answered but matches weakly. The second run, Day 0B (prompts only), is planned in docs/v2/DAY0B-PLAN.md: the owner types `npm run v2:day0b` (hash 005a88c15d). CV-1 (the live check of the v2 CV reading) did not meet its bar: docs/v2/CV-1-RESULTS.md; its second run waits for the CV naming rule.
- **CR-45c (2026-12-06, no AI call by Claude Code):** Day 0B was stopped by the owner at 13:35 (the daily allowance of gpt-oss-120b was used up); the partial run is not scored (docs/v2/DAY0-RESULTS.md, last section). Built: the same command goes on where it stopped (only what is missing or failed), new pacing and waits for both live scripts, `--model qwen/qwen3.8-27b` for qwen's own run, the answer keys amended to one rule (docs/v2/KEYS-AMENDMENT.md: one row changed), one skill per item (CV prompt of lib/v2/promptsC.ts and the code split lib/v2/skillSplit.ts), CV-2 (docs/v2/CV-2-PLAN.md, `npm run v2:cv2`, hash e514ead2ab). The owner's commands, each with `--dry` first, are in docs/rounds/CR-45c-report.md. Day 0B hash still 005a88c15d.
- **CR-46 (2026-12-06, no AI call by Claude Code):** Qwen's Day 0B (CR-45c) failed on our pacing (11 of 19 calls refused; its results file scored pairs that never ran). Fixed: a run with a failed or never-asked call is not scored (docs/v2/DAY0B-QWEN-RESULTS.md rewritten as "Incomplete"); the pacer counts input plus maxOutputTokens for a minute after a call ended; a 429 naming the token limit without a wait waits for the window to empty; a too-large worst case gets a lower output limit; the failed record keeps the 429's words (organisation id removed). Prompts and the Day 0B hash (005a88c15d) are unchanged. The owner's commands are in docs/rounds/CR-46-report.md. Day 0B for gpt-oss-120b and CV-2 still wait for their day's allowance.
- **CR-47 (2026-12-06, no AI call by Claude Code):** why matching fails, from the saved answers only (docs/v2/MATCH-ERRORS.md). **Qwen's low score was mostly a format fault, not a judgement fault:** in Day 0B it wrote the whole requirement line ("R3: [must, tool] ...") in the field `requirement` for 139 of 200 results, the check looked for "R3", found nothing and filled in "can't tell". Two code steps now sit after the model (`lib/v2/cantTellRule.ts`, both measured on the saved answers and marked as written after the results; a fresh run is needed before any claim): the id is read from the start of the field, and the reviewer's rule (a "can't tell" with no cited line for a tool, experience, education or language becomes "missing", "Not found on your CV." DRAFT). Rescored: Qwen status agreement 31.7% to 73.9% (bar 75%), verdict same level 3 to 7 of 12; gpt-oss-120b 48.9% to 57.0%, verdict unchanged at 4 of 12. The evidence step (`lib/v2/candidates.ts`, new prompt `lib/v2/promptsD.ts`, flag `V2_MATCH_STEP=candidates`, only `npm run v2:match1` reads it; the app does not) **failed its recall bar: 62.9% of the key's evidence lines are among 6 candidates (bar 90%)**; the misses are experience requirements whose evidence shares no word with them (docs/v2/CANDIDATES-RECALL.md). `v2:match1` is built and tested but not run. The CV-2 results file now says "Incomplete" for a run with a failed or never-asked reading. Day 0B hash still 005a88c15d, CV-2 e514ead2ab. The owner's commands are in docs/rounds/CR-47-report.md.
- **CR-48 (2026-12-06, no AI call by Claude Code):** the candidate step is parked (reviewer). `npm run v2:match1` without a flag now asks the 12 matchings with the Day 0B matching prompt (hash 005a88c15d, unchanged) on the saved readings of the chosen model, with the id read and the can't-tell rule applied after the model; answers in `local-data/v2-match1/<model>/`, results in `docs/v2/MATCH-1-RESULTS.md` (bars, the Incomplete rule, a split by requirement type). It is paced and waits as Day 0B (CLAUDE.md lists it). Plan and decision rule: docs/v2/MATCH-1-PLAN.md. Not run yet: the owner's commands are in docs/rounds/CR-48-report.md.
- **CR-49 (2026-12-07, no AI call by Claude Code):** Qwen's fresh MATCH-1 is the first matching number that counts: status 73.3% (118 of 161, bar 75%), evidence 77.6% (bar 90%), verdict at the key's level 7 of 12, within one level 9 of 12 (docs/v2/MATCH-1-RESULTS.md). Qwen is not named (the rule written before the run); gpt-oss-120b's fresh Day 0B, rescore and MATCH-1 decide. Read from saved answers: why the verdicts are too high (docs/v2/MATCH-VERDICTS.md) and the 43 disagreements, each with a cause and 14 marked key? for the reviewer (docs/v2/MATCH-ERRORS.md, last section). Pacer fix: the first call of a run starts with the last limit saved with that model's answers (6,000 only when none is saved). Hash still 005a88c15d. The owner's commands are in docs/rounds/CR-49-report.md.
- **CR-50 (2026-12-07, no AI call by Claude Code):** three key rows moved from missing to partly by the reviewer's rule (P01 r4, P01 r15, P03 r14; docs/v2/KEYS-AMENDMENT.md; no key level changes; decided after Qwen's answers were seen). A language level is now compared by code after the model (`lib/v2/languageRule.ts`, step `languages` of `checkMatchWithRule`, off unless given): Qwen's saved answers rescored post hoc, verdict same level 7 to 10 of 12, status 77.6%, still not every bar (MATCH-1-RESULTS.md, last section). OpenRouter as a second provider for scripts only (`scripts/v2/openrouter.ts`, zero data retention and no data collection in every request). **Day 0C is planned, not run** (docs/v2/DAY0C-PLAN.md): four models, Day 0B's prompts (hash 005a88c15d), $3 cap, a stopping rule fixed before the run; Qwen through Groq because OpenRouter's list could not be trusted; the other three ids and prices are the reviewer's, unchecked. The owner's commands are in docs/rounds/CR-50-report.md. gpt-oss's Day 0B finish and MATCH-1 are no longer needed.
- **CR-56 (2026-12-07, no AI call by Claude Code):** the owner's npm updates saved (audit: 0 vulnerabilities); the label for a reason code wrote is now "Checked by code" (DRAFT). **A job link in the ad box (v1 and v2):** the visitor pastes a link, `POST /api/link` (behind the access code, no AI) reads the page and the TEXT comes back into the same box to check and edit; only then does the AI button send anything. Documented adapters for Greenhouse and Lever only; every other site is read as a generic page after robots.txt; LinkedIn, Indeed, Glassdoor, StepStone, XING, Monster are refused at once. `lib/joblink/guardedGet.ts` is the only file that opens a connection (SSRF guard: public addresses only, checked address connected to, 3 redirects each re-checked, 10 s, 2 MB). 90 break checks, all red (docs/rounds/CR-56-breaks.txt). New env `LINK_READS_DAILY_CAP` (default 100, in memory). /privacy and lib/privacy/* NOT changed (a question for the reviewer). Report: docs/rounds/CR-56-report.md.
- **CR-55 (2026-12-07, no AI call by Claude Code):** answers to CR-54's questions recorded (DECISIONS; the daily cap is a brake, the key's limit at OpenRouter is the hard stop). The 8 npm audit findings (7 moderate, 1 critical) are all dev only (`npm audit --omit=dev`: 0): docs/AUDIT-2026-12-07.md; the fix is two owner commands, `npm update cross-spawn` then `npm update typescript-eslint` (not run). On the v2 page a reason the AI wrote has the label "Written by AI", a reason code wrote has "Rule" (`app/v2/LiveRowView.tsx`, `reasonBy` in `lib/v2/live/pipeline.ts`; DRAFT). Report: docs/rounds/CR-55-report.md.
- **CR-54 (2026-12-07, no AI call by Claude Code):** two prompt fixes (the rule "A skill listed in a skills line is shown by that line" removed; the built-in example now shows experience at a smaller scale as partly): **new prompt hash 8e039e2f62** (was 003c32d556; older hashes unchanged), `lib/v2/promptsF.ts`, `SET2_HASH`. **v2 is built into the app behind the switch `V2_ENABLED` (off, unset in Vercel):** `POST /api/v2/check` (one request: CV reading, ad reading, matching, then code decides languages, logistics and qualities and counts the verdict), `lib/v2/live/` (config, pipeline, handler, OpenRouter through the official package in ONE file, daily cap `V2_DAILY_CHECK_CAP` default 20, credits stop on 402 and 403, one cost line a check in the log), the page `app/v2/V2Live.tsx` and `proxy.ts` (with the switch on, "/" shows v2; off, nothing changes). Keys: `OPENROUTER_API_KEY`, `V2_MODEL` (default anthropic/claude-sonnet-5.5). Every request carries zdr, data_collection deny and require_parameters; only max_tokens and response_format are sent (the endpoints list of 2026-12-07 is pinned). **The /privacy page, lib/privacy/* are NOT changed:** they change in the round that turns the switch on. SET-2 is ready for the reviewer's keys (12 ad keys, 24 pair keys); the owner's commands are in docs/v2/SET-2-PLAN.md section 5. Report: docs/rounds/CR-54-report.md.
- **CR-53 (2026-12-07, no AI call by Claude Code):** qualities are "can't tell" by code (hints kept, never scored), hours that overlap without covering are partly, the matching prompt of SET-2 states the reviewer's one rule for partly against missing (`lib/v2/promptsF.ts`, hash 003c32d556; the older hashes do not move), the post hoc rescore of Day 0C's B answers (docs/v2/DAY0C-POSTHOC-CR53.md, decides nothing), SET-2's 14 ads and two invented CVs gathered locally, empty ad keys written; the pair keys wait for the filled ad keys (`v2:set2:key -- --all-pairs`). Report: docs/rounds/CR-53-report.md.
- The old CV step of /v2 (app/v2/V2Flow.tsx: profile, skill chips, "Couldn't confirm", "Pick the line") can be reached in neither state since CR-62b. With the switch on /v2 is version 2's three-step check; off, it is 404.
- **A step for the round that replaces v1 with v2:** the /privacy page, lib/privacy/messages.ts and facts.ts change only then (the reviewer's answer, CR-45b). The data-flow guard tests (tests/privacyInventory.test.ts I1 to I3, tests/manualCheck83.test.ts M7a) already list `/api/v2/cv` and `app/v2/V2Flow.tsx`.
- **Known limit:** a CV whose skills part has none of the known headings (Skills, Tools, Tech stack, Core skills, Competencies, Skills and tools, Technical skills, Key skills, Kenntnisse, Fähigkeiten, IT-Kenntnisse, EDV-Kenntnisse) gets no section rule, so the AI's skills are shown after the code checks only. Also: two full-width lines in a row can be joined by the width rule.

## CR-42 (2026-12-06, no AI call)

- Branch cr-42-ready, cut from main db47475. **NOT merged.** The owner's decisions are recorded (DECISIONS, 2026-12-06): the business case is approved and stays in private/; his final look is skipped; no analytics; no launch work for now. New: a "Send feedback" email link in the footer of every page (the demo too; app/SiteFooter.tsx, lib/shell/feedback.ts) and one sentence on /privacy (C22). docs/rounds/CR-42-report.md lists every changed sentence.

## CR-41 (2026-12-06, no AI call, no page changed)

- Merged by the reviewer (pull request #14). The owner's rule: a document waiting for his approval lives in `private/`, which git ignores (`.gitignore`, and a line in CLAUDE.md). The business case moved there (git rm of docs/BUSINESS-CASE.md); its two mentions of Germany were removed at his request. The README and the case study now mention it without a link. Older copies stay in the git history and in pull request #12. docs/rounds/CR-41-report.md lists every changed sentence.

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

- On cr-78-deploy-main-only (2026-12-09, CR-78): `npm run verify` green: 353 files, 4,581 passed, 2 skipped; build OK. `npm run e2e` not run (a Vercel setting only).
- On cr-77-readme (2026-12-09, CR-77): `npm run verify` green: 352 files, 4,579 passed, 2 skipped; build OK. `npm run e2e` green: 12, 258 and 233 passed (83 skipped).
- On cr-76-ci-live (2026-12-09, CR-76): `npm run verify` green: 351 files, 4,570 passed, 2 skipped; build OK. `npm run e2e` green: 12, 258 and 233 passed (83 skipped). `npm run smoke:live`: SHIP, 56 of 56.
- On cr-75-typos (2026-12-09, CR-75): `npm run verify` green: 349 files, 4,561 passed, 2 skipped; build OK. `npm run e2e` green: 12, 258 and 233 passed (83 skipped: the sweep at light sizes only).
- On cr-74-qa-kit (2026-12-09, CR-74): `npm run verify` green: 345 files, 4,515 passed, 2 skipped; build OK. `npm run e2e` green: 12, 258 and 229 passed (83 skipped: the sweep at light sizes only).
- On cr-73-demo (2026-12-09, CR-73): `npm run verify` green: 342 files, 4,498 passed, 2 skipped; build OK. `npm run e2e` green: 12, 258 and 162 passed (2 skipped).
- On cr-72-approved (2026-12-09, CR-72): `npm run verify` green: 341 files, 4,488 passed, 2 skipped; build OK. `npm run e2e` green: 12, 258 and 132 passed.
- On cr-71-readme (2026-12-09, CR-71): `npm run verify` green: tsc OK; lint 0 errors, 0 warnings; tests: 341 files, 4,487 passed, 2 skipped; build OK. `npm run e2e` green: 12, 258 and 132 passed. GitHub's checks are the reviewer's to watch since NEXT.md of 2026-12-09.
- On cr-70-finish (2026-12-09, CR-70): `npm run verify` green: tsc OK; lint 0 errors, 0 warnings; tests: 341 files, 4,487 passed, 2 skipped; build OK. `npm run e2e` green: 12, 258 and 132 passed.
- On cr-69-browsers (2026-12-08, CR-69): `npm run verify` green: tsc OK; lint 0 errors, 0 warnings; tests: 339 files, 4,471 passed, 2 skipped; build OK. `npm run e2e` green: 12, 258 and 128 passed. `npm run e2e:engines` green on GitHub (WebKit and Firefox, 12 tests); on this Mac WebKit only.
- On cr-68-live-findings (2026-12-08, CR-68): `npm run verify` green: tsc OK; lint 0 errors, 0 warnings; tests: 339 files, 4,470 passed, 2 skipped; build OK. `npm run e2e` green: 12, 258 and 112 passed.
- On cr-67-sections (2026-12-08, CR-67): `npm run verify` green: tsc OK; lint 0 errors, 0 warnings; tests: 336 files, 4,441 passed, 2 skipped; build OK. `npm run e2e` green: 12, 258 and 100 passed (CR-67b). GitHub's own run is the one that counts for layout: its font is wider than the Mac's.
- On cr-66-depth (2026-12-08, CR-66): `npm run verify` green: tsc OK; lint 0 errors, 0 warnings; tests: 335 files, 4,428 passed, 2 skipped; build OK. `npm run e2e` green: 12, 258 and 80 passed.
- On cr-65-look (2026-12-08, CR-65): `npm run verify` green: tsc OK; lint 0 errors, 0 warnings; tests: 332 files, 4,403 passed, 2 skipped; build OK. `npm run e2e` green: 12, 258 and 72 passed.
- On cr-63-ready (2026-12-08, CR-63): `npm run verify` green: tsc OK; lint 0 errors, 0 warnings; tests: 329 files, 4,389 passed, 2 skipped; build OK. `npm run e2e` green: 12, 258 and 60 passed.
- On cr-42-ready (2026-12-06, CR-42): `npm run verify` green: tsc OK; lint 0 errors, 0 warnings; tests: 250 files, 3,395 passed, 2 skipped; build OK. `npm run e2e` green: 246 passed (12 of them new, the feedback link), and 12 on the demo fixture build.
- The lint gate passes only with 0 errors and 0 warnings (scripts/verifySummary.ts, CR-30).

## Wording

The reviewer approved every sentence of docs/CR-36-CHANGED-SENTENCES.md (CR-37); all earlier words are approved. The five CR-39 case study sentences are approved by the reviewer, 2026-12-06 (CR-40), and so are the feedback link and the privacy sentence C22 (CR-42). Every sentence is approved, by the reviewer; the owner skipped his final look on 2026-12-06. The business case is in `private/BUSINESS-CASE.md`, not on GitHub: the owner approved it on 2026-12-06 and it stays private until he decides to publish it.

## The owner's open steps (before Tuesday 8 December)

None before launch.

1. The access code: the owner does this himself (his words in chat, 2026-12-06); closed here.
2. The final look at the words: closed by the owner's decision of 2026-12-06 (CR-42); he skips it.

Later, not a launch step: on fresh Groq allowance and only on the owner's go, a live run of the check, and of the CV bullets with the cut-start rule. No yield with that rule has been measured yet. A measured live run of the check and of the CV bullets with cut-start comes only on the owner's go.

## Known limits

See [What is left, and known limits](CASE-STUDY.md#what-is-left-and-known-limits) in the case study. The pack's own: measured once, on eight invented cases; the name check is weak in German; a formal "Sie" that only opens a sentence passes the form-of-address check; an invented hard skill that is on neither list is not caught by the skill check; the board's fit levels do not use the check's answers, which are not saved; no code check proves that advice or an outline is not stretched beyond its CV line.

## Read first

1. [README.md](../README.md)
2. [docs/CASE-STUDY.md](CASE-STUDY.md)
3. The last lines of [docs/DECISIONS.md](DECISIONS.md), and, on the owner's computer only, private/BUSINESS-CASE.md
4. [CLAUDE.md](../CLAUDE.md)

Older state is in [HANDOFF-HISTORY.md](HANDOFF-HISTORY.md). Where the case study or an older record cites "HANDOFF" with a date, a CR number or an item number, it means that file.
