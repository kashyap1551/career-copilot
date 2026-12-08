# CR-62b — The job-link reader behind the switch, and the go-live wording list

Written by the reviewer, 2026-12-08. Stay on `cr-44-v2-day0`. **No AI call and no network call.** Never read `.env*`, never set `V2_ENABLED` or `V2_SET2_GO`. Commit by named files, messages starting "CR-62b". Push; do not merge. Every sentence in this round file is approved; new sentences a user will see are DRAFT.

**Never open, print or copy the key files, the ads or the CVs into a committed file** (CLAUDE.md rule 8).

**Done when:** with the switch off, the whole site is word for word and behaviour for behaviour what `main` serves today, job links included; with the switch on, nothing changes from CR-62; `docs/v2/GO-LIVE-WORDING.md` lists every sentence a visitor can see with the switch on; both checks are green; the report is written.

## Why this round

CR-62's report found that the job-link reader is not behind the switch. Merged with the switch off, the old page would start opening job links, and the old /privacy page would not mention it. Go-live step 1 ("merge with the switch unset: version 1 as before") must be true before anyone merges.

## A. Records (one dated line each in `docs/DECISIONS.md`)

1. **The reviewer accepts CR-62.**
2. **Answer to CR-62's point 1:** the job-link reader goes behind `V2_ENABLED`, as the builder advised. No new wording.
3. **CR-62's point 2 is taken into the go-live steps:** at step 2, the owner sets the OpenRouter account to "ZDR only" before the key is used. The reviewer checks that setting's name on OpenRouter's own pages before guiding the owner.

## B. The link reader behind the switch (tests first)

1. **Switch off:** version 1's ad box is exactly as on `main`: its label, its placeholder ("Paste the job ad here…"), no "Read this link" button, no link notice. The link-reading route answers as if it did not exist, as the v2 routes do when the switch is off.
2. **Switch on:** everything CR-56 to CR-62 built stays as it is.
3. **A whole-page test for each state**, as CR-62 did for /privacy: the switch-off page text of the home page and the version 1 check equals today's text on `main`, saved as a file in `tests/`.
4. A short list in the report of **every other feature on this branch that `main` does not have**, and whether the switch hides it. Anything that shows with the switch off and is not on `main` today goes behind the switch too, or is named in "Decide before merging".

## C. The go-live wording list (`docs/v2/GO-LIVE-WORDING.md`)

1. One table, page by page, of **every sentence a visitor can see with the switch on**: the v2 page and its steps, the report, the messages and errors, the job-link messages, /privacy. Each row: the sentence, where it shows, and its state (APPROVED with date, or DRAFT).
2. **Sentences written for building, not for visitors** (for example "Version 2 is built one step at a time. This round: the CV step." or "Next round."): if any still shows with the switch on, list it apart under "To remove or replace" with your proposal. Do not change visitor wording in this round.
3. Mark the sentences the AI writes (reasons it gives) apart: they are not ours to approve word by word.

## D. Checks
- Break checks (each seen red, then restored): (1) show the "Read this link" button with the switch off and show a test fail; (2) let the link route answer with the switch off and show a test fail.
- `npm run verify` and `npm run e2e` exit 0. Push, then wait for GitHub's checks to pass.

## E. Report (`docs/rounds/CR-62b-report.md`) and handoff
- **Decide before merging**, what changed, the list of B.4, and the number of DRAFT sentences in the wording list.
- **The 4D lines:** Measured, Cut and why, Left for Deploy (the owner's approval of the wording list, then the go-live steps in HANDOFF).
- **Closing:** out of scope; a failure that would surprise a junior engineer; did we solve the right problem.
- Update `docs/HANDOFF.md`: the go-live steps now start after the owner approves `GO-LIVE-WORDING.md`, and step 2 includes "ZDR only".

## Not in this round
Any change to visitor wording; the merge; any setting in Vercel or OpenRouter.
