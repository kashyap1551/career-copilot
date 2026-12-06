# CV-2: the second live check of the v2 CV reading (CR-45c), written before any call

Question: with the CV prompt rule "each skill or tool is its own item, a level goes in its own field" and the code split as a safety net, does the v2 CV reading keep the real skills as items of their own and keep the noise out? CV-1 (docs/v2/CV-1-RESULTS.md) found the model gave "JavaScript and TypeScript basics", "Git and GitHub", "SQL basics" and "CRM (HubSpot)" as one item each.

## What is new
- **The CV prompt of CV-2** (`lib/v2/promptsC.ts`, hash **e514ead2ab**): the first CV prompt with one rule changed: each skill or tool is its own item (never "Git and GitHub"), and a level goes in a `level` field, not in the name ("SQL basics" is SQL with the level "basics"). The answer's skills have a `level` (null when the CV gives none): `cvReadSchemaC` in `lib/v2/schemas.ts`. The first prompts (hash fddb66ae19 with the other two) and the Day 0B prompts (005a88c15d) are not edited. The app's route keeps the first CV prompt until this check is read.
- **The code split** (`lib/v2/skillSplit.ts`, in `buildV2Cv`): " and ", " & ", "/" and "," inside an item are split; "X (Y)" gives X and Y when Y is a tool or product name (every word starts with a capital letter or a digit, and it is not a level); "X (basics)" gives X with a level; a level at the end is shared with the items joined by "and", "&" or a slash before it. The original phrase is the item's `quote`. Each piece's own words are checked in the lines it cites, as before. Known limits: a short list of names stays whole ("Pick and pack", "Research and development", "CI/CD", "PR/FAQ", "A/B", ...); any other name with " and " or "/" in it is split; German "und" is not a separator.
- **The pacing** of the script (the same as Day 0B): Groq's headers and the last-60-seconds rule (docs/DECISIONS.md, CR-45c); up to 3 waits after a 429 that names a wait; a daily limit stops the run cleanly.

## The three CVs and the bar: the same as CV-1
1. The owner's test CV (`fixtures/private-cvs/owner-test.txt`, not in git). Read first.
2. The invented analyst (the demo CV, `lib/demo/data.ts`).
3. The invented developer (`fixtures/known-cases/sam-example-cv.txt`).

All of these, for one run:
- **The 8 named skills** are among the owner's skills: JavaScript, TypeScript, SQL, Git, GitHub, HubSpot, competitor analysis, pricing research. **A named skill counts when it is an item's name after the split** (the same exact-name test as CV-1; the bar is not loosened).
- **None of the 4 noise items** is a skill: Pick and pack, Medium, Hashnode, CSV export.
- **Languages and place are filled** in the owner's profile.
- **Every item that the person did not keep has its words in the lines it cites** (checked again, by code, on the saved reading).
- **The two invented CVs** are read without a refusal: the call answers and at least one skill comes out.

## Budget and rules
- **Cap: 15,000 tokens** in all. Before each call the worst case (input estimate plus the 2,500 tokens the reading may write) is asked of the budget; a call that could pass the cap is not made.
- One try for each CV, with the waits above after a 429 that names one. A saved reading is kept and rebuilt by the current code without a new call; a saved reading that is a failed call is asked again when the command is typed again.
- The model is the one named for the CV task in `lib/v2/models.ts` (gpt-oss-120b, provisional).
- **The owner types it:** `npm run v2:cv2 -- --dry` prints the plan, the cap and the hash; the real command is `V2_CV2_GO=yes EXPECT_INSTRUCTIONS_HASH=e514ead2ab npm run v2:cv2`. It needs its own go word; CV-1's does not open it.
- The results go to `docs/v2/CV-2-RESULTS.md`: counts, the 8 named skills and the 4 noise items, how many skill items the code split, and no other CV words. The raw readings stay in `local-data/v2-cv2/` (not in git).
