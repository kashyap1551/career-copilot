# Branch inventory against step-every-cv

Written in night round CR-N2 (2026-12-04). **Nothing was merged.** Method: `git log` and `git diff --stat` only, comparing with step-every-cv at aef9ece. No file content on another branch was read, nothing was fetched, and no merge was tried. Anything below about behaviour comes from file names and commit messages.

**Update (CR-9, 2026-12-04):** step-7.3, step-8.1 and step-8.2 are merged into step-roadmap-analytics, which starts from step-night-fixes; step-8.3 is not. The night plan drafts are now docs/PLAN-8.1-NIGHT.md and docs/PLAN-8.2-NIGHT.md. The text below is as written before the merge.

**Update (CR-12, 2026-12-04):** step-8.3 (acc97fd) is merged into step-cv-bullets, which starts from main (e7ae6fd; PR #2 is merged). With that, every step of the chain below has been brought in; step-cv-bullets is not merged into main. Conflicts were in three files only: app/accessFetch.ts, lib/ai/errors.ts and app/page.tsx.

**Update (CR-16, 2026-12-04):** step-cv-bullets is merged into main by pull request #3 (merge commit 789d42b). With that, every step of the chain is on main.

## Summary

- **Five branches hold nothing that step-every-cv lacks:** step-7.1, step-9.1, step-9.3, step-fit-levels, integration-check.
- **Four branches hold new work, in one chain:** step-7.3 is inside step-8.1, inside step-8.2, inside step-8.3. step-8.3 holds all of it: 84 commits.
- **The analytics page already exists** (step-8.2), as a block on the first page, not as a separate address.
- **The roadmap report already exists** (step-8.1). No AI file came with it, so the AI-written sentences are not built.

## Every branch

| Branch | Head (date) | Commits step-every-cv lacks | What to do |
|---|---|---|---|
| step-7.1 | 0567623 (11-24) | 0 | nothing; already in |
| step-9.1 | aa39043 (11-25) | 0 | nothing; already in |
| step-9.3 | b3c6a21 (11-25) | 0 | nothing; already in (leave the branch as it is) |
| step-fit-levels | a286681 (11-17) | 0 | nothing; already in |
| integration-check | 1137377 (11-17) | 0 | nothing; already in |
| step-7.3 | e8b8748 (11-17) | 12 | bring in, first |
| step-8.1 | 3831e02 (11-18) | 23 (11 beyond 7.3) | bring in, second |
| step-8.2 | 3401fdd (11-18) | 36 (13 beyond 8.1) | bring in, third |
| step-8.3 | acc97fd (11-24) | 84 (48 beyond 8.2) | bring in later, on its own |

## What each step of the chain adds

### step-7.3: the dated timeline (10 files, 877 lines added, 7 removed)

- Changed: app/roadmap.ts, app/RoadmapView.tsx, lib/saved/messages.ts, tests/roadmap.test.ts, tests/roadmapGuards.test.ts.
- New: tests/timeline.test.ts, tests/roadmapView.test.ts, tests/support/viaPage.ts, docs/PLAN-7.3.md, docs/MANUAL-CHECK-7.3.md.

### step-8.1: the roadmap report (14 files, 1,656 added, 64 removed)

- New: app/roadmapReport.ts, app/RoadmapReportView.tsx, tests/roadmapReport.test.ts, tests/roadmapReportView.test.ts, tests/roadmapCopy.test.ts, tests/support/reportNumbers.ts, tests/support/tenAds.ts, docs/PLAN-8.1.md, docs/MANUAL-CHECK-8.1.md, docs/STATE-2026-11-18.md.
- Changed: app/roadmap.ts (large: "share the roadmap inputs"), app/page.tsx, lib/saved/messages.ts, tests/roadmapGuards.test.ts.
- No file under lib/ai or app/api: **plain code only.**

### step-8.2: analytics (17 files, 2,020 added, 9 removed)

- New: lib/engine/analytics.ts (`tallyLevels`, `askedSkills`), app/analytics.ts (`analyticsFrom`), app/AnalyticsView.tsx, app/screenOutcomes.ts, tests/analytics.test.ts, tests/analyticsEngine.test.ts, tests/analyticsView.test.ts, tests/screenOutcomes.test.ts, docs/PLAN-8.2.md, docs/MANUAL-CHECK-8.2.md.
- Changed: app/roadmap.ts, app/roadmapReport.ts, app/page.tsx, lib/saved/messages.ts.
- From the commit messages (80f086e, fc3303f): level counts, asked skills and your skills; a button; plain bars hidden from screen readers; shown under the report with 10 counted ads and a profile in use. The roadmap inputs are worked out once and shared by the box, the report and the analytics.
- **Not mentioned there:** an "N more ads become Strong if you learn X" block, or anything from the later every-CV work.
- No file under lib/ai or app/api: **plain code only.**

### step-8.3: CV bullets, with a new AI route (58 files, 7,127 added, 10 removed)

- New AI path: app/api/bullets/route.ts, lib/ai/writeBullets.ts, lib/ai/bulletsRequestBody.ts, lib/ai/bulletsRequestHash.ts, lib/schemas/bullets.ts.
- New code and page: lib/engine/bulletCheck.ts, bulletPairs.ts, bulletsFrom.ts, four evalBullets files, app/bullets.ts, app/BulletsView.tsx, two scripts, fixtures/bullet-eval/, many bullet tests, plan, manual check and state documents.
- Changed: app/page.tsx, app/accessFetch.ts, app/timedFetch.ts, lib/ai/errors.ts, lib/engine/evalCvGuard.ts, lib/engine/evalCvRun.ts, lib/saved/messages.ts, package.json, tests/roadmapGuards.test.ts.
- The last commit title records a counted run of 2026-11-24 and its reading. I did not read the document, so I make no claim about the result.

## Where merging will need care

Files that **both** sides changed since they split (at 0ac2632). This is not a conflict list: no merge was tried.

| File | Chain steps that change it | Why it matters |
|---|---|---|
| app/page.tsx | 8.1, 8.2, 8.3 | step-every-cv changed it a lot (about 230 lines: check button, new look) |
| app/roadmap.ts | 7.3, 8.1, 8.2 | every-cv changed it, and so did tonight's fix |
| app/RoadmapView.tsx | 7.3 | new look |
| lib/saved/messages.ts | all four | new sentences on both sides |
| app/accessFetch.ts | 8.3 | the check added its own source there |
| lib/ai/errors.ts | 8.3 | both added a subject; keep both |
| package.json | 8.3 | scripts and dev packages |

With step-night-fixes in the base, **docs/PLAN-8.1.md and docs/PLAN-8.2.md exist on both sides** as different files.

## What the chain has never seen

It split before the demo (9.1), the privacy page and tick (9.3), the new look, and the whole every-CV work. So expect:

- No "At best", no AI-judged rows, no kept unlisted skills, no one-sentence counting in its report and analytics, unless a merge brings them in through shared code.
- Its new views have no styling, and the browser tests' stored words and accessibility counts know nothing about them.
- **Tonight's bug may be there again.** The fix (CR-N2 A) is in app/roadmap.ts. The chain moved the roadmap inputs into a shared function. I did not read it. After merging step-8.1 and step-8.2, tests/roadmapKept.test.ts must stay green, and the report and analytics each need the same kind of test.

## Recommended order (every merge needs the owner's go)

1. **step-night-fixes into step-every-cv.** The bug fix and the night documents.
2. **Before any chain merge:** rename tonight's two drafts to docs/PLAN-8.1-NEXT.md and docs/PLAN-8.2-NEXT.md, so the chain's own plans arrive under their names. Then dry-run each merge (`git merge-tree`).
3. A new branch from step-every-cv. Merge **step-7.3**. All gates and browser tests green.
4. Merge **step-8.1**. Move tonight's fix into the shared inputs; add the report test. Green.
5. Merge **step-8.2**. Add the analytics test. Green. Update the demo only if wanted (9.1b).
6. The owner runs the manual checks 7.3, 8.1 and 8.2 (their documents arrive with the merge), reading old labels against today's page.
7. **step-8.3 last and separately.** It sends CV lines to the AI by a new route, so it needs privacy rows and page text in the same commit, the privacy inventory tests, wording approval, its pinned request hash checked, and its manual check with real calls typed by the owner.

Step-every-cv into main (the pull request named in HANDOFF) can happen before or after steps 3 to 5; it does not depend on them. The order recorded earlier puts the chain after it (PLAN-EVERY-CV section 13), which keeps the first release smaller. **I recommend that: main first, then the chain.**

## Decisions already waiting for this merge (DECISIONS, 2026-11-26 "LATER")

- How the roadmap's "Already Strong" group treats "At best".
- "The chain recheck items".
- "Groq 8.1b only after the D2 answer".

## Not checked

File contents on the chain; whether its tests pass today; whether its manual checks were ever run (the sprint steps 7.3 to 8.3 are not ticked); whether GitHub has moved since the last fetch.
