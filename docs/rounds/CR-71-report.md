# CR-71 report (2026-12-09): the README describes version 2, with new pictures; the last live check is recorded. No AI call. Not merged.

Branch cr-71-readme, cut from main after #23.

## Decide before merging

1. **How to ask for access.** The README says: write to the owner with the "Send feedback" link at the foot of any page. If access should be asked for another way, say how.
2. **The three version 1 pictures are removed.** No page about version 1 shows them. They stay in the git history.
3. **The 9 December check is recorded without the ad's own lines** (rule 8). The round file quotes two short pieces of them and is committed as written.
4. **No cost is on record for the checks of 8 December,** and the README's table says so.

## What changed

- **README:** version 2 as live, access on request, how the AI is checked, privacy in the approved sentences, the live checks and costs, how to run it.
- **Pictures** (docs/img/): the first screen, a result with met, partly, missing and a job condition, and the same result on a phone. All from the built site, with an invented CV and ad and made-up AI answers.
- **`npm run readme:shots`** now takes these three, from the same local build as version 2's browser tests.
- **Case study:** one line at its top; nothing else.
- **Records:** DECISIONS, CR-71 A1 to A3.

## New DRAFT words

- The case study line: "This tells the story of version 1; the story of version 2, which is live now, is coming."
- The README, with its picture descriptions. Not new: its Live line, demo line, "The business side" and the first three privacy paragraphs (approved sentences, word for word).

## Commands changed or skipped

`git switch main && git pull` was refused (the new round file was not yet committed), so the branch was cut from the fetched main. The local `main` was not touched. Nothing needed the owner's approval.

## 4D

- **Measured:** `npm run verify` exit 0: 341 test files, 4,487 passed, 2 skipped, build OK. `npm run e2e` exit 0: 12, 258 and 132 passed. GitHub: left to the reviewer (NEXT.md). No break check: the round adds no rule to the app.
- **Cut and why:** the test run's percentages are not in the README: version 2's story waits for the owner. It links the results file instead.
- **Left for Deploy:** the owner's approval of the DRAFT words, then the merge.

## Closing

- **Out of scope:** the app, its words and its prompts; the case study beyond one line.
- **A failure that would surprise a junior engineer:** the old README was still true to its tests and wrong about the product: it named Groq and "free tiers only" a day after version 2 went live on paid credits.
- **Did we solve the right problem?** Yes for a visitor to the repository. Whether they can get an access code depends on the answer to point 1.
