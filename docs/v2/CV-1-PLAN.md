# CV-1: the live check of the v2 CV reading (CR-45 part 4.8), written before any call

Question: does the v2 CV reading (one call, `lib/v2/readCvV2.ts`, the CV prompt of Day 0, the checks and the sorting of `lib/v2/cvProfile.ts`) keep the real skills and keep the noise out?

## The three CVs
1. The owner's test CV (`fixtures/private-cvs/owner-test.txt`, not in git). Read first.
2. The invented analyst (the demo CV, `lib/demo/data.ts`).
3. The invented developer (`fixtures/known-cases/sam-example-cv.txt`).
Each is cut into logical lines in code (contact details removed) and read once.

## The bar
All of these, for one run:
- **The 8 named skills** are among the owner's skills: JavaScript, TypeScript, SQL, Git, GitHub, HubSpot, competitor analysis, pricing research.
- **None of the 4 noise items** is a skill: Pick and pack, Medium, Hashnode, CSV export. They may appear under experience, projects or writing.
- **Languages and place are filled** in the owner's profile.
- **Every item that the person did not keep has its words in the lines it cites** (checked again, by code, on the saved reading).
- **The two invented CVs** are read without a refusal: the call answers and at least one skill comes out.

## Budget and rules
- At most **15,000 tokens** in all. Before each call the worst case (input estimate plus the 2,500 tokens the reading may write) is asked of the budget; a call that could pass the cap is not made.
- **One run**, one try for each CV. Nothing retries (no 429 wait either). Run again only for a code fault, and name it.
- The model is the one named for the CV task in `lib/v2/models.ts` (provisional until `docs/v2/DAY0-RESULTS.md` names a winner).
- The owner types it: `npm run v2:cv1 -- --dry` prints the plan; the real command is `V2_CV1_GO=yes EXPECT_INSTRUCTIONS_HASH=<hash from --dry> npm run v2:cv1`.
- The results go to `docs/v2/CV-1-RESULTS.md`: counts, the 8 named skills and the 4 noise items, and no other CV words. The raw readings stay in `local-data/v2-cv1/` (not in git).
