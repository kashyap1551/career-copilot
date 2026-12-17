# Handoff (state on 2026-12-17, CR-125; older state: HANDOFF-HISTORY.md)

**What it is:** Career Co-pilot. Add a CV, paste a job ad, see where you stand requirement by requirement, with a CV line as proof. Code decides and counts; the AI reads and writes. Live: https://career-copilot-theta-seven.vercel.app (the demo needs no code; Check my fit needs the access code).

**Live since 15 Dec 2026 (CR-114, the owner):** `ATS_ENABLED`, `INTERVIEW_ENABLED` and `GAPS_ENABLED` are all true since 15 Dec: advice, interview prep and the CV file check are live. The Market view is built, tested twice and **off, not shipped** (type 35 of 40, bar 36).

## Branches (stacked, all pushed, none merged)
- **main** (4898a24): up to CR-121 (the demo's CV file check, label line, footer; #41 merged).
- **cr-123-polish** (ec8ccf7): "Still being built" in every footer and on the front page; which button needs the code; the code's whereabouts under every code field; "Back to the app" on the 404, interview demo, Market demo and Market page.
- **cr-124-demo-after** (c46ac83, on 123): the demo shows prepared advice and interview prep for BI Engineer and Management Reporting Lead (the owner's run of 17 Dec, US$0.065; 0 of 19 pieces claim more than the CV, rated by the reviewer, an AI).
- **cr-125-docs** (on 124): README matched to the live product, new pictures, this file. Merge in order 123, 124, 125, or open one pull request from cr-125-docs.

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
