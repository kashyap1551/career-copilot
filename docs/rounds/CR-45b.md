# CR-45b — After the owner's runs: finish CR-45, with the reviewer's answers

The owner typed the live runs himself, in a terminal:
1. `npm run v2:cv1 -- --dry`
2. the Day 0 run
3. the CV-1 run

Their saved files are in `local-data/`. Stay on `cr-44-v2-day0`; never read `.env*`; commit by named files with the noreply address, messages starting "CR-45"; do not merge; no `sed -i`.

## A. If a run did not finish
Look at the saved files and the terminal log, if the owner pasted one.
- If the Day 0 run stopped before the end, write what was done, and give the owner the same command again (saved answers are reused).
- Do not run anything live yourself.

## B. Finish CR-45 from part 2.3
1. Write and commit `docs/v2/DAY0-RESULTS.md`.
2. Unblind: add one line naming model A.
3. Do part 3, the decision.
4. Write the CV-1 results against `docs/v2/CV-1-PLAN.md`.

## C. The reviewer's answers to the CR-45 questions
1. **The guard tests:** right. The /privacy page changes only when v2 replaces v1. Note it in HANDOFF as a step for that round.
2. **Day 0 line numbers:** right.
3. **"Keep":** use the stricter rule.
   - A kept item whose words are not in its line is "your word": shown on the profile and never counted as evidence.
   - It counts only if the user points to a line that holds its words: add a small "Pick the line" choice. (DRAFT)
   - Tests: a kept item without a valid line never makes a requirement "met".
4. **The skills headings:** add Tools, Tech stack, Core skills, Competencies, Skills and tools, Kenntnisse, Fähigkeiten, IT-Kenntnisse and EDV-Kenntnisse. A CV with no such heading gets the AI's skills only after the noise rule; that is a known limit in HANDOFF.
5. **`docs/v2/mockups/`:** the reviewer put it there. The owner approved those mockups. Commit it as "CR-45: v2 mockups approved by the owner".

## D. Finish
1. Run `npm run verify` and `npm run e2e`; both must be green.
2. Push.
3. Write `docs/rounds/CR-45-report.md` with STATUS DONE, the Day 0 results and the winner, the decision, the CV-1 results, tokens and minutes.
4. Print the hash.
