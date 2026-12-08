# CR-45 report (finished in CR-45b)

**STATUS: DONE.** Everything in CR-45 and CR-45b that needs no live call is built, green and pushed on `cr-44-v2-day0` (not merged). **The Day 0 result is that no model meets every bar.** The next live run, Day 0B, is written, tested and waits for the owner to type it. I made no AI call.

## Day 0 (owner's run, 9:03 to 9:16; docs/v2/DAY0-RESULTS.md, committed first, then unblinded)
- **A was `qwen/qwen3.8-27b`; B was `openai/gpt-oss-120b`.** Tokens: A 18,907 (about 4 minutes), B 62,729 (about 8 minutes): 81,636 of 320,000.
- **qwen was not judged:** 13 of its 27 calls were refused with 429 (6 ads, 6 matchings, 1 CV). Its numbers (38% found, 0 of 12 verdicts) measure the refusals.
- **gpt-oss-120b:** 3 failed calls (status 400: ads v2-06, v2-09 and the owner's CV; cause unknown, so two pairs were not matched). Met: invented 0.7%, must or nice right 98.7%, tasks found 83.3%, citations valid, budget (7,803 tokens and 8.7 s at most for a pair). Missed: key requirements found 75.3% (91.2% of those in the 10 ads it read; the misses are mostly logistics, 6 of 11), status agrees 48.9%, evidence agrees 68.1%, verdict same level 4 of 12, beats the baseline no (33.3% against 75.0%), within one level 10 of 12.
- Its matching mistakes: key "partly" became "can't tell" 17 times and "missing" 14 times; key "missing" became "can't tell" 16 times.

## The decision (part 3)
No winner. `lib/v2/models.ts` keeps gpt-oss-120b for all three tasks, **provisional** (the only model measured fairly); in DECISIONS. Two fixes proposed in docs/v2/DAY0B-PLAN.md:
1. **Built:** prompt rules (facts of the job as logistics musts, summaries at most 12 words; "can't tell" never for a skill, tool, degree, language or experience; what "partly" means), a larger output limit for the ad reading (3,500 to 5,000; matching 3,500), and diagnostics: a failed call now records the service's error type and code and the length of a rejected output, never its words. New hash **005a88c15d** (the first prompts are untouched, hash still fddb66ae19; test P1 pins both). One model, at most 150,000 tokens, same set, keys and bars.
2. **Not built, for you to decide:** the CV reading names each skill alone ("Git and GitHub" is two items); needs its own CV-1.
**The owner's commands:** `npm run v2:day0b -- --dry`, then `V2_DAY0B_GO=yes EXPECT_INSTRUCTIONS_HASH=005a88c15d npm run v2:day0b` (about 10 minutes; stops by itself before 150,000 tokens). Break checks: first prompts used, cap not enforced, a service message carried, a prompt rule dropped: each turned a test red (the first break of the message carrier turned nothing red; I strengthened test DG1 and it then did).

## CV-1 (owner's run; docs/v2/CV-1-RESULTS.md, with notes)
Not met. 3,738 of 15,000 tokens; the owner's CV took 4.5 s.
- Passed: no noise item is a skill; languages (5) and place filled; all 44 items have their words in their lines; 0 "couldn't confirm".
- Failed: **named skills 2 of 8 exact** (six came as "JavaScript and TypeScript basics", "SQL basics", "Git and GitHub", "CRM (HubSpot)"; all 8 would be found as whole words, but the bar said names, so it stands). **Both invented CVs were refused with 429:** a fault in our script, which asked three readings within 4 seconds right after Day 0. Fixed: it now waits for Groq's headers (test K7, break check red). A second CV-1 is typed by the owner after fix 2 is decided.

## The reviewer's answers (CR-45b part C), done
1. Guard tests: right; HANDOFF has the step for the round that replaces v1.
2. Day 0 line numbers: right.
3. **Keep, stricter:** a kept item is "your word" and never evidence; new "Pick the line" choice (DRAFT) makes it evidence only if the chosen line holds its words (tests CP7, CP7b, CP7c: a kept item without a valid line never gives evidence for a skill; 3 break checks red).
4. **Headings:** Tools, Tech stack, Core skills, Competencies, Skills and tools, Kenntnisse, Fähigkeiten, IT-Kenntnisse, EDV-Kenntnisse (and the earlier ones); test CP10 for each; the known limit is in HANDOFF.
5. `docs/v2/mockups/` committed as "CR-45: v2 mockups approved by the owner".

## Checks
`npm run verify` green: tsc OK; lint 0 and 0; 266 files, 3,523 passed, 2 skipped; build OK. `npm run e2e` green: 264 passed, 2 skipped; `/v2` axe 0 serious and 0 critical in desktop, phone, light and dark, including the new "picked" state.

## Tokens and minutes
By me: none. By the owner: Day 0 81,636 tokens, about 13 minutes; CV-1 3,738 tokens, seconds.

## New sentences
All DRAFT in docs/v2/DRAFT-SENTENCES.md (the five of "Kept without a line" and "Pick the line" are new in CR-45b; "kept by you" now means a picked line, "your word" a kept item without one).

## Questions for the reviewer
1. Fix 2 (one skill per item): a CV prompt rule, a code split, or both? Either changes what CV-1 measures.
2. Should qwen get its own run once its limit has reset? Day 0B does not include it.
3. The keys: pair statuses ("partly" against "can't tell") are where the models and my keys differ most; please read three keys before the Day 0B result is judged.
