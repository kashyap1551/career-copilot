# Handoff (state on 2026-12-28, CR-150; older state: HANDOFF-HISTORY.md)

**What it is:** Career Co-pilot. Add a CV, paste a job ad, see where you stand requirement by requirement, with a CV line as proof. Code decides and counts; the AI reads and writes. Live: https://career-copilot-theta-seven.vercel.app (the demo needs no code; Check my fit needs the access code).

**Live since 15 Dec 2026 (CR-114, the owner):** `ATS_ENABLED`, `INTERVIEW_ENABLED` and `GAPS_ENABLED` are all true since 15 Dec: advice, interview prep and the CV file check are live. The Market view is built, tested twice and **off, not shipped** (type 35 of 40, bar 36).

## Branches (stacked, all pushed, none merged, no pull request open for 126 to 125)
- **main** (4898a24): up to CR-121 (the demo's CV file check, label line, footer; #41 merged).
- **cr-123-polish** (0b116cf): "Still being built" in every footer and on the front page; which button needs the code; the code's whereabouts under every code field; "Back to the app" on the 404, interview demo, Market demo and Market page; and (0b116cf) the front page's first screen tighter on phone widths only, so V2L-46 passes on the live check.
- **cr-126-real-run-fixes** (1b7fadb, on 123): a line of the ad's benefits part ("We offer ...") is never a requirement (plain code, lib/v2/benefitsRule.ts; the AI's frozen instructions are untouched), so a real run's 5 of 6 is 4 of 5; the access-code sentence under every code box shows its address as a mailto link (words unchanged). Record: docs/rounds/CR-126.md.
- **cr-124-demo-after** (on 126, by a merge, not a rebase: it was pushed): the demo shows prepared advice and interview prep for BI Engineer and Management Reporting Lead (the owner's run of 17 Dec, US$0.065; 0 of 19 pieces claim more than the CV, rated by the reviewer, an AI).
- **cr-125-docs** (on 124, by a merge): README matched to the live product, new pictures, this file. Merge in order 123, 126, 124, 125, or open one pull request from cr-125-docs.

## CR-127 (branch cr-127-hero, from main, pushed, not merged, no pull request)
UX-1, Career Co-pilot's part: the code's whereabouts are no longer given as a CV; it is asked for at contact@chinmaykashyap.com (a mailto link: the code box, the demo's own-CV card, one note under the hero's two buttons). On a phone the two buttons stack at full width. No nav item opens the code box in this product, so "Enter access code" was not added (the owner decides). Record: docs/rounds/CR-127.md.

## The night of 27 Dec 2026, CR-128 to CR-138 (branch overnight-1227, from cr-127-hero, pushed, not merged, no pull request, nothing on the live site)
- Six invented people walked the site (AI helpers saw pictures only) and a script broke it: findings in docs/rounds/CR-129-issues.md. Repairs: docs/rounds/CR-132.md. The CV file check's new way in: docs/rounds/CR-133.md. The second walk and its repairs: docs/rounds/CR-135.md (its four weight-3 findings repaired and walked again, docs/rounds/CR-137.md and CR-138.md). Numbers before and after: docs/SCORECARD.md. Compared with three products: docs/COMPARED.md.
- **40 new sentences are DRAFT** (N1 to N40, docs/WORDS-TO-APPROVE-1227.md). Proposals that need the owner: private/PROPOSALS-1227.md.
- No AI was asked anything: every answer in its place was written by hand.

## The night of 27 to 28 Dec 2026, CR-139 to CR-142 (branch week-1228, from overnight-1227, pushed, not merged, nothing on the live site)
- CR-139: the two faults only GitHub saw (zod asked for `eval`; a word cut at large text). (Since CR-144 Firefox is installed on this Mac too: `npx playwright install firefox` once, then `npm run e2e:engines` runs Safari's engine and Firefox here; 12 of 12 pass.) CR-140: the years rule (the owner's yes: under half is Missing). CR-141: "Plan my CV for this ad", no AI. CR-142: three invented people walked to the plan.
- New sentences are DRAFT: docs/WORDS-TO-APPROVE-1228.md. Proposals: private/PROPOSALS-1228.md. No AI was asked anything.

## By day, 28 Dec 2026, CR-143 to CR-147 (branch week-1228, pushed, not merged, nothing on the live site)
- CR-143: large text in a wide (Linux-like) font no longer cuts words at 390 px; at 320 px with 200% text some still break. CR-144: Firefox installed here.
- CR-145: with no stated number, years are counted from a CV's dates, only downwards, and the row shows the dates. CR-146: long duties starting with a verb are their own lines; "Leave out or shorten" keeps lines under every job. CR-147: three more invented people walked to the plan; the six findings rated 3 were repaired (docs/rounds/CR-147.md).
- DRAFT words: W16, W18, W15, W31, W32, W33 (docs/WORDS-TO-APPROVE-1228.md and -1228B.md). No AI was asked anything.

## The evening of 28 Dec 2026, CR-148 to CR-151 (branch week-1228, pushed, not merged, nothing on the live site)
The parts were chosen by the reviewer (an AI), not by the owner. CR-148: five small things. CR-149: "What decides first" above the rows (word lists, no AI; docs/rounds/CR-149.md has the measured numbers and what it misses). CR-150: three invented people walked to the plan, and four more looks followed; what was rated 3 and 4 is repaired in words or in plain code, and a last look put the four last places at 2 or lower. Three wishes to count differently were not followed (a counting rule needs the owner's OK; docs/rounds/CR-150.md). New: code adds a second language an ad names and the AI's reading left out. CR-151: private/LOOK-1229.html, the live version beside the new one, for the owner's yes or no; two faults of this branch found on the pictures and repaired (docs/rounds/CR-151.md). DRAFT words: docs/WORDS-TO-APPROVE-1229.md (W34 to W58). Proposals: private/PROPOSALS-1229.md. No AI was asked anything.

## Waiting
- **Owner:** open the pull request and say go to merge. Read private/INTERVIEW-NOTES.md (not committed). Optional paid runs, typed by him only: `npm run hard:prep -- --dry` then `CR105B_HARD_GO=yes npm run hard:prep` (cap US$0.25); `npm run interview:cr110 -- --dry` then `CR110_GO=yes npm run interview:cr110` (N4, cap US$0.60).
- **Reviewer:** /privacy does not say the footer now links to my site (a plain link, sends nothing); needs approval to change.
- **Next idea, written down only:** write into the Market view's label guide that soft skills are traits, label a fresh set, then one new run.

## Known limits
No real user has tried it. Every rating was made by an AI reviewer. The demo has no top menu (its own banner and "Leave the demo", by design). A switched-off page answers with status 200.

## Standing rules
- No real AI call by the builder; never set a `*_GO` word; never read .env files or real CV text.
- Commit by named files, with 257561071+kashyap1551@users.noreply.github.com. Push only when tsc, lint (0/0), tests, build and browser suites are green. No force-push, reset --hard, stash, branch deletion or git clean; merging needs the owner's go.
- New or changed sentences stay DRAFT until approved ("the reviewer (an AI), at the owner's request"). Pinned hashes and AI prompt text are frozen (see DECISIONS). Never commit eval-runs/, local-data/, private/, screenshots/.
