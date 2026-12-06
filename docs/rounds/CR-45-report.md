# CR-45 report

**STATUS: STOPPED at part 2 (the live Day 0 run), and the live CV-1 check is not run either.** Parts 1 and 4 (everything that needs no live call) are done, green and pushed on `cr-44-v2-day0`. Not merged. I made no AI call.

## Why it stopped
When I started the Day 0 command, the permission system of this session refused it ("destructive or unwanted action"). The round says it is the owner's go, but that go is only written in this file, and CLAUDE.md says real runs are typed by the owner. I did not look for another way round it. Part 2 and the live part of 3 and 4.8 wait for the owner to type the two commands below. Part 3 (the decision) and the DAY0B plan depend on the Day 0 results, so they were not started.

## The owner's commands (type them in the project folder; `.env.local` is loaded by the script, I never read it)
1. Day 0 (about half an hour, at most 320,000 tokens in all and 170,000 for each model; it stops by itself before a call that could pass either):
   `V2_DAY0_GO=yes EXPECT_INSTRUCTIONS_HASH=fddb66ae19 npm run v2:day0`
   It writes `docs/v2/DAY0-RESULTS.md` with the models as A and B only. Hash unchanged by part 1 (only code changed).
2. CV-1 (three readings, at most 15,000 tokens, no retry): `npm run v2:cv1 -- --dry` first, then
   `V2_CV1_GO=yes EXPECT_INSTRUCTIONS_HASH=fddb66ae19 npm run v2:cv1`
   It writes `docs/v2/CV-1-RESULTS.md` (counts, the 8 named skills and the 4 noise items; no other CV words).
After the Day 0 file is committed, the next session reads `local-data/v2-day0/blind.json`, adds the line naming model A, and does part 3.

## Part 1, done (commit 3d23785)
- The verdict: qualities are never counted (any group); coverage rule: fewer than half of the non-quality must-haves judged gives "Not enough to judge". V2-PRD 4.4 changed to match. Tests V12 to V16 added, V1 to V11 unchanged and green.
- Key verdicts recomputed with the same code (table in the amendment at the end of `docs/v2/DAY0-PLAN.md`): only P07 changed (Good to Stretch). **P12 stays Strong** (3 of its 4 non-quality musts judged, all met); you may want to read that key. Now 9 Long shot, 2 Stretch, 1 Strong.
- The verdict bar must beat the easy answer (strictly more than always answering the most common key level: 9 of 12, so at least 10 of 12 are needed). The results file prints the key-against-model table and the baseline line.
- Break checks (qualities counted, coverage rule removed, a tie counted as beating the baseline): each turned a test red; files restored equal.

## Part 4, done (commit 50d252a), no live call
- Logical lines: a full-width line (at least 90% of the CV's longest, at least 60 characters) that stops without a full stop joins the next line, so "Claude / Code" and "GitHub / Actions." now join. Checked on the owner's CV locally (no text copied into a file); tests use invented text.
- `/v2` (live pages unchanged): CV step with the file or paste box, the same access box, consent tick and privacy words as v1; the profile fills itself (languages and levels, place, years of work, education completed or in progress), all editable; skills as compact chips grouped Tools, Methods, Domains; "Couldn't confirm" with Keep ("kept by you" if a cited line exists, else "your word"); experience and projects folded; steps 2 and 3 say "Next round."
- Route `/api/v2/cv`: kill switch, access code, request limits as `/api/cv`; one reading, no retry; code checks every item's words in its lines. Model per task in `lib/v2/models.ts`, **provisional** (gpt-oss-120b) until Day 0 names a winner.
- Noise rule: a skill counts only if a line of the CV's skills section names it (when the CV has such a section). Tests for the 8 present and the 4 absent; 5 break checks (noise counted, skills section skipped, no words check, Keep always evidence, no width rule) each turned tests red; files restored equal.
- Tests: `npm run verify` green (tsc OK; lint 0 and 0; 265 files, 3,511 passed, 2 skipped; build OK). `npm run e2e` green: 264 passed, 2 skipped (the desktop-only one-screen check on the two phones). New e2e on `/v2`: desktop, phone, light, dark; axe 0 serious and 0 critical in all four.
- CV-1 plan `docs/v2/CV-1-PLAN.md` committed before any call; the script has `--dry` and a stand-in test.

## Tokens and minutes
No live run: 0 tokens, 0 minutes.

## New sentences
All DRAFT, listed in `docs/v2/DRAFT-SENTENCES.md` (the "Your CV can't show these..." sentence is in the PRD, built in a later round). The privacy words are unchanged.

## Questions for the reviewer
1. **Existing tests edited**, not listed in the round: `tests/privacyInventory.test.ts` (I1 route list, I2 postJson count and no-effect list, I3 href list) and `tests/manualCheck83.test.ts` (M7a folder list). Each only adds `/api/v2/cv` and `app/v2/V2Flow.tsx`; their own header says a new route fails them until the list is changed by hand. I did **not** change a privacy sentence, `facts.ts` or the /privacy page: the same CV goes to the same service behind the same doors. Is that right, or should /privacy name the v2 reading?
2. **Day 0 keeps the CR-44 line numbers.** The new width rule renumbers the CV lines, and the pair keys cite those numbers, so Day 0 runs with the rule off (`byWidth: false`, pinned by test DP5). CV-1 and the app use it on. A long known limit: two full-width lines in a row (for example two long degree lines) would be joined.
3. Keep: I followed the round literally: a kept item counts as evidence if a line it cites exists, even when its words are not in it. The stricter choice (no evidence for a refused item) would make the rule empty. OK?
4. A CV whose skills part has no heading in my short list (Skills, Technical skills, Kenntnisse and a few more) gets no section rule, so noise could come back as skills there.
5. `docs/v2/mockups/` is in the working tree, untracked and not mine; I left it uncommitted.
6. Process slips: I ran `sed -i.bak` once on `/dev/null` by mistake (no file changed) and once on a scratch helper earlier (CR-44b, disclosed). Nothing in the repo was edited with sed.
