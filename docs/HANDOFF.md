# Handoff (state on 2026-12-17, CR-123; older state: HANDOFF-HISTORY.md)

**Live since 15 Dec 2026 (CR-114, the owner):** `ATS_ENABLED`, `INTERVIEW_ENABLED` and `GAPS_ENABLED` are all true since 15 Dec: advice, interview prep and the CV file check are live. The Market view is off.

## Branches
- **main** (24af786): everything up to CR-117 (#38 and #39 merged).
- **cr-118-label** (pushed, not merged, no pull request yet): CR-118 and this file. The owner opens the pull request and says go to merge.

## CR-123 (branch cr-123-polish, pushed, not merged)
Final polish: the footer of every page and the front page under its two buttons say the site is still being built; the front page says which button needs the access code; every access-code field shows where the code is; four pages that had no way back have a "Back to the app" link. Words approved by the reviewer (an AI), at the owner's request, 17 Dec 2026 (L59 to L61). Pictures: screenshots/cr-123. List of places and findings: docs/rounds/CR-123-report.md.


## CR-127 (branch cr-127-hero, from main, pushed, not merged, no pull request)
UX-1, Career Co-pilot's part: the code's whereabouts are no longer given as a CV; it is asked for at contact@chinmaykashyap.com (a mailto link: the code box, the demo's own-CV card, one note under the hero's two buttons). On a phone the two buttons stack at full width. No nav item opens the code box in this product, so "Enter access code" was not added (the owner decides). Record: docs/rounds/CR-127.md.

## CR-126 (branch cr-126-real-run-fixes, from cr-123-polish, pushed, not merged, no pull request)
Two fixes from a real run. (1) A line of the ad's benefits part ("We offer hybrid work ...") was counted as a met must-have (5 of 6 where it is 4 of 5): plain code (lib/v2/benefitsRule.ts) now takes out a requirement whose quote lies only under a benefits heading or in a sentence that begins We offer / We provide / Wir bieten; the AI's frozen instructions are untouched. (2) The access-code sentence under every code box shows its address as a mailto link; the words are the approved L61. Record: docs/rounds/CR-126.md.

## CR-120 (branch cr-120-demo, pushed, not merged)
The demo now shows the CV file check (run in advance on an invented PDF). The two-label difference was a real rule (a missing must-have language makes Long shot); a line under the label says so. Footer and access sentence changed, and the label line, the CV-check heading and notes (L55 to L58) approved by the reviewer (an AI), at the owner's request, 16 Dec 2026 (CR-121). cr-119-market is merged into this branch. **Waiting for the owner:** `npm run demo:after -- --dry`, then `DEMO_AFTER_GO=yes npm run demo:after` (cap US$0.30, at most about US$0.23), read private/demo-after-rating-sheet.md, then `npm run demo:after-build` (free) and commit lib/v2/demo/preparedAfter.json: then the demo shows advice and interview prep for BI Engineer and Management Reporting Lead. Details: docs/rounds/CR-120.md.

## Done today (16 Dec), all free
- CR-105b: the 16 refused calls were the runner's fault; fixed. CR-110: six interview pairs run. Ratings by an AI: 0 of 53 and 0 of 38 claim more than the CV.
- CR-113, 114, 116: words and I25 approved by the reviewer (an AI), at the owner's request.
- CR-115: a new role starts a new CV line; hints starting with "it" rewritten.
- CR-116/117: German CVs keep more questions; a refused hint leaves the CV line alone.
- CR-118: label cut from 143 to 106 characters; private case study updated. Paid spend today US$0.75.

## Waiting
- **Owner:** the pull request; read private/CASE-STUDY-SITE.md. Optional paid runs, typed by him only (each may stop at its cap): `npm run hard:prep -- --dry`, then `CR105B_HARD_GO=yes npm run hard:prep` (H2, H5, H8; cap US$0.25, 0.205 used); `npm run interview:cr110 -- --dry`, then `CR110_GO=yes npm run interview:cr110` (N4; cap US$0.60, 0.546 used).
- **Reviewer:** the case study draft. **Builder:** nothing.

## Standing rules
- No real AI call by the builder; never set a `*_GO` word; never read .env files or real CV text in files.
- Commit by named files, with 257561071+kashyap1551@users.noreply.github.com. Push only when tsc, lint (0/0), tests, build and browser suites are green. No force-push, reset --hard, stash, branch deletion or git clean; merging needs the owner's go.
- New or changed sentences stay DRAFT until approved; record approvals as "the reviewer (an AI), at the owner's request". Drafts for approval stay in git-ignored private/.
- Code decides; the AI reads and writes; never invent experience. Pinned: ad hash 85357f8fac, CV 193e02ee3f, vocabulary e96370fe4c, interview instruction d748a5f7ec; AI prompt text frozen. Existing tests change only when the prompt says so, recorded in DECISIONS.
- Never commit eval-runs/, local-data/, private/.

## CR-119: the Market view v2 run is recorded (docs only)
The owner ran it on 16 Dec 2026 (US$0.020 of 0.50). Type right 35 of 40 (bar 36): not met. Pairs 167 of 171, 98% (bar 85%): met. Non-skills given a skill 1 (bar 2): met. The 40 labels were made by the reviewer (an AI), not a person. 4 of 5 type misses are soft skills ("skill" in the key, "trait" from the AI). The Market view stays off. Labels not changed, nothing re-scored. Next, written down only: add to the label guide (type descriptions in scripts/market/typeSetMain.ts) that soft skills are traits, then label a fresh set before any new run. Details: docs/rounds/CR-119.md.
