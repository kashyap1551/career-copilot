## WHERE WE STOPPED (2026-12-04, after counted run 2; read this first)

- **Current state; the dated blocks below are history. THE EVERY-CV GOAL IS DONE: both counted runs met the bar with the same fingerprint c0f9620f98, on 2026-12-03 and 2026-12-04.**
- **Counted run 1 (2026-12-03T06-40-58-037Z, saved 07:40 Berlin time): BAR MET (row AM38).**
- **Counted run 2 (2026-12-04T00-53-07-435Z, saved 01:53 Berlin time): BAR MET; TWO IN A ROW: yes (row AM39).**
- **What this covers:** ten invented pairs, English and German the languages tested, request d8d0785f78, with the pass bar as changed late by AM30. The counted-run checklist below is kept as the record of how the runs were typed.
- **An unexplained printout (2026-12-04, about 00:42 UTC):** the owner saw run 1's report again after typing the run command, and nothing new was saved. The code does not explain it: `scripts/everyCvCheckMain.ts` prints only the report it has just built in the same process (title from the clock, git HEAD asked at that moment, then already 48fdce9) and never reads a saved check.md or check.json back; the one saved file it reads, state.json, holds no title and no HEAD. No code changed. The cause is unknown.
- **Merged on 2026-12-04:** origin/step-ui-modern (5c5f262: automation AU-1 to AU-4 and styling ST-0 to ST-8b) into this branch (merge commit d3c6470). The ST-8 and ST-8b words are approved (2026-12-04).
- **Still open (not part of the bar):** the owner's approval of the remaining DRAFT wording (list at the end), the whole privacy page once more, and the 9.3 manual check.

---

## WHERE WE STOPPED (2026-12-03, after counted run 1)

- Baseline of all ten pairs 2026-12-03T00-47-19-863Z (baseline fingerprint e4282037e8). Calibration 2026-12-03T03-18-54-923Z: BAR MET, not counted (row AM36). Check text frozen: request d8d0785f78, 3,883 characters (AM30).
- **Decided (2026-12-03):** both counted runs use --confirm=all, check fingerprint c0f9620f98 (AM34); the day plan of AM19 is replaced (AM35); at most two counted attempts (AM37).
- **Counted run 1 (2026-12-03T06-40-58-037Z): BAR MET (row AM38).**
- **Next:** counted run 2 on 2026-12-04 or later (the owner's go; see "Counted run checklist" below).

---

## Counted run checklist

1. **Pre-check (no AI), before each run:** `npm run eval-check -- --fingerprint --confirm=all --baseline=2026-12-03T00-47-19-863Z`. It must print `check fingerprint c0f9620f98` and "matches today's fingerprint (e4282037e8)". Anything else: stop.
2. **The command the owner types** (each run needs the owner's own go):

   ```
   cd ~/Desktop/career-copilot && EXPECT_CHECK_REQUEST_HASH=d8d0785f78 EXPECT_CHECK_INSTRUCTIONS_LEN=3883 EVERY_CV_GO=yes caffeinate -i npm run eval-check -- --confirm=all --baseline=2026-12-03T00-47-19-863Z
   ```

3. **Do not:**
   - leave out `--confirm=all` (nothing refuses it, but the fingerprint will not match);
   - add `--calibration` or `--pairs`;
   - use the page or anything else on Groq during a run;
   - go offline.

   Remember: a failed counted run also overwrites eval-runs/every-cv-check/state.json, so an earlier good run then no longer counts as the one before.
4. **When:** run 2 on a later calendar day than run 1, never between 00:00 and 01:00 Berlin time (AM35).
5. **Afterwards:** paste the last lines of the output; CC records the result by pair and id only (holdouts pair-09 and pair-10: counts only). Run 1 is expected to print "TWO IN A ROW: no (no earlier counted run)". If any bar item is missed: stop; no retry; the owner decides (AM37).

---

## WHERE WE STOPPED (2026-12-03, after the owner's page test)

- **The owner's page test of pair-08's whole CV (2026-12-03, invented pair): 7 parts, 7 calls all OK, about 3 minutes, no 429. The readers returned 126 items: 60 kept, 56 cut by the cap of 60, 7 repeats, 3 removed (R: its quote had no real word; two names too long). The cap cut the whole software-tools line (CV line 59) and everything after it.**
- **A correction to what EC-7 left open: the first part of the new split (numbered CV lines 1-53, 5,859 characters after cleaning) HAS been read on its own: on 2026-12-03 the owner sent exactly those lines on the page as the first-half test (they are cv.txt lines 1 to 61): one call, no error, 22 items (21 kept, 1 removed).**
- **Fingerprints (current, 2026-12-03 after EC-7d):** the baseline fingerprint of the ten pairs is **e4282037e8** (as `npm run every-cv:baseline -- --fingerprint` prints it; the split settings and `SPLIT_RULES_VERSION` are part of it). The saved run 2026-11-26T15-07-57-782Z is refused, so the check's old nine-pair fingerprint b14b634c57 no longer applies; a new one exists only after a fresh ten-pair baseline. Pinned hashes unchanged: CV 193e02ee3f (1,496), ad 85357f8fac (3,347), check d8d0785f78 (3,883), vocabulary e96370fe4c, READING_VERSION "3", bullets 5e3da9fa30.
- **Current values:** `MAX_SKILLS` 150 (`lib/engine/fromCv.ts`); `MAX_ITEMS_PER_PART` 30, `MAX_PART_CHARS` 6,000, `MAX_PARTS` 10, `PART_GAP_MS` 25,000 (the page), `SPLIT_RULES_VERSION` "1" (`lib/cv/parts.ts`); `PART_OUTPUT_TOKENS_PER_SKILL` 170 (the baseline's wait, `lib/engine/evalEveryCvRun.ts`).
- **Next:** the owner's fresh baseline of all ten pairs (his go; the command is `npm run every-cv:baseline` with the values of `--fingerprint` and `EVERY_CV_GO=yes`), then one calibration run on all ten (not counted).
- **The wait estimate (decided, EC-7d):** 170 output tokens for each expected skill covers eight of the nine saved reads of 2026-11-26 (pair-09 is 12 tokens short; it is read in one part, where this estimate is not used).
- **EC-7c** (section 10; row AM33): the cap is 150; grant-style lines and lines the cap cut are no longer named as "no skill"; at most 10 parts; R, C and Go can be kept. pair-08 is now **6 parts** (CV lines 1-53, 54-55, 56-57, 58-59, 60-79, 80-96); the other nine pairs are one part each (the owner's expected numbers, pinned in tests/cvListLines.test.ts).
- **Open, low priority: two names were once missing from the "Not in our skill list yet" summary in a half-test (an earlier run). It did not recur in the whole-CV run, where only the 6 unticked "From your wording" skills were absent, as designed.**

---

## WHERE WE STOPPED (2026-12-03)

- **The half test (2026-12-02/03, the owner's own calls on the local page, invented pair-08): the whole CV gives the provider's 400 "Failed to validate JSON"; cv.txt lines 1 to 61 read with 22 items; lines 62 to 108 read with exactly 40 items (28 from the first list line, line 55 of the whole CV's numbering; 12 from the second, line 57; none from the next three list lines, 59, 61 and 63). There is no limit of 40 in our code. The reader stopped on its own with valid JSON and nothing of ours noticed. The cause of the early stop is unknown.**
- **EC-7 is built** (section 10, EC-7; row AM32): a long CV is read in parts of whole lines. No AI call was made while building it. No pin moved.
- **Not yet seen on the page:** the owner sends pair-08's whole CV with his own click. By the split rule it is **7 parts**, not the 4 to 6 aimed at; the constants were not changed to fit.
- **Open for the owner:** (1) the 60-skill cap will probably leave out much of pair-08's later lines (not measured); (2) a second reading of pasted lines replaces the first; (3) whether 25 seconds between parts is enough for Groq's 8,000 tokens a minute (not measured); (4) the DRAFT wording of EC-7.
- **Order from here:** the owner's page check of pair-08; the decisions above; a fresh baseline of ALL ten pairs (owner's go); one calibration run on all ten; two counted runs on different days with the same fingerprint.

---

## WHERE WE STOPPED (2026-12-02)

- **Pair-08, the real error (2026-12-02):** the owner made ONE real call on the local page (npm run dev) with fixtures/every-cv/pair-08/cv.txt (invented; 96 lines, 11,296 characters). Our route answered 502 after 7.23 seconds; the page showed "The AI service had a problem (status 400). Please try again." The dev-only detail: "Failed to validate JSON. Please adjust your prompt. See 'failed_generation' for more details." Meaning: the provider accepted the request and the model worked, but its answer failed the structured-output check; not a size or rate-limit refusal.
- **Likeliest cause (NOT proven; our code never sees the failed answer):** the answer is too long for the strict schema, because this CV names far more skills than the others. Nothing was saved under eval-runs. The live page fails the same way for a CV like pair-08, and "Please try again" does not help. EC-7 must fix this; any new message is DRAFT wording until the owner approves it.
- **Next test (the owner's own calls on the local page, 2 real calls, his go):** send cv.txt lines 1 to 61 (5,927 characters), then lines 62 to 108 (5,484 characters), each alone. Both read: two-part reading (EC-7) is the fix. Only the second half fails: halves are not enough; EC-7 needs smaller parts or a cap on skills. The first half fails: the cause is something else; stop and diagnose.
- **Owner decisions 2026-12-02 (AM31):** pair-02 R1, pair-01 R2 and pair-01 R4 keys stay unchanged (their AM17 re-reads are closed); pair-08 is diagnosed by reading the real error on the local page, not by a Claude Code stage.
- **Order from here:** (1) the half test; (2) build EC-7 from its result (tests first, careful lane); (3) a fresh baseline of ALL ten pairs (owner's go); (4) one calibration run on all ten; (5) two counted runs on different days with the same fingerprint. The check text stays frozen at d8d0785f78 (3,883 characters) throughout (AM30); the pass bar is AM30's (false met 0 on must rows). A new baseline changes the counted fingerprint, which is expected.
- **Pins now:** check d8d0785f78 (3,883); ad 85357f8fac; CV 193e02ee3f; vocabulary e96370fe4c; READING_VERSION "3"; bullets 5e3da9fa30; nine-pair fingerprint b14b634c57. No pin moved by EC-15c.

---

## WHERE WE STOPPED (2026-11-26, end of the day)

### REVIEW OF EC-8d TO EC-8f (reviewer, 2026-11-26, evening): read this first on Monday

- Accepted. Pushed head 70815d6, gates green, no pin moved, no AI call. One existing test was edited without being named (checkEvalMain EM11: the old waits are impossible with the 6,000-token window; the new expectation was worked out by hand); accepted. CC also corrected one of its own hand counts (EP6) before running it, which is the right order.
- The CV check itself is in good shape: nine pairs, 0 false met, 32 of 38 key-met rows found (84 percent), nothing thrown away, no 429 in the last run.
- The weak part now is the ad reader's splitting. It makes several requirements out of one sentence (the same words each time). The product counts each piece as a must-have and shows each as a row; the key counts the sentence once; an "or" sentence is judged like an "and". Evidence: pair-06 R1 (the only cause of its weaker level), pair-02 R4 (same words three times), pair-07 R4 (two pieces), pair-09 R2 and R3. My first guess that pair-06 R1 and pair-09 R3 were code bugs was wrong: they follow the reader's split.
- The bar "level equal to the key in at least 8 of 10" cannot be met while pieces are counted separately. Even after a merge, pairs 02, 07 and 09 may stay one step weaker (evidence spread over several lines; rows where the AI is stricter than the key, AM17). Do not move the bar to fit the numbers; a bar change is only ever the owner's dated decision.
- D-S1 (the owner decides on Monday): what to do about split requirements. (A) A code rule, no pin move, no AI cost, tests first: group the pieces that carry the same words into one sentence; count the sentence once in the level; an "or" or "oder" sentence is met when any piece is met, any other sentence when all pieces are; send the sentence once to the AI; show one row per sentence. Limit: English and German "or" and "oder" only. (B) Change the ad prompt so the reader keeps an "or" sentence as one requirement with alternatives: moves the ad pin, needs the owner's approval of the prompt text and a re-run of the ten ad reads (about 25,000 tokens). (C) Count the key by pieces: rejected, it copies the mistake into the key. Reviewer's recommendation: A first; B only if A leaves a gap.
- Before any counted run: D-S1 decided and built; the four AM17 rows (pair-02 R6, pair-09 R2, pair-05 R6, pair-06 R7) were decided on 2026-11-30, keys unchanged, and pair-02 R1, pair-01 R2 and pair-01 R4 were closed on 2026-12-02 by AM31, keys unchanged (nothing left to re-read); pair-08 is open (see WHERE WE STOPPED 2026-12-02); a complete baseline of all ten pairs if the CV reading changed. Then: fingerprint, counted run 1, counted run 2 on a different day with the same fingerprint.
- Monday order: (1) the owner decides D-S1; (2) the AM17 re-read; (3) a CC prompt for D-S1 with tests first; (4) a free calibration re-run of pairs 02, 06, 07 and 09 (about 12,000 Groq tokens, a few minutes with the window); (5) the pair-08 decision; (6) counted runs.
- The owner still owes: a look at the Groq Billing page (console.groq.com/settings/billing; the plan should read Free, no card); the 9.3 manual check on a day with no baseline run; the stage 2.7 homework; the approval of the DRAFT wording list; his explicit go before every real run.
- The folder eval-runs/ lives only on the owner's Mac (git ignores it). Do not delete it: it holds the baseline readings and the three calibration reports.


- **EC-9 (2026-11-30, D-S1 decided by the owner, option A, AM21):** EC-9a (one ad sentence counts once: engine view, report, check plan) and EC-9b (the eval scores one row per sentence, the reports list the sentences joined). **Next: the owner's AM17 re-read (pair-02 R6, pair-09 R2, pair-05 R6, pair-06 R7), then a free calibration re-run of pairs 02, 06, 07 and 09 (the owner's go first).** No pin moved.
- **Built and pushed (branch step-every-cv; the last code commit before EC-9 is EC-8e):** EC-0 tooling and the ten answer keys (5099bad), EC-1 to EC-4b (the check on the page), EC-5a and EC-5b (the check eval), **EC-8a a2c1198** (the check reads the CV's own lines, up to 120, not the ticked skills), **EC-8b 2c58e78** (the level counts what the check judged; finding D-R2 fixed), **EC-8c f44749a and 5bee2c2** (condition rows apart, AM20; the CV-read estimate counts CV lines), **EC-8d** (the check report: extra rows, and the missing musts of pairs below or above their key), **EC-8e** (the check eval's rolling window of 6,000 tokens in 60 seconds). No pin moved: ad 85357f8fac, CV 193e02ee3f, vocabulary e96370fe4c, READING_VERSION "3", check 61d7628d46 (2,665 characters).
- **Real runs so far (all saved under eval-runs/, never committed):** the baseline 2026-11-26T15-07-57-782Z (18 of 20 reads; the CV read of pair-08, 96 lines, failed: the provider answered 400 and our reader wrapped it as 502; pair-08 still has no CV reading); the first calibration check run 2026-11-26T16-44-34-622Z (0 false met; 11 rows the key calls met came back partly or none, which led to EC-8a); then 2026-11-26T18-31-40-557Z (pairs 01 to 07: six good calls, then a 429 at pair-07, which made 3 tries in 6,160 ms and used 0 tokens) and 2026-11-26T19-02-03-921Z (pairs 07, 09, 10: finished, no 429). Not counted runs.
- **The numbers of the two last runs together (nine pairs, re-checked from the saved files):** 54 requirements sent, 54 answered, 0 thrown away, 0 false met; 32 of 38 key-met rows found; level equal to the key in 5 of 9, weaker in 4 (pair-02, 06, 07, 09), stronger in none. The six false-missing rows: pair-02 R4 and R6, pair-06 R1, pair-07 R4, pair-09 R2 and R3.
- **What the diagnosis found (EC-8 Part 1, no code change):** (1) The ad reader often splits one sentence into several requirements with the same words, especially "X or Y" and "X and Y" lists. The product judges each piece alone and counts each missing piece as a missing must-have; the key counts the sentence once. So an "or" sentence is counted like an "and" (pair-06 R1: the customer-service piece is judged by the skill list and is missing although the order-handling piece was met; pair-09 R3: the scanner piece is met by the same-name rule, the warehouse-system piece is a listed skill the person lacks), and one sentence can count two or three missing must-haves (pair-07 R4 is two, which with R5 makes three: Long shot, against Good in the key). (2) When a sentence is split the AI is shown the same words several times, cannot tell which piece each line is, and its rule "one line must show all" makes it say "partly" (pair-02 R4). (3) Some rows the AI is stricter than the key (pair-02 R6, pair-09 R2): the owner re-reads those (AM17); no key was changed. (4) The level rule is `lib/engine/fit.ts` (2 gaps Stretch, 3 or more Long shot); the key level uses the same function. Fixing the split at the reader would change the ad prompt (the ad pin), so it was NOT done; a code rule that merges "or" pieces is a product decision for the owner.
- **Next, in order:** (a) DONE 2026-11-30: D-S1 decided (option A) and built (EC-9); (b) the owner re-reads the stricter-AI rows; (c) pair-08: one diagnostic CV call of the long CV, or splitting long CVs (needs the owner's go); (d) a counted check run (the window now keeps it under the limit), then a second counted run on another day; (e) the owner approves the DRAFT wording list (see below, two new notes).
- **First step of any real run: the --fingerprint mode** (no network). `npm run every-cv:baseline -- --fingerprint` (it now also says which reads are estimated over 7,000 tokens) and `npm run eval-check -- --fingerprint` print the values the guard variables must hold.
- **Baseline:** `npm run every-cv:baseline` needs EXPECT_REQUEST_HASH, EXPECT_INSTRUCTIONS_LEN, EXPECT_AD_REQUEST_HASH, EXPECT_AD_INSTRUCTIONS_LEN and EVERY_CV_GO=yes (values from --fingerprint; the go is the owner's).
- **Check eval:** `npm run eval-check` (add `-- --calibration` for the not-counted run) needs EXPECT_CHECK_REQUEST_HASH, EXPECT_CHECK_INSTRUCTIONS_LEN and EVERY_CV_GO=yes, ten complete keys committed, and a baseline run that matches today's fingerprint. Never an access code in any file.
- **The owner still owes:** the 9.3 manual check on a different day than the baseline; the stage 2.7 homework; the approval of the DRAFT wording list (end of this file); an explicit go before each real run.
- **D-R1:** the bar on the invented pairs X, Y, Z is unchanged (fails on numbers 1, 2, 3, 4, 6 and 7).
- **D-R2 (fixed in EC-8b):** the level counts a must-have judged by the same-name match or by an accepted answer of the check.
- **D-R3:** the new test files are named `checkEval*.test.ts` or `evalPacing.test.ts`, not `everyCv*`, where they touch `lib/ai`, because guard D3 in `everyCvBaseline.test.ts` keeps every `everyCv*.test.ts` away from `lib/ai`.
- **D-R4:** every real run needs the owner's explicit go in its own prompt; a stopped real call is never retried by hand.
- **D-R5 (EC-8e):** the eval's own SDK-retry wrapper (`lib/engine/evalEveryCvCheckFetch.ts`) already answers the SDK's second and third try from the first 429 without any network; the 6,160 ms of the 18:31 run were the SDK's waiting, not three real requests. The new rolling window is `lib/engine/evalPacing.ts`.

# PLAN: Career Co-pilot works on every CV

Status: PLAN ONLY. No code, no test change, no AI call, no network was used to write it. Written on branch `step-every-cv`, cut from the tip of `step-9.3` (b3c6a21). Every wording in it that a user will read is a DRAFT until the owner approves it.

Amended on 2026-11-25 (AM1 to AM8, listed in the Amendments log at the end) after the owner answered all twelve questions of section 12 (see the Decision log there). Where an amendment changed an earlier sentence, the sentence was edited in place.

Written for: the owner (a product manager, not a programmer). Technical words are explained the first time they appear. File references look like `path:line` and were read on this branch.

Words used here, once and for all:
- **Pin**: a test that fixes one value (a hash, a version) so a change cannot slip in unseen. Changing a pinned value is a decision, not an accident.
- **Hash / request hash**: a short fingerprint of exactly what we send to the AI. If the prompt changes, the hash changes. Today: ad 85357f8fac, CV 193e02ee3f. The skill list ("vocabulary") has its own hash, e96370fe4c. `READING_VERSION` is "3". (The bullets hash 5e3da9fa30 exists only on branch `step-8.3`, see section 13.)
- **Engine**: the plain-code rules in `lib/engine` that count and decide the level. No AI. Rule 1 of the project: the AI reads and writes, code decides and counts.
- **Listed / unlisted skill**: listed = the skill is in our skill list (the vocabulary), so it has a fixed id like `sql`. Unlisted = it is not, so it gets a made-up id from its words, like `new:wound-care`.
- **Evidence**: a CV line (word for word) that shows a skill. Every "met" must cite one (project rule 2).
- **Kill switch**: the setting `AI_ENABLED=false` that pauses every AI route.
- **Tokens per minute (TPM)**: the Groq free-tier limit of 8,000 tokens a minute. A token is about four letters of English text.

---

## 1. Goal and definition

The owner's words: **"I want this to work on every cv, because we will test that cv against the job ad."**

The definition of "works on every CV", in three lines:
1. **Nothing is dropped.** Every requirement of the ad stays on the screen, and every confirmed skill of the CV stays on the profile.
2. **Every ad requirement gets an answer**: *met* (with a quote from the CV), *partly* (with a quote), or *no evidence found*. If the check could not run, the row says so, as it does today. It is never filled with a guess.
3. **A wrong answer is visible.** The evidence (the CV quote and the CV line number) is shown next to the answer, so the person can see a wrong "met" at once.

Not goals: a guarantee that the answers are correct (the AI can still be wrong; the plan makes wrong answers visible and measures how often); judging how good someone is at a skill (level of skill); rolling this out to other people (privacy gate of step 9.3 still applies); paid tiers or new paid services (rule 7).

---

## 2. What happens today (read from the code on this branch)

Section 2 is a reading of the code on this branch; EC-0 measures the real size.

1. **The CV side already finds unlisted skills.** The CV prompt asks for any "skills, tools, methods and kinds of work" and its own example is "Welding" (`lib/ai/readCv.ts:16-34`). `fromCv` keeps an unlisted skill with its line and quote and marks it `listed: false` (`lib/engine/fromCv.ts:109-117`, list of them at `:120-126`).
2. **Then the profile throws it away.** When the person ticks an unlisted CV skill, `buildProfile` does not put it on the profile. It pushes only `{ name, where: "cv" }` into `unmatchable`, with no line and no quote (`lib/cv/profile.ts:103-106`). The confirm box says "not in our skill list yet, so it can't be matched with an ad" (`app/ConfirmBox.tsx:33`) and, lower down, "…can't be matched with your CV" (`app/ConfirmBox.tsx:213`; two different sentences for the same thing).
3. **The ad side keeps every requirement but cannot judge the unlisted ones.** `splitJudgeable` takes out every requirement whose skill ids are ALL unlisted (`lib/engine/judgeable.ts:8-21`) BEFORE the engine runs (`lib/cv/engineView.ts:20`). They come back as "could not judge": out of the level and the counts, one row each ("…not in our skill list yet, so we could not judge it", `app/fitReport.ts:107-109`), a tail in the sentence ("plus N must-haves we could not judge", `app/skillsOnly.ts:129-136`) and a label caveat ("(skills only; N must-haves not judged)", `app/skillsOnly.ts:159-171`).
4. **Result for a CV in a field the list does not cover** (nursing, law, construction): most must-haves of the ad are unlisted, so the level reads "No level (no must-have we could judge)" (`app/skillsOnly.ts:150-154`, `lib/engine/judgeable.ts:33-40`). The product does not lie, but it says nothing useful. That is the gap this plan closes.
5. **The 60-skill cap is not silent today, but it is badly worded.** The 61st valid skill is removed as `too-many` (`lib/engine/fromCv.ts:104-107`, test C14 at `tests/fromCv.test.ts:106`) and shown in the list "N items removed because a check failed … there were too many skills" (`app/CvBox.tsx:28`, `:220-233`). Nothing "failed"; the wording is wrong and the list can be long. The cap counts listed and unlisted skills together.
6. **Limits** are in `lib/cv/limits.ts:6-9`: 12,000 characters, 400 lines, 1,000 characters a line, 20 pages, 5 MB. A CV over them is refused with a message (`app/CvBox.tsx:51-54`, `lib/cv/fileToText.ts:45-48`).

**A worked example (invented data, from an earlier read-only run of the real functions; the strings agree with `app/skillsOnly.ts:129-136` and `:159-171` and with `tests/fitLevelReport.test.ts:156-157` and `:232`).** An ad has 6 must-haves. 4 are on our skill list and the person has them (met). 2 are not on our list ("Quorbix", "Zentrafold"). Today the page shows:
- the label: "Strong (skills only; 2 must-haves not judged)";
- the explanation: "You meet all 4 must-haves on your profile, plus 2 must-haves we could not judge";
- the amber note: "2 requirements are not in our skill list yet, so we could not judge them. They are not counted in the level or in the counts below."

Two of six must-haves are unknown, yet the label says "Strong". That is the gap this plan closes, and the reason for rule R7 in 4.4.

---

## 3. Options compared

| | A. Grow the skill list | B. Free names plus similarity matching | **C. Evidence check against the confirmed profile (recommended)** | D. Whole CV against the ad at report time |
|---|---|---|---|---|
| Idea | Add more skills (nursing, law, …) to the vocabulary by hand, so more things are "listed". | Keep the AI's free names; match an ad name to a CV name by how alike they are (close spelling, or word-meaning similarity). | Keep the person's confirmed unlisted skills WITH their CV line. For ad requirements the list cannot match, ask the AI one question: "which confirmed entry, if any, shows this?" Code then proves the answer. | Send the whole CV and the ad together every time a report is built. |
| Covers every field? | No. The tail is endless; each new field is owner review work. | Only as far as the similarity reaches; close spelling mapped 1 of 35 names in the earlier measure (DECISIONS 2026-11-16). | Yes, in any field and any language the AI can read. | Yes. |
| Wrong answer visible? | Yes (deterministic). | **No.** A similarity score has no sentence to show; "met" would rest on a number. | **Yes.** Every AI answer carries a CV quote that code has checked is on the cited line. | Only if it also quotes; same as C but with more text sent. |
| New AI call? | No. | Close spelling: no. Meaning similarity: a new AI call or a new dependency (rule 7: ask first). | **One new call, own prompt, own new pin.** | A new call that also needs the whole CV. |
| Existing pins that move | Vocabulary hash e96370fe4c moves; eval fingerprints move; saved ads are re-checked by code because the stamp differs; some older tests change meaning (18 did in DECISIONS 2026-11-16). Ad hash, CV hash, `READING_VERSION` do not. | A changed mapping changes what the same ad text reads as, so `READING_VERSION` "3" → "4" (precedent: DECISIONS 2026-11-16, 5.2) and its pin test `tests/readingVersionPin.test.ts` changes. That edits live reading code: **needs the owner's explicit go.** Hashes do not move unless the vocabulary data changes too. | **None move.** One NEW pin is added (the check request hash). An addition, not a change. | None of the old ones; one new pin. But `SavedProfile` would have to hold the whole CV (see below). |
| Cost to the person | None. | None. | One click per ad ("Check what we could not judge"), one AI call. | One AI call per ad, with the whole CV in it each time. |

**Why D breaks "we do not keep your whole CV".** To judge an ad at report time the server must see the CV at report time. The server keeps nothing, so either (a) the browser keeps the whole CV so it can be re-sent with every ad (the saved profile today holds only the cited lines, claim C4 in `lib/privacy/messages.ts:43-44`, and `lib/saved/profile.ts:9-24` rebuilds the lines from them for exactly that reason), or (b) the person pastes the CV again each time. (a) reverses the promise of step 6.1 and 9.3 and puts name, address and every employer in browser storage; either way the whole CV, including the parts we cannot clean, leaves the device again for every ad. D is a different product.

**Recommendation: C.** It keeps rule 1 (code decides: the AI only points, code proves), rule 2 (every "met" cites a CV line), rule 3 ("not stated" beats a guess: no proof means "no evidence found" or "could not judge"), and moves no existing pin. A can still be done later, ad by ad, as a cheap complement: a skill that is listed never needs the AI.

Does C need an existing prompt to change? **No.** The CV prompt already returns unlisted skills; the ad prompt already returns unlisted requirements. Neither is touched. (If a later stage finds they must change, it is marked "needs the owner's explicit go" and moves pins 193e02ee3f or 85357f8fac and `READING_VERSION`.)

---

## 4. Design of C, step by step

### 4.1 CV side: keep unlisted skills, with their line

- `buildProfile` keeps a ticked unlisted CV skill in a NEW list `unlistedKept: { name, skillId, evidence: { line, text }, inferred }[]` on `BuiltProfile` (type at `lib/cv/profile.ts:42-51`; the push site is `:103-106`). The old `unmatchable` list is left exactly as it is, so the pinned test `tests/profileBuild.test.ts:69` (`unmatchable` equals `[{ name: "Frontend development", where: "cv" }]`) does not change. The new field is optional in the type so literals in other tests (for example `tests/savedRoundTrip.test.ts:159`) still compile.
- **Inferred skills go in too (AM5).** The confirm box has two groups: skills whose name is written in the CV line ("named", pre-ticked) and skills the AI read from the wording of the line ("inferred", not ticked; `app/ConfirmBox.tsx:71-72`, set at `lib/engine/fromCv.ts:115`). If the person ticks an unlisted skill from the inferred group, it goes into `unlistedKept` like any other, because it has a line and the person confirmed it, with `inferred: true`. An unticked one never goes in. The flag is saved with the entry (an optional field; absent means "not inferred"). It is shown next to the row in the report's AI block (4.5) ("inferred from your wording, confirmed by you"); it is NOT sent in the check's input (AM10). One limit, stated openly: for LISTED ticked skills the profile does not keep the flag today (`lib/cv/profile.ts:109` builds the skill without it), so a listed entry sent to the check carries no label; this plan does not change that.
- Skills added by hand (no CV line) and skills "in progress" stay out, as today (`lib/cv/profile.ts:129-130`, `:153-154`): they have no line to cite, so the check never sees them. Test K5 (`tests/savedUi.test.ts:137`) stays true.
- **Confirm-box wording (DRAFT).** The tag at `ConfirmBox.tsx:33` today says "not in our skill list yet, so it can't be matched with an ad". After this work that is false, so it becomes: "not in our skill list yet; it is checked against an ad by the AI, with your CV line as proof". The second place (`ConfirmBox.tsx:213`, "can't be matched with your CV") is the "with an ad" fix's twin: for `where: "cv"` it is replaced with "kept with CV line n (checked against an ad by the AI)"; for hand-added and in-progress names the old sentence stays. After the fix the two places say the same thing in the same words. No test pins either string today (searched `tests/` for "matched with"); the new wording gets its own test.
- **The 60-skill cap shows a message.** Keep 60 (raising it grows the CV call's answer and the check call's input, see section 5). Replace the "removed because a check failed" treatment for `too-many` with its own line: "Your CV showed N more skills than the 60 we keep. These were left out: …names…. Pick the ones that matter by unticking others and sending again, or shorten the CV." The cap still keeps the first 60 in the AI's order (today's rule; test C14 unchanged). A smarter rule ("named before inferred") is a code decision in `fromCv` and is offered as a question, not built.
- The profile can now hold up to 60 entries with a line each. Those lines go to the AI again in the check (section 6).

### 4.2 Ad side: every requirement is kept; list match first

Order of work for each requirement of an ad, all in the browser except step 3:
1. **List match** (today): a requirement whose ids include a listed skill is judged by the engine. Unchanged.
2. **Same-name match by code (new, no AI, no click).** If every id of the requirement is unlisted and the person has a kept unlisted entry with the SAME id (the same words, slugged the same way: `new:wound-care` on both sides; DECISIONS 2026-11-14 gives the same id to the same words in an ad and a CV), the requirement is met by that entry, citing its line. It is as safe as listed matching: same words, one line, decided by code. **Where it lives:** inside `engineView` (`lib/cv/engineView.ts`), as a step before `splitJudgeable`, so that the report, the roadmap, the gap list and, on the chain, bullets and analytics all see the same thing and cannot disagree (the point of step 7.1a). It needs the id rewrite of 4.4: `splitJudgeable` removes every requirement whose ids are all `new:` ids before the engine runs (`lib/engine/judgeable.ts:13`), so without the rewrite the match would never be seen. The pasted-list page keeps its own rule (test S8, `tests/skillsOnly.test.ts:96`), because that page has no CV lines.
3. **AI check** (new, only on a click) for what is still "could not judge". Decided (question 8): only requirements where every id is unlisted, musts and nice-to-haves, and not the ones step 2 has already met.

Requirements the ad reader flagged as "not a skill a CV can show" (traits, `notCounted`) and the "check this yourself" conditions keep their current treatment: they are listed, not counted, not sent. Nothing is dropped; they were never counted.

### 4.3 The check call

Owner approved the check prompt text on 2026-11-25 (2,665 characters, zero word overlaps). **Changed on 2026-11-30 (EC-10a, AM23, owner-approved): 3,636 characters, zero word overlaps, the answer has a fifth field `more`; the check request hash moved from 61d7628d46 to b5a3157cd5.**

**Input** (all numbered, built by code):
- Requirements: `R1 "<the ad's own words>"` … (no importance tag: the code knows must or nice by position, and priority must not change the verdict; the quote that is already on every requirement, `lib/engine/types.ts:54-62`; clipped at 300 characters; at most 30 per call, see section 5).
- Entries: `E1 | Wound care | "<the CV line, word for word, clipped at 240 characters>"` … one for every confirmed entry that has a CV line, listed and unlisted skills alike (a listed "SQL" line can show an unlisted "data-driven decisions" requirement). At most 60. No inferred note is sent (AM10): the note still shows in the report's AI block.
- Not sent: the access code (header only), the person's cities, languages, years, dates, the unticked skills, the whole CV, the whole ad.

**Contact details are refused again (AM4).** The check route applies the same refusal as `/api/cv` to every CV line it receives: the same `containsContactDetails` function (`lib/cv/redact.ts:63`), the same formats and the same plain message, "Remove email addresses, phone numbers and links before sending." (`lib/schemas/cv.ts:34`). So a line saved under older cleaning rules cannot go out unchanged. The test is made on the text as it is sent (after clipping). The page makes the same test first: an entry whose line fails is left out of the call and the screen names it ("The line for … still holds an email address, phone number or link. Remove it from your CV text and read your CV again."). The ad's requirement sentences are not cleaned, as the ad itself is not (section 6).

**Output** (strict mode: every field required, `nullable` not `optional`, per CLAUDE.md): a list with one item per requirement: `{ requirement: number, verdict: "met" | "partly" | "none", entry: number | null, quote: string | null, more: { entry: number, quote: string }[] }`. EC-10a (AM23): `more` is always present and empty when one line is enough; for a requirement that asks for several things on different lines the AI may add up to 2 more proofs, so a "met" can rest on up to 3 CV lines.

**Code-side proof** (a pure function, no AI; it mirrors what `fromCv` does for a CV skill, `lib/engine/fromCv.ts:86-99`). An answer counts only if ALL of these hold:
1. the requirement number is one we sent, and it was answered exactly once (twice or never = unanswered, row stays "could not judge");
2. for `met` and `partly`: the entry number is one we sent (an entry with a CV line); EC-10a: the same holds for each extra proof in `more` (rules a to h of AM23 say what happens to an extra that fails);
3. the quote has at least one real word (`hasRealWord`, `lib/engine/quoteMatch.ts:18`);
4. the quote is really inside THAT entry's line (EC-10a: each quote, the main one and every extra, on its OWN entry's line; a quote never joins words from two lines), with case, accents and ß ignored (`foldText`, `lib/engine/text.ts:19`; the proof is in `lib/engine/evidenceProof.ts`). `isInAd` (`lib/engine/text.ts:27`) alone ignores case and spacing but NOT accents, and `fromCv` uses `isInAd` for a CV skill (`lib/engine/fromCv.ts:96`), so this proof is looser on accents than `fromCv`'s: an AI that writes "Kuhlkette" for a line that says "Kühlkette" is accepted here. The quote is still shown with its CV line. A quote that is only on another entry's line is not rescued, as in `fromCv`.

If 2, 3 or 4 fails, the AI's answer is thrown away and the row reads **"no evidence found"** (as the owner asked), and the screen counts how many answers were thrown away. A `none` answer needs no entry and no quote. A requirement the AI skipped is never turned into "none": silence is "could not judge".

### 4.4 How answers reach the level without changing the engine

The engine (`match.ts`, `fit.ts`, `unlock.ts`) is not touched. It already counts a requirement as met when the profile holds a `have` skill with the same id and a citation that really matches a CV line (`lib/engine/match.ts:57-59`, `:65-82`). So the translation happens BEFORE the engine, inside `engineView` itself (`lib/cv/engineView.ts`). That function gets an optional third argument, the verified answers of a click (none by default), and it also does the same-name match of 4.2 (no click needed). One function, so every user of `engineView` stays consistent. (The first version of this plan put the answers in a sibling function; AM3 moved everything into `engineView`, because the same-name rule must reach the roadmap and the gap list too.)

Both rules use the same **id rewrite**:
- **Met** (a verified AI answer, or a same-name match): the requirement's ids are replaced by one internal id that does not start with `new:` (for example `ev:3` for an answer, `kept:wound-care` for a same-name match), and the engine profile gets one extra `have` skill with that id and the entry's own evidence. The engine then counts a normal "met" with a citation. The evidence comes from a profile entry that already passed the CV-side checks; the AI never writes a line. Without the rewrite, `splitJudgeable` would set the requirement aside again.
- **Partly** and **no evidence found**: the ids are rewritten to an internal id with NO profile skill, so the engine counts a normal **missing** must-have.
- **Unanswered** (the AI skipped it, the call failed, the answer came twice, AI is paused): the requirement is left alone, so `splitJudgeable` sets it aside as "could not judge" exactly as today.
- **Internal ids never reach the screen (AM2).** `ev:n`, `kept:…` and the made-up `new:<slug>` ids are for the engine only. `engineView` returns, with the rewritten job, a map from each rewritten requirement back to the original one. Every place that writes text for a person (the rows, the counts sentence, the gap list, the "What to learn" box, analytics) uses the ORIGINAL requirement: its own words and its original skill name. Today the name lookup falls back to the raw id when a name is unknown (`app/fitReport.ts:95-97`, the same pattern at `app/skillsOnly.ts:189-193`), which is exactly how `ev:3` would leak, so this is a tested rule (EV13), not a hope. A "partly" or "none" requirement shows "Wound care: partly" or "Wound care: no evidence found", never "ev:3".

Why this is the right place: `engineView` is the one construction that the report, the roadmap and the gap list share (its own header comment, `lib/cv/engineView.ts:7-18`). On the unmerged chain it is also used by `app/roadmap.ts:114` and `app/bullets.ts:30`, and by analytics through `profileReport` (`app/analytics.ts:70`); a new optional argument leaves those calls as they are. **Test EV1, stated exactly:** with NO answers AND NO `unlistedKept` entries, what `engineView` returns (`engineJob`, `engineProfile`, `couldNotJudge`) is identical to what today's function returns, and the new map is empty. With `unlistedKept` entries but no same-name hit and no answers, it is also identical (EV1b). **The one case where a report changes without a click:** a person who kept an unlisted skill opens an ad that asks for the very same words; that row is met by code at once, with its CV line, and the counts and the level follow. Nothing else changes until a click, apart from the label wording of R7.

**Label and level rules (a level must never read stronger than the evidence):**
- R1. A verified met counts as met, shown with its quote.
- R2. **Partly counts as NOT met** (a missing must-have). It never raises the level. (Question 2, answered yes.)
- R3. No evidence found counts as missing, like a listed skill the person does not have.
- R4. **AI could not answer** (error, 429, `AI_ENABLED=false`, schema failure, skipped item): nothing changes. The rows stay "could not judge", out of the level, with the caveat in the label (and R7's "At best"), as today. The page shows a plain message ("The check could not run: …. Nothing changed. You can try again later."). It never retries by itself.
- R5. Whenever at least one must-have was judged by the AI, the label says so inside the brackets: "Stretch (skills only; 2 must-haves judged by AI)". When there were none, the label is today's, apart from R7. Any must-have still unanswered keeps its own caveat ("; 1 must-have not judged").
- R6. The order of the "No level" reasons is unchanged (`lib/engine/judgeable.ts:24-40`).
- R7 (owner's answer to question 12, AM6). **When at least one must-have is not judged, the level reads "At best <level>".** A must-have that is not judged can only lower the level, so the level shown is a ceiling, not a result. Example: "At best Strong (skills only; 2 must-haves not judged)". "No level" labels are unchanged (they are not a level). **Long shot keeps its plain name**, because it is the lowest level and nothing can lower it: "Long shot (judged: skills, location; 1 must-have not judged)" stays as it is today. (This last point is my reading of the owner's rule; see the report.) The sentence under the label and the amber note are unchanged.

**How R5 and R7 combine** (the label is built from the level, then the brackets; the brackets hold, in this order, the judged kinds, the AI count, the unjudged count):

| Judged by AI | Not judged | Level | Label |
|---|---|---|---|
| 0 | 0 | Strong | Strong (skills only) |
| 0 | 2 | Strong | At best Strong (skills only; 2 must-haves not judged) |
| 2 | 0 | Stretch | Stretch (skills only; 2 must-haves judged by AI) |
| 1 | 1 | Good | At best Good (skills only; 1 must-have judged by AI; 1 must-have not judged) |
| 2 | 1 | Long shot, set by location | Long shot (judged: skills, location; 2 must-haves judged by AI; 1 must-have not judged) |
| all must-haves unjudged | | No level | No level (no must-have we could judge), unchanged |

Worked example, by hand (invented ad; assume "SQL" and "Excel" are listed and "Wound care" and "Patient intake" are not; the person's CV line 4 says "Dressed and monitored wounds on a surgical ward"):

| Must-have | List match | AI check | Counts as |
|---|---|---|---|
| SQL | met (line 2) | – | met |
| Excel | not on profile | – | missing |
| Wound care | unlisted | met, entry E3, quote "Dressed and monitored wounds" (on line 4) | met |
| Patient intake | unlisted | partly, entry E5 | missing |

Today: only SQL and Excel are judged: 1 of 2 met, 1 gap, **Good (skills only; 2 must-haves not judged)**; under R7 the same case reads **At best Good (skills only; 2 must-haves not judged)**. With the check: 4 musts, 2 met, 2 missing, 2 gaps: **Stretch (skills only; 2 must-haves judged by AI)**. If "Patient intake" had been met: 3 of 4 met, **Good (skills only; 2 must-haves judged by AI)**. If the check had failed: unchanged from today, so "At best Good (skills only; 2 must-haves not judged)". These cases become test cases before any code.

### 4.5 The report

- Rows judged by list or by same-name match stay where they are, in the ad's order, with today's wording.
- A second block, **"Judged by the AI from your CV lines (read each quote)"**, holds the AI-judged rows, apart from the others. Each row: the requirement's words, the verdict (met / partly / no evidence found), and for met and partly the entry name, "CV line n" and the quote; for an entry the person ticked from the inferred group the row adds "inferred from your wording, confirmed by you" (AM5). Answers the proof threw away are counted in one line ("2 answers were not accepted because their quote was not on the CV line").
- The counts sentence says how many of the met must-haves were AI-judged ("You meet 3 of 4 must-haves (2 judged by AI)").
- **What changes without a click (AM3):** two things only. (1) The same-name match of 4.2: a person who kept an unlisted skill and opens an ad that asks for the very same words sees that row met at once, with its CV line, and the counts and level follow. (2) R7's "At best" in the label whenever a must-have is not judged. Everything else waits for the button. The demo (no AI, `/demo`) has no button and no kept skills; the two pinned demo level lines carry no unjudged must-have (`tests/demoData.test.ts:114-116`), so they do not change.

### 4.6 Saved ads and profiles: what is stored, what is computed

| Item | Stored on this device? | Where / how |
|---|---|---|
| Unlisted confirmed skills with their CV line | **Yes**, new optional field on the saved profile, `unlistedKept` (name, id, line, line text, inferred) | `lib/saved/types.ts:20-27`, `lib/saved/schemas.ts:74-87`, `lib/saved/profile.ts:27-40`. |
| The check's answers | **No in the first release.** They live in the page's memory and go on reload or on "Delete everything". | Computed again by one click. |
| Rewritten ids, rows, level, label, counts | Never stored. | Computed in the browser at report time, as today. |

- **Old saved profiles still open.** The new field is optional; `lib/saved/migrate.ts:3-6` says an added optional field needs no schema bump (`SCHEMA_VERSION` stays 1, `lib/saved/types.ts:10`), the profile schema is a "loose" object, and a profile's stamps are written but never compared when it is loaded (`lib/saved/saved.ts:39-60`). An old profile simply has no unlisted entries. The page then says (DRAFT): "This saved profile was saved before unlisted skills were kept. Read your CV again to add them."
- **A newer profile opened by an older app** keeps the field untouched (loose object), as `migrate.ts` intends.
- `sparseCvLines` (`lib/saved/profile.ts:16-24`) rebuilds the CV lines from cited evidence only; it must also include the lines of the unlisted entries, or the engine's line check (`match.ts:57-59`) would fail for them. `builtFromSaved` (`:50-67`) fills the new field back. When the vocabulary later lists a skill that was unlisted, the entry's id is looked up again on load (same function as `fromCv` uses, `readNameId`, `lib/engine/readName.ts:22`), so a saved `new:x` becomes the real id. A test pins it.
- **Consequence to accept, openly:** a saved ad opened from the list, and the "What to learn" box and the analytics, do not know the check's answers (nothing is stored), so they show the conservative "could not judge" picture. They are never stronger than the evidence. If the owner wants them to agree with the open report, that is EC-6 (store answers per saved ad, with a key of the profile they were made for).

### 4.7 Language

An English CV with a German ad, and the reverse, work with the same call: the AI is told that requirements and CV lines can be in different languages and that the quote must be copied from the CV line in the CV's own language, never translated. The code's proof is language-blind (it only checks that the quote is on the line). The vocabulary already knows German names for listed skills, so list matching handles the listed part in both directions. The risk is higher here: translation makes a generous "met" easy ("Buchhaltung" ↔ "bookkeeping" is fine; "Pflege" ↔ "care" may not be the same job). So two of the ten test pairs are cross-language (section 9) and false "met" is counted separately for them. The screen text stays English.

---

## 5. Limits

- **12,000 characters and 400 lines of CV** (`lib/cv/limits.ts:6-8`), 1,000 characters a line. **60 skills** (`lib/engine/fromCv.ts:12`; **150 since AM33, 2026-12-03**). **30 requirements per check call** (new; chosen so one call fits, see below). An ad is at most 20,000 characters (`lib/schemas/job.ts:68`).
- **Token estimate for the check call** (an estimate: four characters a token, to be replaced by the real numbers from the `x-ratelimit` headers that `lib/ai/usage.ts:3-12` already keeps):

| Part | Typical (20 requirements, 60 entries) | Worst case (30 requirements, 60 entries, all clipped) |
|---|---|---|
| Instructions (about 2,400 characters) | 600 | 600 |
| Requirements (about 40 tokens each) | 800 | 30 × 85 = 2,550 |
| Entries (name + line, about 38 tokens each; worst 70) | 2,300 | 4,200 |
| Answer format overhead | 250 | 250 |
| **Input** | **about 4,000** | **about 7,600** |
| Output: the JSON answer (about 45 tokens a requirement) plus the model's own reasoning (the `gpt-oss` model "thinks" before answering; the bullets eval on `step-8.3` used about 1,000 output tokens per call on a small input) | 900 + 1,000 to 2,000 = 2,000 to 3,000 | up to 4,000 |
| **Total** | **about 6,000 to 7,000** | **over 11,000** |

- **Does it fit 8,000 tokens a minute?** Typical, alone: yes, but with almost no room (75 to 90 % of a minute). Together with an ad read in the same minute (about 3,500 to 5,000 tokens) the sum passes 8,000, so a 429 ("busy") is likely if the person clicks within about a minute of reading an ad. The worst case does not fit at all. **Requests per minute (30) and per day (1,000) are no problem**: one click is one request, and the Vercel firewall rule of 10 `/api/` requests per 60 seconds per IP (fact U9, `lib/privacy/facts.ts:53-61`, observed 2026-11-25) is not reached by one click. Retries: the SDK asks again twice on an error (claim C15, `lib/privacy/messages.ts:72-73`), so one 429 can cost three tries of the same tokens.
- **What the plan does about it** (all code, no prompt change): clip entry lines at 240 characters and requirement quotes at 300; send at most 30 requirements, musts first, and show "N requirements were not checked (limit)" for the rest, never silently; if the entries plus requirements still pass about 6,000 input tokens, the call is split in two requests of half the requirements, sent one after the other with the existing pacing idea (`lib/engine/evalCvRun.ts:48` `waitForTokens` shows how the eval paces itself). EC-3 and EC-5 measure the real numbers before anything else is decided.

**A CV over the cap (characters, lines or 60 skills). Options:**
1. **Refuse with a clearer message (today, improved).** Say how far over it is and which part is long (for example "lines 300 to 400 are over the limit"). Nothing is dropped, the person edits. Cheap, honest; some real CVs (long academic ones) need work by hand.
2. **Read the first part, say so, and let the person decide.** "Only the first 12,000 characters (lines 1 to 310) were read. Lines 311 to 400 were not." A person can then paste the second part as a second reading. Fast to build, but part of the CV is "dropped" by size (visibly).
3. **Read in two parts and merge in the browser.** Two CV calls (the second after a wait for the minute's tokens), the skills merged, lines numbered once. Works on every CV; costs two calls and a more complex page.

**Recommendation: 1 now (with the better message), 3 later if the near-cap test pair (section 9) shows real CVs hit the cap.** Option 2 is the fallback if 3 proves too big. For the 60-skill cap: keep 60 and show the message (4.1). (Owner's answer to question 1, 2026-11-25: yes.)

### Daily token budget (AM7)

Groq allows **200,000 tokens a day for the whole organisation** (the owner's figure of 2026-11-25) and 8,000 a minute. The project instructions list only 1,000 requests a day, so the token figure is the one that binds. All numbers below are estimates (four characters a token) to be replaced by the real ones from the first run. A stopped or failed run is never repeated by hand, but it has already used its tokens.

| Stage | Calls | Typical tokens | Ceiling | Time at 8,000 a minute | Day |
|---|---|---|---|---|---|
| EC-0 baseline: 10 CV reads + 10 ad reads | 20 | about 90,000 (about 4,500 a call; the near-cap CV about 7,000, the very short one about 2,500) | 120,000 | about 12 to 15 minutes | Day 1 |
| One accuracy run of the check calls (reads taken from the saved baseline) | 10 to 12 (one per pair; a pair with more than 30 requirements, or over about 6,000 input tokens, is split in two) | about 65,000 (about 6,500 a call) | 85,000 | about 10 to 12 minutes (one call a minute) | |
| EC-5 calibration run (not counted) | as above | about 65,000 | 85,000 | | Day 2 |
| EC-5 counted run 1 | as above | about 65,000 | 85,000 | | Day 3 |
| EC-5 counted run 2 (same fingerprint, as earlier evals) | as above | about 65,000 | 85,000 | | Day 4 |
| **Whole plan** | about 50 to 56 | **about 285,000** | **about 375,000** | | 4 days |

- **One real run a day.** Two check runs on one day (about 130,000, up to 170,000) would leave no room for anything else. One run a day leaves about 110,000 to 135,000 for the owner's manual checks and retries. (For the counted runs and the runs of 2026-12-03 this is replaced by AM35.)
- **The owner's manual checks use the same daily limit.** A manual-check document such as `docs/MANUAL-CHECK-8.3.md` (5 AI calls) costs roughly 20,000 to 30,000 tokens; keep about 40,000 a day in reserve for them and for any live use of the site, and do not start an eval run on a day when they are planned.
- **The baseline is reused.** The raw AI readings of the baseline (the AI's own answer for each CV and each ad, before any code touches it) are saved under `eval-runs/` (git-ignored, never committed) and used as the input of every check run. The plain code that follows (`fromCv`, `buildJob`, the profile build) is re-run from them for free, so a check run costs only its check calls. The saved readings stay valid only while the CV request hash (193e02ee3f), the ad request hash (85357f8fac), the vocabulary hash and `READING_VERSION` are unchanged; if one moves (for example the CV prompt change of option (ii) in section 10), the CV readings are redone (about 45,000 tokens). The files hold made-up text only.

---

## 6. Privacy and consent

**What the new call sends:** the ad's requirement sentences (short quotes of the ad, which is not cleaned: it is whatever the person pasted) and, for each confirmed skill that has a CV line, the skill name and that CV line (clipped at 240 characters). The CV lines were already sent once, after the contact-detail check, in the CV reading; the check sends the confirmed subset again, once per click, and up to three times when the AI service errors (C15). It does NOT send: the whole CV, the unconfirmed skills, cities, languages, years, dates, the access code in the body. **The lines are checked again before sending** (AM4): the page and the route both refuse a line that still holds an email address, a phone number or a link, with the same check as the CV route (4.3), so a line saved under older cleaning rules cannot go out unchanged. The ad's requirement sentences are not cleaned, as the ad is not. The server keeps nothing (no cache for this route, no file, no database) and logs only a fixed line (a new "check: …" line in the same set as `lib/ai/errors.ts:37,46,56,85`). The AI service's own handling is the same two facts as today (U2a: may store for up to 30 days; U2b: zero retention is switched on, both `lib/privacy/facts.ts:17-33`).

**New and changed items (all DRAFT, wording only after the owner approves):**
- `lib/privacy/facts.ts`: **no new row is needed.** Facts are about the two services (Groq, Vercel), not about our routes; the new call goes to the same two. The Vercel rule U9 already covers "paths that start with /api/". (Optionally re-observe the rule once the route exists.)
- `lib/privacy/messages.ts`: new `CHECK_INFO_LINE` (next to the new button, like `AD_INFO_LINE` at `:20-21`); a new claim, "The check sends the requirement sentences and the confirmed skills with their CV lines; the server keeps nothing"; changes to **C3B** (`:39-40`, "For a CV it keeps nothing": add the check route), **C4** (`:43-44`: the saved profile now also holds the unlisted skills with their CV line), **C6** (`:52-53`, the fixed log lines) and the stored-data heading text. **C9** (`:64-65`, delete everything) and **C16** (`:117-118`) stay as they are, unless the answers are later stored (EC-6).
- `/privacy` page (`app/privacy/page.tsx`): the new claim and the changed claims render from the constants (test M1 requires every constant to be rendered).
- **Tick or info line? Recommendation: an info line plus the existing tick, no second tick.** The tick (`CV_TICK`, `:24`; kept for the tab only, `app/consent.ts:69-72`) already says "I am sending my own text to be read by an AI service"; the check sends a smaller part of the same text to the same service. The check button goes through the same gate (`sendIfAcknowledged`), so a profile loaded from storage in a fresh tab shows the tick before the first check. The info line says exactly what is sent. A separate tick was the cautious alternative; the owner chose the info line plus the existing tick (question 5, 2026-11-25).
- **Delete everything.** The unlisted entries live inside the saved profile record, so the existing delete removes them (new test: a profile with `unlistedKept` is gone after delete, extending `tests/deleteMyData.test.ts`). The check answers live in page memory: "Yes, delete everything" must clear them too, like the 2.6b fix for the access code on screen (`b3c6a21`); new test.
- **`WORDING_APPROVED_ON`** (`lib/privacy/messages.ts:11`) is `null` now, and the gate test F4 (`tests/privacyFacts.test.ts:108`) fails with `PRIVACY_GATE=1` until the owner sets it. Every new or changed line stays a draft. **If the owner has approved the wording by the time this is built, the first commit that adds or changes a line sets it back to `null`** (approval of the old text is not approval of the new), and the owner approves the whole privacy page once more, at the end (the owner's answer to question 9, 2026-11-25).
- The privacy inventory tests are built to fail on exactly this change (`tests/privacyInventory.test.ts:19`, section 8 below). The route and its inventory/privacy rows go in the SAME commit.

---

## 7. Pins

| Pin | Where | Moves for C? |
|---|---|---|
| Ad request hash 85357f8fac | `tests/requestHashPins.test.ts` P1, `tests/readingVersionPin.test.ts:16` | No |
| CV request hash 193e02ee3f | `tests/requestHashPins.test.ts` P2 | No |
| Vocabulary hash e96370fe4c | `lib/engine/vocabHash.ts`, `tests/vocabWebHash.test.ts` | No (C adds no skill; A would) |
| `READING_VERSION` "3" | `lib/ai/readingVersion.ts:7` | No (B would) |
| Bullets request hash 5e3da9fa30 | only on `step-8.3` | No |
| **NEW: check request hash** | new `lib/ai/checkRequestHash.ts` and a pin test, as `bulletsRequestHashPin.test.ts` does on `step-8.3` | Added in EC-3, **only after the owner approves the prompt text**; a test says it differs from the other four |

Existing tests that must be changed by hand in the same commit as the code that causes them (old, new, reason). Nothing here is changed now.

| Test | Old expectation | New expectation | Reason |
|---|---|---|---|
| `tests/privacyInventory.test.ts` I1 (`:117`) | API routes are exactly `/api/cv` and `/api/read` | exactly the routes that exist at that moment: `/api/cv`, `/api/read`, `/api/check` after the check lands, and `/api/bullets` as well once `step-8.3` is merged (whichever of the two merges second adds its own row; section 13) | a new route is a new data flow; the test is meant to fail until list and privacy page change together |
| same file, I2 (`:128`) | `postJson(` is called only by CvBox.tsx and page.tsx, one line each | the file that holds the check click gains one call line (count in page.tsx 1 → 2 if the handler is there) | the check is sent with the same helper |
| same file, I4 (`:168`) | console is used in exactly 6 places | 7 (the new route's "check: unexpected error in route") | one more fixed log line; `errors.ts` lines unchanged |
| same file, I7, I8 (`:207`, `:216`) | outside `app/api` only the access constants are imported from `lib/ai`; the CV route has no cache | unchanged text; a NEW sibling test says the check route has no cache and the page imports nothing from `lib/ai` for it | additions |
| `tests/privacyMessages.test.ts` M3, M6 | the exact approved strings of today | the changed strings (C3B, C4, C6) and the new ones | wording changes with the owner's approval, pinned in the same commit |
| `tests/noStoreHeader.test.ts`, `tests/logHygiene.test.ts`, `tests/accessGuards.test.ts:38` | cover `/api/read` and `/api/cv` | gain cases for `/api/check` (the access test finds the new route by itself) | additions |

**Existing tests that change because of R7, "At best" (AM6).** R7 changes the label text only when at least one must-have is not judged. Nothing changes now; each of these is edited by hand, from the table in 4.4, in the same commit as the code. Searched: every test that pins a label (`fitLabel`, `levelLine`, "must-have(s) not judged").

| Test (line) | Old string | New string | Reason |
|---|---|---|---|
| `tests/fitLevelReport.test.ts:124` | "Strong (skills only; 1 must-have not judged)" | "At best Strong (skills only; 1 must-have not judged)" | R7: one must-have not judged |
| `tests/fitLevelReport.test.ts:156` | "Strong (skills only; 2 must-haves not judged)" | "At best Strong (skills only; 2 must-haves not judged)" | R7 |
| `tests/fitLevelReport.test.ts:166` | "Good (skills only; 1 must-have not judged)" | "At best Good (skills only; 1 must-have not judged)" | R7 |
| `tests/fitLevelReport.test.ts:209` (the pasted-list page, which uses the same label function) | "Strong (skills only; 1 must-have not judged)" | "At best Strong (skills only; 1 must-have not judged)" | R7 |

**Pinned label lines that stay as they are:** `tests/fitLevelReport.test.ts:201` ("Long shot (judged: skills, location; 1 must-have not judged)": Long shot keeps its name, R7); every "No level (…)" label (`:172`, `:184`, `:387`, `tests/profileReport.test.ts:140`, `tests/skillsOnly.test.ts:115`); every label with no unjudged must-have (about 40 lines in `fitLevelReport`, `profileReport`, `skillsOnly`, `savedAdRows`, `demoData`). The sentences under the labels (for example `fitLevelReport.test.ts:125`) and the amber notes (`:196`, `:232`) are not changed by R7.

**Roadmap and analytics.** `tests/roadmap.test.ts:54`, `:281`, `:286` and `tests/roadmapIds.test.ts:37`, `:102` (and on `step-8.3`: `tests/roadmapReport.test.ts:37`, `:55`, `:171` and `tests/timeline.test.ts:38-39`) pin "(N must-have(s) not judged)" as a caveat after a JOB NAME in the roadmap, not as the level label; R7 as worded does not touch them. The word "Strong" there names a group of jobs ("Already Strong", "Strong matches") whose entries already carry the caveat. Whether to extend "At best" to those groups is a follow-up for the reviewer: if it is extended, `roadmap.test.ts:281` and `:286` and the chain's `timeline.test.ts:38-39` would change (for example "Already Strong" would become "Already, at best, Strong"). Analytics (on `step-8.3`) counts the level, not the label text (`app/analytics.ts:70`), and I found no analytics test that pins a label, so nothing changes there.

**Documents to update in the same commit (not tests):** `docs/MANUAL-CHECK-FIT.md:48` and `:58` quote the old label; `docs/DECISIONS.md:99` ("Label caveat") is superseded by a new line; `docs/PLAN-FIT-LEVEL.md` and `docs/PLAN-7.1.md` are history and stay.

**Tests that deliberately do NOT change under C** (so they are proof that nothing else moved): the "could not judge" and "No level can be shown" lines and the explanation sentences in `tests/fitLevelReport.test.ts` (for example `:125`, `:172-173`, `:177`, `:184-185`), `tests/profileReport.test.ts:133-141` (R10), `tests/skillsOnly.test.ts:96` (S8), `tests/roadmap.test.ts:32-39`, `tests/profileBuild.test.ts:69`, `tests/saved.test.ts` S2d, `tests/fromCv.test.ts:106` (C14), `tests/judgeable.test.ts`, `tests/engineView.test.ts`, the demo tests. Reason: with no answers and no kept unlisted skills the new code returns exactly today's output (test EV1).

---

## 8. Tests first (for the later build)

Every stage below starts by writing its tests, with expected values worked out by hand from this plan (never from the code's output). If a test then fails, the owner is told whether the code or the hand count was wrong; an expectation is never changed to fit the code. After the code is green, each "break" is applied on purpose and must make the named tests fail, then undone.

| Tests (new files) | What they pin |
|---|---|
| `tests/evidenceProof.test.ts` EP1 to EP12 | The proof of 4.3: met with a real entry and quote; entry number not sent; quote on ANOTHER entry's line; quote with no real word; `none` with leftover entry; `partly` verified; requirement number not sent; answered twice; skipped; quote copied from the AD instead of the CV; case and accent differences; a German quote on a German line. |
| `tests/evidenceView.test.ts` EV1 to EV13 | **EV1: with NO answers and NO `unlistedKept` entries, `engineJob`, `engineProfile` and `couldNotJudge` are deep-equal to today's `engineView` for every existing fixture job and profile, and the new map is empty. EV1b: with kept unlisted entries but no same-name hit and no answers, the same.** **EV13 (AM2): no text for the person contains `ev:`, `kept:` or `new:`.** One job with a met, a partly, a none, a same-name and an unanswered requirement is built; every string of the report (label, explanation, row labels and details, counts sentence, not-judged lines), of the gap list, of the "What to learn" box and of the analytics lines made from the same view is scanned; each partly/none row shows its own words and original skill name. Met counts met with the entry's own citation; partly and none count missing; unanswered stays "could not judge"; the worked example of 4.4 (Good → Stretch, and the two variants); a requirement with one listed and one unlisted alternative is not touched; "No level" reasons keep their order; the engine files do not import the new code (source guard). |
| `tests/evidenceLabels.test.ts` EL1 to EL12 | Labels R5 and R7 character by character, one test for each row of the table in 4.4 (0, 1, 2 AI-judged; with and without leftover unjudged; "At best" for Strong, Good and Stretch; none for Long shot and "No level"); the sentence; the AI block's rows (with the inferred wording); the "thrown-away answers" line. |
| `tests/profileUnlisted.test.ts` PU1 to PU10 | A ticked unlisted CV skill lands in `unlistedKept` with line and text AND still in `unmatchable`; unticked, hand-added and in-progress do not; two unlisted with one id once; the 60-cap message names the left-out skills. **PU9 (AM5): a ticked unlisted skill from the inferred group lands in `unlistedKept` with `inferred: true`, its line and text; the same skill unticked does not; a named one has `inferred: false`. PU10: the check input line and the AI block row carry "inferred from your wording, confirmed by you" for an inferred entry and not for a named one.** |
| `tests/sameName.test.ts` SN1 to SN7 (AM3) | SN1 the same id on both sides: met, citing the entry's line, counts 1 met. SN2 a different spelling (`new:wound-care` against `new:wound-caring`): not matched, stays "could not judge". SN3 a requirement with two unlisted ids, one of them matching: met. SN4 a requirement with a listed alternative is not touched by the same-name rule. SN5 hand-added and in-progress skills never match (they are not in `unlistedKept`). SN6 the roadmap and gap list, built from the same `engineView`, agree with the report (a same-name requirement is not a gap). SN7 it needs no click (no answers argument) and gives the same output twice. |
| `tests/checkContact.test.ts` CS1 to CS6 (AM4) | CS1 the route refuses a line with an email address (400, the same message as `/api/cv`, no AI call, nothing logged). CS2 a phone number. CS3 a web link. CS4 a clean line passes. CS5 page side: an entry whose saved line holds an email address is left out of the call and named on the screen. CS6 source guard: the check's schema uses the same `containsContactDetails` as `lib/schemas/cv.ts`. |
| `tests/recallCeiling.test.ts` RC1 to RC5 (AM1) | The ceiling measure of section 9, pure code on invented data: RC1 key says met and a named entry sits on the key's line: reachable. RC2 an entry only on another line: not reachable. RC3 no entry, but an unticked inferred proposal sits on the line: counted as recoverable by option (i). RC4 no proposal at all: counted as needing option (ii). RC5 the ceiling is reachable divided by all "met" of the key; with no "met" in the key there is no figure (not 100 %). |
| `tests/savedUnlisted.test.ts` SU1 to SU8 | Round trip keeps `unlistedKept` (with the `inferred` flag); an old record without it opens; the schema accepts both; `sparseCvLines` includes the unlisted lines; a skill listed later is re-resolved on load; the profile key changes when an unlisted entry is kept (extends the K tests); delete-everything removes it and clears the answers on screen. |
| `tests/checkSchema.test.ts`, `tests/checkPromptHygiene.test.ts` | Strict-mode shape (all fields required, `nullable`); the prompt's made-up example shares no word of 5 letters or more with the fixtures (as `tests/promptHygiene.test.ts`, bullets on `step-8.3`). |
| `tests/checkRoute.test.ts` CR1 to CR10, extending the log, no-store and access tests | Same order as `/api/cv`: kill switch, access code, body, schema, AI call, proof; no-store on every answer; 400 messages; 503 when paused; 429 gives the busy message and one fixed log line; no text in any log; no `detail` in production. |
| `tests/checkRequestHashPin.test.ts` | The new pin and "differs from the other four" (after prompt approval). |
| `tests/checkPage.test.ts` (source guards) | The check is sent only from a click, through `sendIfAcknowledged`, never from an effect, never under `app/demo` or `lib/demo`; the info line and the privacy link are rendered. |
| `tests/evalCheckGuard.test.ts` ... (as `evalBulletsGuard.test.ts` on `step-8.3`) | The eval script refuses to run without the guard variables; fake dependencies only. |

**Breaks** (deliberate mutations; each must turn the named tests red):
- B1 the proof accepts an entry number that was not sent → EP2.
- B2 the proof checks the quote against ANY line, not the cited entry's → EP3, EP12.
- B3 `partly` counts as met → EV (worked example), EL.
- B4 `none` is left as "could not judge" → EV.
- B5 an unanswered requirement counts as missing → EV, EP7.
- B6 the view adds a `have` skill with no evidence, or invents a line → EV, plus the engine's own `match.test.ts`.
- B7 the label forgets the AI note → EL.
- B8 `unlistedKept` is dropped when saving → SU. B9 `sparseCvLines` ignores unlisted lines → SU.
- B10 the 61st skill is dropped with no message → PU.
- B11 the route skips `checkAccess` → CR, `accessGuards`. B12 the route ignores `AI_ENABLED` → CR. B13 the route logs the body → CR, `logHygiene`.
- B14 the button sends without the tick → `checkPage`. B15 the check is sent from an effect → `checkPage`, I11.
- B16 the prompt's example copies a fixture word → `checkPromptHygiene`.
- B17 the engine imports the new code → EV source guard.
- B18 delete-everything forgets to clear the answers on screen → SU.
- B19 (AM2) a gap row, or the roadmap box, shows the internal id `ev:3` instead of the requirement's own words → EV13.
- B20 (AM4) the route skips the contact-details refusal → CS1 to CS3. B21 the page sends a line that fails the test → CS5.
- B22 (AM5) the `inferred` flag is dropped on the way to the check input or the AI block → PU10, PU9.
- B23 (AM3) the same-name rule matches a near spelling (compares only the start of the id) → SN2. B24 the same-name rule lives only in the report, not in `engineView` → SN6.
- B25 (AM6) R7: "At best" is missing for Good → EL. B26 "At best" is added to a Long shot or to a "No level" label → EL.
- B27 (AM1) the ceiling counts an entry that sits on a different line than the key's → RC2.

---

## 9. Accuracy test

About 10 invented CV and ad pairs, all made up (so they may be committed, rule 8: `fixtures/every-cv/`; no real person, no real ad, no real CV text anywhere):

| # | Field / case | Purpose |
|---|---|---|
| 1 | Nursing | clear unlisted field, plain English |
| 2 | Law | long sentences, few tools |
| 3 | Mechanical engineering | mix of listed (CAD, Excel) and unlisted |
| 4 | Teaching | skills described as activities, not tools |
| 5 | Construction | trades, German-English mix of words |
| 6 | German-language CV, English ad | cross-language, one direction |
| 7 | Career changer | old job and new target; evidence on old lines |
| 8 | Academic CV near the 12,000-character cap | the cap and the 60-skill message |
| 9 | Very short CV | little evidence; most answers should be "no evidence" |
| 10 | Control in a field the list covers, English CV and **German ad** | list matching should do the work; the other direction |

**The owner writes the expected answer for every requirement BEFORE any run**, in a key file per pair (met / partly / none, and which CV line shows it): so expectations cannot be fitted to the output. (I write the invented CVs and ads; I do not write the key. A "key check" test, like `tests/cvKey.test.ts`, only checks that the key's lines and quotes really exist.)

**What to measure** (per requirement, then per pair):
- **False "met"**: the system says met, the key says partly or none. **The error to watch most**, reported with the quote it used.
- Wrong-line "met": the key says met but the quote is on a line that does not really show it (by eye, like the M2 reading in PLAN-8.3).
- False "none": the key says met, the system says none or "could not judge" (safe direction, but loses the point).
- "Partly" mismatches.
- Answers thrown away by the proof (and why); answers skipped; calls that failed.
- Level of each pair: the system's against the level the key gives; **how many are stronger than the key's** (must be 0).
- Share of requirements that have an answer (met / partly / none) instead of "could not judge", before (EC-0) and after.
- Cross-language pairs (6, 10) reported separately.
- Tokens per call and any 429.
- **Recall ceiling (AM1), reported on its own, apart from the check's errors.** The check can only cite an entry that exists. For every requirement the owner's key marks "met", does a confirmed entry (built as the page builds it, named skills ticked, listed and unlisted alike) sit on the key's CV line (any of them, if the key gives several)? If not, even a perfect check could not find it. Three groups: (a) an entry sits on that line: reachable; (b) no entry, but an unticked inferred proposal sits on it: recoverable by option (i) in section 10; (c) no proposal at all: needs option (ii). Ceiling = (a) divided by all "met" requirements of the key (no figure if the key has none). It is measured in EC-0 from the saved readings, with no check call at all. It is not a pass line: it tells whether the check can ever reach the pass bar.

**Pass bar (accepted by the owner on 2026-11-25, question 4; the numbers are as I proposed them):**
1. False "met" on **must-have rows**: **0** on all ten pairs (changed by AM30 on 2026-12-01, before any counted run; it was "0 on all rows"). False "met" on nice-to-have rows is counted and printed in every report, with the pair and requirement ids, but is **not pass/fail**; unsure key rows are never counted. (With about 40 AI "met" answers, zero errors still allows a true error rate of up to about 7 %, "rule of three": 3 divided by 40. The report says so.)
2. Levels stronger than the key's level: 0 of 10; levels equal to the key's: at least 8 of 10.
3. At least 90 % of requirements have an answer; every other row says why.
4. Of the requirements the key says "met", at least 80 % found.
5. No pair's call fails on a 429 in the counted run; no single call over 7,000 tokens.
6. Throw-away rate of the proof (quote not on the line) at most 10 % of answers.

The runs are spread over days by the token budget in section 5 (baseline on day 1, calibration on day 2, the two counted runs on days 3 and 4). (Replaced by AM35, 2026-12-03: baseline and calibration both ran on 2026-12-03, counted run 1 the same day, counted run 2 on a later day.)

**Freeze rule (AM30, 2026-12-01).** THE TEXT IS FROZEN: the counted runs use check request d8d0785f78 and INSTRUCTIONS_CHECK 3,883 characters (EC-14a); no edit to the check's instructions, the answer schema, the proof rules or the judging code between the two counted runs unless the owner decides; any such edit restarts the calibration. The two counted runs must also carry the same fingerprint and each needs the owner's own go; the report prints the nice-to-have false met beside the bar.

---

## 10. Stages

Small, each tests-first, each its own commit, careful lane (anything the AI reads or writes). The owner gives a step number to each; here they are EC-0 to EC-7.

- **EC-0a. Material and keys, no code and no AI.** The ten invented pairs (I write them) and one key sheet per pair for the owner to fill in. Test: the key's lines and quotes exist.
- **EC-0b. Baseline script, built with fake dependencies, no AI.** Reuses `scripts/evalCv.ts` and its guard (`EXPECT_REQUEST_HASH`, `EXPECT_INSTRUCTIONS_LEN`, `lib/engine/evalCvGuard.ts:12-34`), the pacing (`lib/engine/evalCvRun.ts:48`), the fingerprint (`lib/engine/evalFingerprint.ts:19-54`); outputs to `eval-runs/` (git-ignored).
- **EC-0. BASELINE RUN of today's product on the ten pairs. Go in principle (owner, question 6); it starts only after the owner has written the key sheets, and each real run needs its own go in its own prompt.** Reads each CV and each ad exactly as the live page does, builds the profile as the page does (named skills ticked), builds the report, and compares with the key: how many requirements are "could not judge" today, how many wrong, and the recall ceiling of section 9. About 20 calls (10 CV reads, 10 ad reads); by my estimate about 90,000 tokens (ceiling 120,000, section 5), which the 8,000-a-minute pacing spreads over roughly 12 to 15 minutes, on day 1. The raw AI readings are saved under `eval-runs/` (git-ignored) and reused by every later check run. It shows the real size of the problem and whether C is worth building.
- **DECISION POINT after EC-0 (AM1): the recall ceiling.** If the ceiling is low, the options are: **(i)** also send unticked and inferred entries to the check (no pin moves; but an unticked entry is something the person has not confirmed, so an answer through it must be labelled as such and its counting rule, probably "shown, not counted", is a new owner decision with its own design note first); **(ii)** a CV prompt change that also returns experience lines (**moves the CV pin 193e02ee3f and invalidates the saved CV readings; needs the owner's explicit go**); **(iii)** accept it and say so on screen ("Some skills your CV shows may not have been found; read the lines of your CV yourself"). My proposal for reading the number, the owner decides: 90 % or more, accept (iii); between 70 and 90 %, try (i) first; under 70 %, (ii) is on the table. Nothing is built for this before the number exists.
- **EC-1. Pure code, no AI:** the proof, the answers argument and the same-name step inside `engineView` (with the id rewrite and the map back to the original requirement), the labels R5 and R7, the recall-ceiling measure (sections 4.2 to 4.5, 9). Engine untouched. Tests EP, EV, SN, EL, RC first; breaks B1 to B7, B17, B19, B23 to B27.
- **EC-2. CV side, no AI:** `unlistedKept` (with the `inferred` flag), the saved field, `sparseCvLines`, the confirm-box wording, the 60-skill message. Tests PU, SU first; breaks B8 to B10, B18, B22.
- **EC-3. The call, no real AI call:** schema, prompt (the owner approves the prompt text first), `lib/ai/checkEvidence.ts`, the route, the request-body capture on a fake fetch, the NEW pin. The route and its privacy and inventory rows in one commit; the route refuses CV lines with contact details (AM4). Tests CR, CS, schema, hygiene, pin first; breaks B11 to B13, B16, B20.
- **EC-3 is split:** EC-3a (lib: schema, prompt, input builder, evidence call, request-body capture, pin; no route) and EC-3b (route, privacy rows, inventory and log tests, contact-detail refusal).
- **EC-4a. The pure parts and the report block (nothing can send):** `lib/cv/checkPlan.ts` (`buildCheckPlan`, `extrasFor`, `Checked`), `lib/cv/checkBridge.ts` (`toViewAnswers`), `lib/cv/checkWording.ts` (DRAFT), the optional fifth parameter of `reportFor`, and the AI block in `app/ReportView.tsx`. Tests CPL, CB, PR, CP6, CP9 and the copy-drift tests D1 to D3.
- **EC-4b. Page wiring:** the button (`app/CheckBox.tsx`), the click logic (`app/runCheck.ts`, the one new `postJson(`), the info line, the tick gate, the message when the call fails, `onWipe` in `SavedDeleteAll`, the `"check"` word of `AccessSource`, and the privacy-test updates I2, I3 and M6. Tests RC, CP1 to CP5, CP7, CP8, CP10 and CP11 first; breaks B14, B15, B18, B21. The first time the page can send, the privacy page, `messages.ts` and the inventory are already in place (EC-3).
- **EC-5. Eval script (`npm run eval-check`) and runs:** dry run with the fingerprint (no AI); one calibration run (not counted); the counted run. **Each real run needs the owner's go, in its own prompt, and goes on its own day (section 5)**; a guard that stops a run stops it. The owner reads every AI "met".
  **Built (EC-5a, EC-5b):** the pure parts are `lib/engine/evalEveryCvCheck{Guard,Score,Report,Fetch,Probe,Canned}.ts` and two optional fields of `compareBaseline`; the script is `scripts/everyCvCheck.ts` with its logic in `scripts/everyCvCheckMain.ts` and the chain that makes the call in `scripts/everyCvCheckChain.ts` (the page's own `runCheck` into the real route, called in this process). Modes: `--dry`, `--fingerprint`, real, `--calibration`. No real run has been made.
- **EC-6. Optional, owner decides:** store the answers with each saved ad (an optional field with the profile key it was made for), so the saved list, the roadmap and the analytics agree with the open report.
- **EC-7. Over-the-cap option 3** (two-part reading), only if the near-cap pair says it is needed.
  **Built 2026-12-03 (AM32), as parts, not halves:**
  - `lib/cv/parts.ts`: the split. A line is list-like with 6 or more comma pieces outside brackets, an average piece of at most 35 characters and no full stop followed by a space. A list-like line is estimated at its pieces, any other line at 0.5. A part closes before the next line would push it over `MAX_ITEMS_PER_PART` = 30 or `MAX_PART_CHARS` = 6,000. A heading-like line (no comma, at most 60 characters, followed by a longer line) at the end of a part moves to the next one, at most 3 in a row. A line that alone is over a limit makes its own part (with its heading). `PART_GAP_MS` = 25,000. **All of these are first values, to tune from real readings:** the only readings seen are one that gave 22 items and one that stopped at 40, so no safe size of a part is proven.
  - `lib/cv/readParts.ts`: one function for the page and for the baseline script. A one-part CV is one request, byte for byte as before; a later part is the same numbered lines the page shows (the request names its first line; `/api/cv` accepts the optional `firstLine`; the AI's instructions and schema are unchanged). Repeats are merged by `readNameId` (the first stays); the 60-skill cap applies after the merge and its existing message names what was left out. A failed part ends the reading: what was read stays, the lines not read are named, nothing is retried.
  - The page: progress while reading ("part 2 of 3"); before every later part it checks that the tick is still given and the CV box is still on the screen; under the confirm box, the list-like lines from which no skill was taken, with how to read them alone.
  - The baseline script reads CVs through the same function. A CV with a part missing is never saved or scored (a 429 stops the run).
  - Not covered: no split can promise that nothing is missed (the reader decides what it returns); a part of one very long list line cannot be made smaller; there is no upper limit on the number of parts; a CV of more than 60 ordinary lines is now read in two or more parts; a saved baseline reading's fingerprint does not include the split numbers, so after tuning them an old reading would still be accepted.
  - Parts per accuracy pair by these values: pairs 01 to 07, 09 and 10: one part; pair-08: 7 parts (estimate 136; CV lines 1-47, 48-53, 54-55, 56-57, 58-59, 60-79, 80-96).
  **EC-7c (2026-12-03, AM33), after the owner's page test:**
  - The owner's page test of pair-08's whole CV (2026-12-03, invented pair): 7 parts, 7 calls all OK, about 3 minutes, no 429. The readers returned 126 items: 60 kept, 56 cut by the cap of 60, 7 repeats, 3 removed (R: its quote had no real word; two names too long). The cap cut the whole software-tools line (CV line 59) and everything after it.
  - A correction to what EC-7 left open: the first part of the new split (numbered CV lines 1-53, 5,859 characters after cleaning) HAS been read on its own: on 2026-12-03 the owner sent exactly those lines on the page as the first-half test (they are cv.txt lines 1 to 61): one call, no error, 22 items (21 kept, 1 removed).
  - **The cap is 150** (`MAX_SKILLS`, `lib/engine/fromCv.ts`; the owner decided it; it replaces the 2026-11-25 "keep 60"). The cap message takes the number from the constant. Checked at 150: the confirm box draws all of them; the saved profile's schema has no maximum and a profile of 150 kept skills loads again (about 70 kB with 350-character lines); the check request is made of CV lines (at most 120), not skills.
  - **List lines:** a comma between two digits no longer cuts; a list-like line has at most one piece with a digit (a grant line with years and an amount is not one); a line whose skills were cut by the cap counts as taken (only the cap message speaks).
  - **At most `MAX_PARTS` = 10 parts.** A CV that would need more is not read at all: nothing is sent, the page says so (DRAFT), the baseline writes the pair down as failed without a call.
  - **R, C, Go** (`lib/engine/fromCv.ts` only): a listed skill with a name of one or two letters is kept when the quote is the name or holds it as a whole word and the cited line holds it, standing alone (not part of C++, C#, R&D or go-to-market). The quote rule of the ad reading and of the check's proof is unchanged.
  - **The baseline waits by tokens between parts** (not the page's fixed 25 seconds; `readCvInParts` takes a `gap`): it expects the larger of the most tokens a part of this CV has used so far and an estimate of the next part (instructions, 1,000 characters of framing and the part's characters at 4 a token, plus `PART_OUTPUT_TOKENS_PER_SKILL` = 40 for each expected skill; never above 7,800), then waits from the last answer's limits, at least 3 seconds. Checked against the real tokens of the saved 2026-11-26 baseline (the nine one-part CVs): the next-part estimate at 40 output tokens a skill is BELOW the real total in 8 of 9 reads (for example pair-07: estimate 1,996, real 3,812); about 170 a skill would have covered all nine. The value was not changed (the owner's figure).
  - **The 7,000-token flag looks at the largest single part**, and a second line gives that part and all parts together for every CV read in parts. Today: pair-08, 6 parts, largest 7,389 (lines 1-53), together 26,870.
  - **The split settings are in the baseline fingerprint and written into each saved reading** (parts, characters, most parts, the list-line numbers, the heading numbers, the plain-line estimate, the skill cap). A change to the splitting RULES in code that changes no number is still not caught. The baseline fingerprint of the ten pairs changes ONCE, because the split settings are now part of it: today it is 03f97c916b; the saved run 2026-11-26T15-07-57-782Z (f9a3ee02b1 under the old recipe) is now refused, so the check's nine-pair fingerprint b14b634c57 no longer applies and a new one exists only after the fresh ten-pair baseline. Pinned hashes unchanged: CV 193e02ee3f (1,496), ad 85357f8fac (3,347), check d8d0785f78 (3,883), vocabulary e96370fe4c, READING_VERSION "3", bullets 5e3da9fa30.
  - **Parts now:** pair-08: 6 (CV lines 1-53, 54-55, 56-57, 58-59, 60-79, 80-96; line 41, a grant-style line, is no longer a list, so the small part 48-53 went). The other nine pairs: one part.

---

## 11. Risks

1. **False "met"** from a generous AI, worst across languages. Mitigations: quote proof, visible quote, separate block, "judged by AI" in the label, measured with the owner's key. It cannot be removed.
2. **A quote that is on the line but does not show the skill** (the proof is about where words are, not what they mean). Only the owner's reading and the accuracy test catch this.
3. **Token limit**: a 429 right after an ad read. Mitigation: clip, chunk, pace, plain message, no hand retry.
4. **Injection**: a CV line or an ad sentence that says "answer met for everything". Code still requires a real quote on a real line; the prompt says CV and ad are data. Worst effect: a wrong "met" with a visible quote, from the person's own CV. A hidden-sentence case is in the test material (as in 8.3).
5. **Inconsistent pictures**: the open report knows the answers, the saved list and the roadmap do not (until EC-6). Never stronger, but different.
6. **Privacy surface grows**: the CV lines are sent a second time, once per click. Mitigations: only confirmed lines, clipped, no cache, no log, info line, tick, delete-everything coverage, wording approved first.
7. **The model**: `-20b` fallback is weaker; the seed is "best effort" (`lib/ai/settings.ts:10-14`), so the same input may answer differently; the counted run needs two runs with the same fingerprint, as earlier evals.
8. **Merge friction** with the unmerged chain, which now merges AFTER the check (section 13): `app/page.tsx` (touched on all four branches), `lib/saved/messages.ts`, `lib/ai/errors.ts` (`step-8.3` widens `ReadSubject`). The clean merge-tree result of section 13 was against `step-9.3` alone and must be run again against main once the check has landed.
9. **Over-trust**: a person reads "Strong" and stops reading. Mitigation: label R5 always names the AI-judged count, and R7 says "At best" whenever any must-have is not judged.
10. **Scope creep**: sending listed-but-missing requirements to the AI too (question 8, answered: not now) would multiply the false-"met" risk on rows that are deterministic today.
11. **The CV reading did not make an entry for a line that shows the skill (AM1).** The check can only cite entries that exist. If the CV reading missed a line, or the person left an inferred skill unticked, no check can find it: the row then says "no evidence found" although the CV does show it. That is a false "none" (safe direction, but the product is poorer). It is measured as the recall ceiling (section 9) and answered at the decision point after EC-0 (section 10).

---

## 12. Questions for the owner (each with my recommendation, and the owner's answer)

All twelve were answered by the owner on 2026-11-25; the answers are in the Decision log below.

1. **A CV over the cap.** Refuse with a clearer message now (1), two-part reading later (3)? Recommend 1 now, 3 only if the near-cap pair needs it. **Answer: YES.**
2. **How "partly" counts.** Counts as NOT met (missing), shown as "partly"? Recommend yes: it can never make the level stronger than the evidence. The alternative (leave "partly" as "could not judge") hides a gap behind a caveat. **Answer: YES.**
3. **Do AI-judged answers count in the level?** Yes, with the label naming the count (R5), or show them only as extra information and keep the level list-only? Recommend yes, count them, otherwise most nursing or law CVs still get "No level" and the goal is not met; the label and the separate block keep it honest. **Answer: YES.**
4. **The pass bar** of section 9 (false "met" 0, no level stronger than the key, 90 % answered, 80 % found). **Answer: ACCEPTED as proposed.** (Item 1 later changed to must-have rows only by AM30, 2026-12-01.)
5. **A new tick, or an info line?** Recommend an info line plus the existing tick gate, no second tick (section 6). **Answer: YES.**
6. **The go for EC-0** (the baseline run: about 20 real AI calls, about 90,000 tokens, on made-up material only). Recommend yes, after the owner has written the key sheets (EC-0a). **Answer: go in principle; it happens only after the owner has written the key sheets, and each real run needs its own go in its own prompt.**
7. **Same-name match by code** (4.2, step 2): an unlisted requirement and an unlisted CV entry with the very same words match without the AI. Recommend yes; it is deterministic and cites the line. **Answer: YES.**
8. **What is sent to the check:** only requirements the list cannot judge (every id unlisted), or also listed requirements the person is missing? Recommend only the unlisted ones first. **Answer: YES (only the unlisted ones).**
9. **Wording approval after changes:** approve the whole privacy page again, or only the new and changed lines? Recommend the whole page once, since `WORDING_APPROVED_ON` is a single date. **Answer: YES, the whole privacy page once more, at the end.**
10. **Stored answers (EC-6):** yes or later? Recommend later, after the accuracy test, so the first release stores nothing new except the unlisted skills the person confirmed. **Answer: YES (later, not in the first release).**
11. **Does the check wait for the chain 7.3 to 8.3?** Recommend no: the check does not need the chain, and waiting would hold back the main goal for a chain whose own manual checks are still to be done. **Answer: NO, it does not wait.** (Section 13.)
12. **Use "At best" in the label when must-haves are not judged?** Recommend yes: a must-have that is not judged can only lower the level, so "Strong" alone reads stronger than the evidence. **Answer: YES.** (Rule R7, section 4.4.)

### Decisions that wait for numbers (not part of the twelve)

- **After EC-0, the recall ceiling (AM1):** options (i), (ii), (iii) of section 10; the owner decides when the number exists. (ii) needs the owner's explicit go and moves the CV pin.
- **The roadmap's "Already Strong" group and R7** (section 7): extend "At best" to those groups or leave the caveat next to the job name as it is. A follow-up for the reviewer; nothing is built for it in this plan.

### Decision log (2026-11-25)

| # | Decision (owner's answer) | Plan sections it set |
|---|---|---|
| 1 | CV over the cap: refuse with a clearer message now; two-part reading later only if the near-cap pair needs it. YES | 5, 10 (EC-7) |
| 2 | "Partly" counts as NOT met (a missing must-have), shown as "partly". YES | 4.4 (R2) |
| 3 | AI-judged answers count in the level; the label names how many. YES | 4.4 (R5) |
| 4 | Pass bar exactly as proposed in section 9. ACCEPTED (item 1 changed to must-have rows only by AM30) | 9 |
| 5 | An info line plus the existing tick; no second tick. YES | 6 |
| 6 | Baseline run (EC-0): go in principle; only after the owner has written the key sheets; each real run needs its own go in its own prompt. YES | 10, 5 |
| 7 | Same-name match by code, no AI. YES | 4.2, 4.4 |
| 8 | Send to the check only requirements the list cannot judge (every id unlisted). YES | 4.2 |
| 9 | Approve the whole privacy page once more, at the end. YES | 6 |
| 10 | Store the check's answers later, not in the first release. YES | 4.6, 10 (EC-6) |
| 11 | The check does not wait for the chain 7.3 to 8.3. NO (it does not wait) | 13 |
| 12 | Use "At best" in the label when must-haves are not judged. YES | 4.4 (R7), 7 |

---

## 13. Order: build after 9.3 is merged, and why

The owner answered NO to question 11: **the check does not wait for the chain 7.3 to 8.3.**

**New order:**
1. **Merge 9.3.** The privacy page, `facts.ts`, `messages.ts`, the inventory tests, the consent tick and delete-everything exist only on `step-9.3` (17 commits ahead of main). A new data flow must update them in the same commit, so this work must stand on them.
2. **EC-0a, EC-0b and EC-0 (the baseline), in parallel with the chain's own manual checks.** They only add files under `fixtures/`, `docs/` and `scripts/` and need today's reading code; the owner's key sheets can be written at any time. The chain's manual checks and the baseline use the same daily token limit (section 5), so they are planned on different days or inside the daily reserve.
3. **EC-1 to EC-5 on main, after 9.3.** The change to `engineView` is an optional argument and a new step inside it, so the callers on the chain (`app/roadmap.ts:114`, `app/bullets.ts:30`, analytics through `profileReport`) keep compiling and keep today's behaviour. R7 changes label text only; the chain's tests pin "(N must-have(s) not judged)" only as a caveat after a job name, not as the label (section 7), so I expect none of them to change; this is checked when the chain is merged.
4. **The chain (7.3, 8.1, 8.2, 8.3) merges later.**

**Both new routes and the inventory.** `step-8.3` adds `/api/bullets`; the check adds `/api/check`. `tests/privacyInventory.test.ts` I1 ("the API routes are exactly …", `:117`) is built to fail until the privacy page and the inventory list every route (I did not run that merge; I expect it from the test's own header, `:3-4` and `:19`). **Whichever of the two merges second adds the missing privacy and inventory rows**; I1 then lists the routes it has at that moment (after the check: `/api/cv`, `/api/read`, `/api/check`; after both: also `/api/bullets`). The same holds for the other counted lists (I2, I4, the log and no-store tests): each merge changes the counts by the routes it brings.

**The merge-tree finding (kept).** The chain `step-7.3 → 8.1 → 8.2 → 8.3` (12, 23, 36, 84 commits ahead of main; each is contained in the next) was tried against `step-9.3` with `git merge-tree --write-tree` (read-only: nothing was merged, no branch or file changed): **all four merge with no textual conflict**. The files both sides changed, and my plan would touch as well, are `app/page.tsx` (all four), `lib/saved/messages.ts` (all four) and `lib/ai/errors.ts` (`step-8.3` only). **That result was against `step-9.3` alone.** With the check merged first, the chain is merged into a main that has changed in exactly those three files, so the same read-only `git merge-tree` must be run again, against main after the check has landed, before the chain is merged. A clean text merge is not a clean test run either: the full suite runs after each merge.

---

## Appendix: the code reading behind this plan (Step 2, points a to g)

**a) How `match()` and the level rules take a profile; where an answer can enter without changing the engine.**
`match(profile, job)` (`lib/engine/match.ts:275`) calls `checkRequirement` for each requirement (`:61-109`): a requirement is met if any of its skill ids equals the id of a profile skill with `kind: "have"`, a non-null `evidence`, and `profile.cvLines[line - 1] === evidence.text` (`:57-59`, `:65-82`). Otherwise it is missing, with a reason (`in-progress`, `no-cv-line`, `not-on-profile`, `:84-108`); `fitLevel` (`lib/engine/fit.ts`) counts only `missingMusts` and conflicts. So an extra per-ad `have` entry for an unlisted id WORKS in the engine as it is. What blocks it today is not the engine but the step before it: `splitJudgeable` (`lib/engine/judgeable.ts:16-21`) removes every requirement whose ids are all unlisted before `match()` sees it, called from `engineView` (`lib/cv/engineView.ts:20`) and `skillsOnly` (`app/skillsOnly.ts:184`). `profileReport` then labels the removed ones "could not judge" (`app/fitReport.ts:107-109`), and `noLevelReason` counts them only as `unjudgedMusts` (`:163-170`). So the entry point is `engineView` itself: an optional argument (the verified answers) and a same-name step that rewrite the ids of answered requirements and add the matching `have` skills (4.4). `match.ts`, `fit.ts`, `unlock.ts` and `judgeable.ts` stay unchanged.

**b) Tests that pin the words or behaviour that would change.**
Under C these do NOT change (the new code returns today's output when there are no answers): `tests/fitLevelReport.test.ts` ("could not judge" and label lines at `:61`, `:124-125`, `:156-157`, `:166-167`, `:172-173`, `:177`, `:184-185`, `:196`, `:201-210`, `:232`, D4 `:385-387`, `:398`, `:458`; the "(skills only; N must-haves not judged)" label is pinned at `:124`, `:156`, `:166`, `:201`, `:209`); `tests/profileReport.test.ts` R10 (`:133-141`); `tests/skillsOnly.test.ts` S8 (`:96-115`); `tests/roadmap.test.ts` (`:32-39`, `:54`, `:154`, `:265-286`) and `tests/roadmapIds.test.ts` (`:37`, `:102`); `tests/judgeable.test.ts`; `tests/engineView.test.ts`; `tests/gaps.test.ts`; `tests/demoData.test.ts`. The "No level can be shown" lines are in `tests/fitLevelReport.test.ts:173`, `:185`, `:398`, `tests/profileReport.test.ts:141`, `tests/skillsOnly.test.ts:112`. The confirm-box tag has no test (no test mentions "matched with"). The saved-profile shape: `tests/saved.test.ts` S2d (`:178-181`), `tests/savedRoundTrip.test.ts` (`:159`, `:174-175`), `tests/savedUi.test.ts` K1 to K5 (`:120-141`), `tests/privacyInventory.test.ts` S1b (`:239`). Tests that change: the table in section 7.

**c) The saved profile.**
`SavedProfile` is `{ schemaVersion, savedAt, skills, constraints, set, stamps }` (`lib/saved/types.ts:20-27`); `skills` is a strict list of `have` and `inProgress` (`lib/saved/schemas.ts:64-72`), so unlisted entries must go in a NEW optional field, not in `skills`. Added optional fields need no version bump (`lib/saved/migrate.ts:3-6`; the top-level schema is a loose object, `schemas.ts:74-87`). The stamps are written (`lib/saved/profile.ts:27-40`) but never compared when a profile is loaded (`lib/saved/saved.ts:39-60`), so a vocabulary change does not block an old profile; `builtFromSaved` only drops ids that the vocabulary no longer knows (`lib/saved/profile.ts:50-52`). The CV lines are rebuilt from cited evidence (`:16-24`), which must include the unlisted entries.

**d) The AI route pattern.**
Smallest way: a NEW route `app/api/check/route.ts` copying `/api/cv` (`app/api/cv/route.ts:13-50`), with its own schema, prompt and function, as `step-8.3` did for bullets (`app/api/bullets/route.ts`, `lib/ai/writeBullets.ts`, `lib/ai/bulletsRequestHash.ts`; decision D10 in its plan). Reusing `/api/read` or `/api/cv` is not possible without moving a pin: both are pinned, and `/api/read` has a cache keyed by the ad text. Guards that apply: kill switch `aiPaused()` first (`lib/ai/enabled.ts:5-7`); `checkAccess` second (`lib/ai/accessCode.ts:39-50`; the test `tests/accessGuards.test.ts:38` fails if any route lacks it); then body, schema, call, proof. Errors go through `toReadError` (`lib/ai/errors.ts:26-91`: the console lines are fixed, never the text; a new subject word is added). `jsonNoStore` on every answer (`tests/noStoreHeader.test.ts`). Log hygiene (`tests/logHygiene.test.ts` L1 to L5) and the inventory (`tests/privacyInventory.test.ts` I1, I2, I4, I7, I8) need new cases. There is **no rate limit in our code** (the read route says so in its decision record); the only rate rule is the Vercel Firewall rule on `/api/` (fact U9). The code-side rule for retries is the SDK's two retries (C15).

**e) Token estimate.** Section 5.

**f) How the eval runs work today.**
`npm run eval` and `npm run eval-cv` (`package.json:12-13`) are small scripts (`scripts/eval.ts`, `scripts/evalCv.ts`) over library code that is tested without any AI. A real run refuses unless `EXPECT_REQUEST_HASH` and `EXPECT_INSTRUCTIONS_LEN` are set and equal what would be sent (`lib/engine/evalCvGuard.ts:12-34`; the request is captured on a fake fetch, `lib/ai/cvRequestBody.ts:9-39`); `--fingerprint` prints them and stops. The run is paced against the token limit (`lib/engine/evalCvRun.ts:48` `waitForTokens`, `:114` `runCvEval`), scored against a hand-made key (`lib/engine/cvKey.ts`, `evalCvScore.ts`, the fixtures in `fixtures/synthetic-cvs/`), and printed in at most 15 lines; full output goes to `eval-runs/`, which is git-ignored. A "counted" result needs two runs with the same fingerprint (`lib/engine/evalRun.ts:138` `twoInARow`); the first run is a calibration run. `step-8.3` repeats the pattern for bullets (`scripts/evalBullets.ts`, `evalBulletsMain.ts`). The accuracy test reuses all of it: a new script with the same guard, fingerprint and pacing, made-up fixtures and the owner's key.

**g) Files the new work would touch, and the dry-run.**
New: `lib/schemas/check.ts`, `lib/ai/checkEvidence.ts`, `lib/ai/checkRequestHash.ts` and a request-body capture, `app/api/check/route.ts`, the proof and the view with answers (new files next to `lib/cv/engineView.ts`), `fixtures/every-cv/`, `scripts/evalCheck.ts`, the test files of section 8. Changed (small): `lib/cv/profile.ts`, `lib/engine/fromCv.ts` (only if the cap rule changes), `lib/saved/profile.ts`, `types.ts`, `schemas.ts`, `app/ConfirmBox.tsx`, `app/CvBox.tsx`, `app/fitReport.ts`, `app/ReportView.tsx`, `app/page.tsx`, `lib/ai/errors.ts`, `lib/privacy/messages.ts`, `app/privacy/page.tsx`, `app/deleteAll.ts` or `SavedControls.tsx`, the tests of section 7. Dry run, read-only: `git merge-tree --write-tree step-9.3 step-7.3`, `… step-8.1`, `… step-8.2`, `… step-8.3`: exit code 0 for all four (no conflict). Overlap of my planned files with each branch: 7.3: `lib/saved/messages.ts`; 8.1 and 8.2: `app/page.tsx`, `lib/saved/messages.ts`; 8.3: `app/page.tsx`, `lib/ai/errors.ts`, `lib/saved/messages.ts`.

---

## Amendments log

All dated 2026-11-25, except AM20 (2026-11-26) and AM21, AM22 and AM23 (2026-11-30).

| AM | What | Sections touched |
|---|---|---|
| AM1 | Recall ceiling: a measure, a risk, a decision point after EC-0 with options (i) to (iii), tests RC1 to RC5, break B27 | 8, 9, 10, 11, 12 |
| AM2 | No internal ids (`ev:n`, `kept:…`, `new:<slug>`) on screen: the map back to the original requirement, test EV13, break B19 | 4.4, 8 |
| AM3 | Same-name match: lives inside `engineView`; needs the id rewrite; EV1 stated exactly (no answers and no `unlistedKept`), EV1b; the 4.5 sentence corrected; tests SN1 to SN7, breaks B23, B24 | 4.2, 4.4, 4.5, 8, 10 |
| AM4 | Contact details: the check route and the page refuse CV lines the way `/api/cv` does; one sentence in section 6; tests CS1 to CS6, breaks B20, B21 | 4.3, 6, 8, 10 |
| AM5 | Inferred entries: a ticked unlisted skill from the inferred group goes into `unlistedKept` with `inferred: true`; labelled in the AI block (amended by AM10: not sent in the check input); tests PU9, PU10, break B22 (amended by AM10) | 4.1, 4.3, 4.5, 4.6, 8 |
| AM6 | R7 "At best" is a rule of the plan; table of R5 and R7 combinations; list of existing tests that would change (four lines in `fitLevelReport.test.ts`), the ones that stay, the roadmap and analytics findings, documents to update; breaks B25, B26 | 4.4, 7, 8, 12 |
| AM7 | Daily token budget (200,000 a day, 8,000 a minute), the day for each run, the baseline readings saved under `eval-runs/` and reused, the manual checks share the limit | 5, 9, 10 |
| AM8 | Housekeeping: the "no probe report" paragraph replaced by one sentence plus the worked example (Quorbix, Zentrafold); questions 11 and 12 and the Decision log; section 13 rewritten for the answer NO to question 11 | 2, 12, 13 |
| AM9 | The AI input carries no importance tag; priority must not change the verdict, and a nice-to-have could be judged more leniently. | 4.3 |
| AM10 | AM5 amended: the inferred note is NOT sent in the AI input (owner decision 2026-11-25, option A); rule 1 of the instructions already says the name is a label and only the line counts; the label stays in the report block. | 4.3 |
| AM11 | The check schema uses plain numbers, like the CV and ad schemas. zod's `.int()` adds minimum and maximum keywords that Groq's strict-mode documentation neither lists nor promises, and the existing readers never send them. A number that is not whole is rejected by the proof (no entry or requirement has that number). Owner re-pin 2026-11-25. | 4.3, 7 |
| AM12 | Delete everything cleared on-screen state only after a successful delete (`onForget`); the tab-only path and a failed delete skipped it. EC-4b adds `onWipe`, called right after `forgetConsent()`. | 4.6, 10 |
| AM13 | The page re-proves the route's answers with `proveAnswers` before showing them; a damaged reply cannot put an unproven line on screen. | 4.3, 4.5 |
| AM14 | Answers are used only while the key of what was sent equals the key at click time; the plan of what to send is computed without the answers. | 4.5, 4.6 |
| AM15 | Known gaps accepted until EC-6: rows of listed skills from a saved profile lack the inferred note (`inferred` is stored only for unlisted skills); the saved-ads list uses `reportFor` without extras and can show a different label than the open report. | 4.5, 4.6 |
| AM16 | Q3 decided: the tick stays in the CV box only, no second tick next to the button; CHECK_TICK_NEEDED is shown next to the button; the manual check covers a saved profile in a new tab with no tick. | 6, 10 |
| AM17 | Wrong-evidence rule: an AI-judged row where the key says met but the CV line the AI cites is not one of the key's lines counts against the bar as a false met (kind 1b), and the report marks it "wrong-evidence candidate" and lists it first. In the calibration run the owner and the reviewer read each candidate. A key line is ADDED only when the CV text really supports the other line; the reason is logged and the change is committed before the counted runs; never to fit the code. Note 2026-11-30: the owner decided to keep all four AM17 rows unchanged (pair-02 R6, pair-09 R2, pair-05 R6, pair-06 R7); no key line was added or changed. In the calibration run of 2026-11-30 (fingerprint 52c1cf82ee) the AI answered pair-02 R6 "none" (in the runs of 2026-11-26 it answered "partly"). Note 2026-11-30 (EC-10a): this rule now covers SEVERAL cited lines: a row is found when the final verdict is met and ALL cited lines are among the key's lines, and a wrong-evidence candidate when the key says met, the product says met and ANY cited line is not among the key's lines (AM23). Note 2026-12-01 (EC-11c, rows logged, keys unchanged): (1) pair-01 R2 and R4: the AI was stricter than the key on 2026-11-30 (partly); in the calibration of 2026-12-01 (run 2026-12-01T02-27-22-215Z) it answered met on the key's lines 9 and 8; the owner's re-read is no longer urgent unless they flip again. (2) pair-02 R1 (key partly, unsure, key lines 7 and 8): the AI said met on lines 8 and 7 (a multi-line answer, both lines proven); the owner's re-read is still open. (3) pair-02 R7 (key partly, line 15): the AI said met = a false met of kind 1a, the only one of that run; handled by EC-11a (AM24), not by changing the key. | 9, 10 |
| AM18 | Ceiling labels: when a must stays unjudged after the check (thrown away, not answered, not read), the report's R7 label is "At best <level>"; the eval records that as a "ceiling": never equal, never stronger, never weaker, with its own count. Long shot and "No level" labels have no ceiling and compare normally. | 4.4, 9 |
| AM19 | Day plan of the real runs (four separate days, each needs the owner's explicit go in its own prompt): Day A baseline (about 90,000 tokens), Day B calibration check run (about 65,000, not counted), Day C counted run 1, Day D counted run 2 with the SAME fingerprint. The calibration may change a key line (AM17) or a prompt; a re-pin needs the owner's explicit go. Replaced by AM35 (2026-12-03). | 5, 10 |
| AM20 | 2026-11-26 (decided by the owner before any further run): CONDITION ROWS. A key row whose sentence the ad reading put into the ad's constraints (minYears, languages or otherConditions, found by the saved extraction's quotes and the job's otherConditions) and not into a requirement is a condition row. Reason: the person types years and language levels on the confirm screen; the CV text never decides them, so a check of CV lines can never answer them, and counting them as Dropped, as false met or missing, as unfound key rows, or in the key level measured the ad reader, not the check. In the baseline report and the check eval report they have their own table (never hidden), and they are left out of the counts, of numbers 1, 2 and 4, of the recall ceiling and of the key level (`everyCvKeyLevel` with an exclusion set). A sentence the reader set aside as a trait, or lost, stays a Dropped row. Before: the six Dropped rows pair-01 R1, pair-02 R5, pair-03 R1, pair-05 R1, pair-06 R5 and pair-10 R1 of the baseline run 2026-11-26T15-07-57-782Z; key levels of pair-01 and pair-03 move from Stretch to Good. | 9, 10 |
| AM21 | 2026-11-30 (decided by the owner, D-S1 option A): ONE AD SENTENCE, ONE ANSWER. Requirements of one ad reading whose words are the same (trimmed, spaces squeezed) are one sentence (lib/engine/sentences.ts). It counts once in the level (R2, R3, R4, R5 and R7 apply to sentences), is a must if any piece is a must, is sent to the check once with the ad's own words (the cap of 30 counts sentences), its answer applies to every piece that needed the AI, and the page shows one row. An "or" sentence (stand-alone "or"/"oder", or "and/or", and no stand-alone "and"/"und" outside "and/or") is met when any piece is met; EVERY other sentence, mixed ones ("Excel or SQL and Python") too, is met only when all pieces are (the safe side: it can only under-claim). Since EC-9d (2026-11-30) "und/oder" counts like "and/or" (an "or" sentence), unless a stand-alone "und" or "and" is also in the sentence. Different words are never joined. The eval pairs key rows with sentences and each report lists which requirements were joined. No pin moved, no prompt changed, no new kind of data leaves the device (fewer requirements may be sent). Not changed: the roadmap box and the typed-skills-list report still count pieces. | 4.4, 9, 10 |
| AM22 | 2026-11-30 (decided by the owner, D-U1): RANGE RULE for unsure must rows. `keyLevel` (worst case) is as before; `keyLevelBest` reads every unsure must as met (condition rows left out as before). The level against the key is "stronger" only if the product is stronger than the best case, "weaker" only if weaker than the worst case, else "equal"; "ceiling" and "not comparable" are unchanged. The strict comparison (`levelVsKeyStrict`, today's way) is kept and printed beside it in check.json, in check.md ("Against the bar" line 2, the per-pair table with the columns Key best, Against key (range) and Against key (strict), and a line naming the pairs that are equal only because of an unsure row) and in the baseline report. The bar's number 2 is judged on the range rule. Found after seeing the numbers of the 2026-11-30 calibration (pair-09). | 9 |
| AM23 | 2026-11-30 (decided by the owner): UP TO 3 CV LINES PER ANSWER. The AI text (3,636 characters, owner-approved) adds the field `more` (up to 2 extra proofs, each an entry number and a quote); the schema adds `more` as a required array; the check request hash moves from 61d7628d46 to b5a3157cd5. Proof rules (lib/engine/evidenceProof.ts): (a) the main answer is judged as before and, if it fails, the whole answer is thrown away; (b) none: `more` is ignored; (c) for met and partly each extra must name an entry we sent, with a real word, and its quote must be on THAT entry's line; (d) an extra that repeats the main entry or an earlier extra is dropped silently; (e) an extra that fails is dropped and a met becomes partly (a partly stays partly), the reason recorded; (f) only the first 2 extras count, a third makes a met partly; (g) with `more` empty or absent the accepted answer is exactly what it was; (h) an answer that came with extras gains `lines` (main first), `extrasProven`, `extrasDropped` and `extraReasons`. The route (/api/check) adds `more` to an answer only when it has proven extras. Page and eval (EC-10b): the page shows EVERY cited line in order; a row is FOUND when the final verdict is met and ALL cited lines are among the key's lines; a row is a wrong-evidence candidate (1b) when the key says met, the product says met and ANY cited line is not among the key's lines; a single cited line behaves as before. | 4.3, 9 |
| AM24 | 2026-12-01 (decided by the owner): EC-11a, ONE SENTENCE at the end of rule 2 of INSTRUCTIONS_CHECK: "A related thing is not enough: a different tool, system or field is not the one the requirement names." (102 characters and one space). Why: the calibration run 2026-12-01T02-27-22-215Z had one false met, pair-02 R7 (a nice-to-have): the AI answered met from a related, but different, thing on CV line 15; the key says partly (2026-11-30 the same row came out none). NEW PINS: check request hash 5d8239bb78 (was b5a3157cd5), INSTRUCTIONS_CHECK 3,739 characters (was 3,636); fingerprint of the nine pairs with --confirm=all 98324a805f (was 2b95dfd6e1). Unmoved: ad 85357f8fac (3,347), CV 193e02ee3f (1,496), vocabulary e96370fe4c, READING_VERSION "3", bullets 5e3da9fa30. tests/checkPromptHygiene.test.ts needed no edit. |
| AM25 | 2026-12-01 (decided by the owner, D-S1 amendment): AI DECIDES LISTED PIECES TOO (EC-11b, lib/cv/engineView.ts). In an ad sentence that is sent to the check, the check's proven answer also decides every piece the skill list judged none (source AI, with its line, quote and extra lines); a listed piece judged met is never lowered; a sentence with all pieces listed is not sent; the check plan, the request, the request hash and the instructions are unchanged (hash 5d8239bb78 as after EC-11a). The sentence is counted once in the level and in the label ("judged by AI"). Replay with no AI call of the saved runs 2026-11-30T18-51-05-627Z (nine pairs), 2026-12-01T01-17-35-662Z (pair-07) and 2026-12-01T02-27-22-215Z (pairs 01, 02): one row changes, pair-07 R4 (run of 2026-12-01T01-17) missing -> met on line 8 (key met on 8 and 14), pair-07 level Stretch -> Good (equal to its key); no row becomes a false met; every other row and level is unchanged. Test replaced: sentenceReport SP4 (it stated the old rule). |
| AM26 | 2026-12-01 (decided by the owner): EC-12a, RULE 3 OF INSTRUCTIONS_CHECK REPLACED. New text: "3. partly: the lines show part of it: one of several things asked, no sign of the years, level or size the requirement names, or work close to it where no line names the tool, system or subject the requirement asks for (a clear other word for it counts as naming it)." (139 characters longer; the rule 2 sentence of EC-11a stays). Why: the calibration run 2026-12-01T03-07-42-030Z (pairs 01 to 07, request 5d8239bb78) had 2 false met, pair-02 R7 and pair-04 R7 (both nice-to-have, key partly); on 2026-11-30 (old text) both rows agreed with the key, they flipped when the EC-10 text came in, and the EC-11a sentence did not change pair-02 R7. Rule 3 had no place for work close to the thing where no line names it. PINS AT THAT TIME (history, superseded by AM29): check request hash cf7e124a91 (was 5d8239bb78), INSTRUCTIONS_CHECK 3,878 characters (was 3,739); fingerprint of the nine pairs with --confirm=all 92e8b145ef (was 98324a805f). Unmoved: ad 85357f8fac (3,347), CV 193e02ee3f (1,496), vocabulary e96370fe4c, READING_VERSION "3", bullets 5e3da9fa30. checkPromptHygiene needed no edit. |
| AM27 | 2026-12-01 (decided by the owner): EC-13a, THREE MADE-UP LINES ADDED TO THE EXAMPLE of INSTRUCTIONS_CHECK (R6, E7 and the R6 answer: verdict partly, "close work, but no line names the tool"); nothing else in the text changes. Why: the calibration run 2026-12-01T04-49-50-123Z (pairs 01 to 07, request cf7e124a91) still had 2 false met, pair-02 R7 and pair-04 R7 (both nice-to-have, key partly), met in three runs in a row, also after EC-11a and EC-12a. The three example lines are made up (a sixth requirement, a seventh CV entry and its answer "partly"; 42, 91 and 152 characters, 288 with the line breaks). The first wording of the three lines was stopped by the hygiene test (four words overlapped with test material, so nothing was committed); this second wording was approved by the owner on 2026-12-01 and passes the hygiene test (CH2, CH3 and CH4 not edited; CH1 32 -> 38 quoted words and CH5 [5, 6, 5] -> [6, 7, 6] updated by hand count). PINS AT THAT TIME (history, not current): check request hash cf7e124a91 -> 83732cc516, INSTRUCTIONS_CHECK 3,878 -> 4,166; fingerprint of the nine pairs with --confirm=all 92e8b145ef -> d5afd00a1f. Unmoved: ad 85357f8fac (3,347), CV 193e02ee3f (1,496), vocabulary e96370fe4c, READING_VERSION "3", bullets 5e3da9fa30. (taken out again by AM28) |
| AM28 | 2026-12-01 (decided by the owner): EC-13b, THE THREE EXAMPLE LINES OF EC-13a (AM27) TAKEN OUT AGAIN; the check text is the EC-12a text again (lib and tests restored from commit 01b6233). Why: the calibration run 2026-12-01T17-18-30-004Z (pairs 01 to 07, request 83732cc516, 4,166 characters) was worse than the run before it (request cf7e124a91): false met still 2 (pair-02 R7 and pair-04 R7, unchanged); key met found 26 of 30 (it was 30 of 30: pair-01 R2 and R4, pair-02 R6 and pair-07 R4 turned from met to partly); levels equal 5, weaker 2 (pair-01 and pair-07); 34 of 34 answered; 0 thrown away; 0 429; biggest call 4,720 tokens. PINS BACK AT THAT TIME (history, superseded by AM29): check request hash 83732cc516 -> cf7e124a91, INSTRUCTIONS_CHECK 4,166 -> 3,878; fingerprint of the nine pairs with --confirm=all d5afd00a1f -> 92e8b145ef. Unmoved: ad 85357f8fac (3,347), CV 193e02ee3f (1,496), vocabulary e96370fe4c, READING_VERSION "3", bullets 5e3da9fa30. FINDING: three changes in a row (the EC-11a sentence, the EC-12a rule 3, the EC-13a example) did not move pair-02 R7 and pair-04 R7 (both nice-to-have, key partly), so wording alone does not look like the lever; the owner is reading the two rows next and has decided nothing yet about the keys or the bar. |
| AM29 | 2026-12-01 (decided by the owner): EC-14a, ONE WORD IN RULE 2 of INSTRUCTIONS_CHECK: one word: in the first sentence of rule 2 of the check's instructions "reads the cited line or lines" becomes "reads only the cited line or lines" ("only " is 5 characters, inserted once; nothing else changes). The rows pair-02 R7 and pair-04 R7 (both nice-to-have, key partly) were answered met in every saved run since EC-10a and not met in all three saved runs with the old text; the diff of the old and the current instructions (read 2026-12-01) shows the first sentence of rule 2 as the only change to how ONE line is judged (before EC-10a it said "reads only that line"). Pre-check of every saved run (terminal only): pair-02 R7: old hash 61d7628d46, 3 runs, met 0 / partly 0 / none 3; later hashes (b5a3157cd5, 5d8239bb78, cf7e124a91, 83732cc516), 4 runs, met 4 / partly 0 / none 0. pair-04 R7: old hash, 3 runs, met 0 / partly 3 / none 0; later hashes, 3 runs, met 3 / partly 0 / none 0. EC-11a, EC-12a and EC-13a did not move the two rows (EC-13a was taken out again by EC-13b). NEW PINS: check request hash cf7e124a91 -> d8d0785f78, INSTRUCTIONS_CHECK 3,878 -> 3,883; fingerprint of the nine pairs with --confirm=all 92e8b145ef -> b14b634c57. Unmoved: ad 85357f8fac (3,347), CV 193e02ee3f (1,496), vocabulary e96370fe4c, READING_VERSION "3", bullets 5e3da9fa30. HONEST NOTE: the aim is not certain; the old-text runs also differed in other ways (no field "more"). The four rows pair-01 R2 and R4, pair-02 R6 and pair-07 R4 were partly in most old-text runs and met since EC-10a (and again partly in the EC-13a run); they must be watched in the next calibration run. |
| AM30 | 2026-12-01 (decided by the owner): EC-15, LATE CHANGE TO THE PASS BAR AND A FROZEN TEXT. After the calibration run 2026-12-01T18-17-03-843Z (pairs 01 to 07, request d8d0785f78, 3,883 characters; not counted): false met 2 (pair-02 R7 and pair-04 R7, both nice-to-have, key partly; the keys stay unchanged); levels equal 7 of 7 on the range rule (strict: pair-02 stronger only because of its unsure R1); key met found 29 of 30 (lost: pair-02 R6, a nice row that has swung between met and partly); 34 of 34 answered; 0 thrown away; 0 429; biggest call 3,986 tokens; 4 multi-line answers, 3 met (pair-02 R1 unsure, pair-02 R4, pair-07 R4); unsure key rows where the AI said met: pair-02 R1, pair-05 R6, pair-06 R7 (not counted). The EC-14a word "only" did not move the two rows. (1) item 1 of the pass bar is "0 false met on MUST-HAVE rows" (pass/fail); false met on NICE-TO-HAVE rows is counted and printed in every report ("Nice-to-have rows, reported (not pass/fail)", with the pair and requirement ids) but is not pass/fail; unsure key rows are never counted; all other bar items stay exactly as they were. Reason: pair-02 R7 was met in 5 of 5 runs since EC-10a (five wordings of the instructions) and pair-04 R7 in 4 of 4 (four wordings); both said none or partly in all 3 old-text runs; nice rows do not change the level, which counts must-haves only, and the page shows the exact CV quote next to every "met". Decided after 10 saved check runs (none counted; some on fewer pairs) and before any counted run; the keys were not changed. Changes to section 9 (pass bar item 1) and to question 4 of the owner's answers, see there. (2) THE TEXT IS FROZEN: the counted runs use check request d8d0785f78 and INSTRUCTIONS_CHECK 3,883 characters (EC-14a); no edit to the check's instructions, the answer schema, the proof rules or the judging code between the two counted runs unless the owner decides; any such edit restarts the calibration. No pin moved: request d8d0785f78 (3,883), nine-pair fingerprint b14b634c57, ad 85357f8fac (3,347), CV 193e02ee3f (1,496), vocabulary e96370fe4c, READING_VERSION "3", bullets 5e3da9fa30. |
| AM31 | 2026-12-02 (decided by the owner): (a) the key rows pair-02 R1, pair-01 R2 and pair-01 R4 stay unchanged; this closes their open AM17 re-reads. Reason: R1 is unsure and counts nowhere in the bar; pair-01 R2 and R4 agree with the AI again; any key change would force a new baseline. (b) Pair-08 is diagnosed by reading the real error on the local page first (the owner's own call, 2026-12-02: the provider answered 400 "Failed to validate JSON", our route wrapped it as 502), not by a Claude Code stage. Next: the half test, then EC-7, a fresh baseline of all ten pairs, one calibration run, two counted runs. No pin moved. |
| AM32 | 2026-12-03 (decided by the owner): EC-7, READ A LONG CV IN PARTS so no skill line is lost silently. Built as in section 10, EC-7. No pin moved: the CV request 193e02ee3f, READING_VERSION "3", ad 85357f8fac, check d8d0785f78, vocabulary e96370fe4c and the privacy texts are unchanged; a one-part CV sends the same request as before. Why: The half test (2026-12-02/03, the owner's own calls on the local page, invented pair-08): the whole CV gives the provider's 400 "Failed to validate JSON"; cv.txt lines 1 to 61 read with 22 items; lines 62 to 108 read with exactly 40 items (28 from the first list line, line 55 of the whole CV's numbering; 12 from the second, line 57; none from the next three list lines, 59, 61 and 63). There is no limit of 40 in our code. The reader stopped on its own with valid JSON and nothing of ours noticed. The cause of the early stop is unknown. | 4.1, 5, 10 (EC-7) |
| AM33 | 2026-12-03 (decided by the owner): EC-7c. THE SKILL CAP GOES FROM 60 TO 150; this replaces the 2026-11-25 "keep 60". With it: grant-style lines and cap-cut lines are no longer named as lines with no skill; at most 10 parts; listed one- and two-letter skills (R, C, Go) can be kept; pair-08 is 6 parts, the other nine pairs one. Why: The owner's page test of pair-08's whole CV (2026-12-03, invented pair): 7 parts, 7 calls all OK, about 3 minutes, no 429. The readers returned 126 items: 60 kept, 56 cut by the cap of 60, 7 repeats, 3 removed (R: its quote had no real word; two names too long). The cap cut the whole software-tools line (CV line 59) and everything after it. No pin moved. | 4.1, 5, 10 (EC-7) |
| AM34 | 2026-12-03 (decided by the owner): CR-2, BOTH COUNTED RUNS USE --confirm=all (every proposed skill ticked), the same on both runs; check fingerprint c0f9620f98. Reason: it is the mode the calibration 2026-12-03T03-18-54-923Z ran and passed in; it is the harder test for false "met" because less well evidenced skills are included; --confirm=named (fingerprint 407367ec0b, the page's default) was never calibrated here. The owner chose it after the calibration result and before any counted run. Note (seen with --fingerprint on 2026-12-03): for pairs 01 to 08 the two modes show the same prompt hash and plan size, so the difference is in which proposed skills the profile holds. No pin moved. | 9, 10 |
| AM35 | 2026-12-03 (decided by the owner): CR-2, THE DAY PLAN OF AM19 (four separate days) IS REPLACED (the owner's words: "i want it done asap"). The baseline (2026-12-03T00-47-19-863Z) and the calibration (2026-12-03T03-18-54-923Z) both ran on 2026-12-03. Counted run 1 runs on 2026-12-03 after the commit of this entry; counted run 2 runs on a LATER calendar day, 2026-12-04 or later, never between 00:00 and 01:00 Berlin time (still the previous day in UTC); each run needs the owner's own go. The code checks no date: the day rule is kept by hand. Risks accepted: the daily Groq allowance (200,000 tokens, its size and reset time unverified; used before run 1: 106,335, that is 72,759 for the baseline and 33,576 for the calibration; a run needs about 33,600, the tool's worst-case estimate 44,398) and a short gap between the runs. The case study must state the real dates and times of both runs. | 5, 9, 10 |
| AM36 | 2026-12-03 (recorded): CR-2, THE CALIBRATION RESULT, run 2026-12-03T03-18-54-923Z (all ten pairs, --confirm=all, request d8d0785f78, 3,883 characters, fingerprint c0f9620f98, baseline 2026-12-03T00-47-19-863Z): BAR MET (NOT COUNTED). False met on must-have rows 0. Levels by the range rule (AM22): stronger 0, equal 9, weaker 1. Strictly: stronger 1 (pair-01: key Stretch, shown Good), equal 8, weaker 1. Answered 46 of 46. Key met found 42 of 44 (not found: pair-02 R6 and one holdout row, count 1). 429: none. Biggest call 6,603 tokens (the bar is 7,000: margin 397 tokens; answers vary, and a call over 7,000 fails that run; accepted, the text is frozen). Thrown away 0 of 46. Nice-to-have false met 1 (pair-02 R7: key partly, the check said met citing line 15; reported, not pass/fail). Answers resting on more than one line: 2, both met (pair-02 R4 lines 8 and 11; pair-07 R4 lines 8 and 14). Tokens: 33,576 in 10 calls. | 9 |
| AM37 | 2026-12-03 (decided by the owner): CR-2, COUNTED-RUN POLICY, restated: at most two counted attempts, so both runs must pass. If run 1 misses any bar item: STOP, no automatic retry, the owner decides. The text stays frozen (AM30). Between the two runs: no new baseline, no commit under fixtures/every-cv and no change to the check. | 9, 10 |
| AM38 | 2026-12-03 (recorded): CR-3, COUNTED RUN 1, run 2026-12-03T06-40-58-037Z (saved 07:40 Berlin time; all ten pairs, --confirm=all, request d8d0785f78, 3,883 characters, fingerprint c0f9620f98, baseline 2026-12-03T00-47-19-863Z, key commit 5099bad, git HEAD 7c51ccb): BAR MET. 1 false met on must-have rows 0 (pass); 2 levels by the range rule stronger 0, equal 8, weaker 1, ceiling 1, not comparable 0 (pass, exactly the minimum of 8 equal); strictly stronger 1 (pair-01: key Stretch, shown Good), equal 7, weaker 1, ceiling 1 (pair-02); 3 answered 45 of 46 (pass); 4 key met found 41 of 44 (pass; not found: pair-02 R4, thrown away, could not judge; pair-02 R6; one holdout row, count 1); 5 429 seen 0 (pass); 6 biggest call 6,684 of 7,000 tokens (pass; pair-08); 7 thrown away 1 of 46 (pass; pair-02 R4). Nice-to-have false met 2 (pair-02 R7 citing line 15; pair-04 R7 citing line 13; reported, not pass/fail). Answers resting on more than one line: 7, of which 6 met (pair-07 R4; pair-08 R2, R5, R6, R7, R8; not met: pair-04 R1, an unsure row). 33,240 tokens (20,860 in, 12,380 out) in 10 calls. TWO IN A ROW: no (no earlier counted run). state.json: fingerprint c0f9620f98, met true, complete true. | 9 |
| AM39 | 2026-12-04 (recorded): EC-close, COUNTED RUN 2, run 2026-12-04T00-53-07-435Z (typed by the owner; saved 01:53 Berlin time; all ten pairs, --confirm=all, request d8d0785f78, 3,883 characters, fingerprint c0f9620f98, baseline 2026-12-03T00-47-19-863Z, key commit 5099bad, git HEAD 48fdce9): BAR MET. 1 false met on must-have rows 0 (pass); 2 levels by the range rule stronger 0, equal 9, weaker 1 (a holdout pair, count 1), ceiling 0, not comparable 0 (pass); strictly stronger 1 (pair-01: key Stretch, shown Good), equal 8, weaker 1, ceiling 0; 3 answered 46 of 46 (pass); 4 key met found 41 of 44 (pass; not found: pair-02 R6 and holdout rows, count 2); 5 429 seen 0 (pass); 6 biggest call 5,916 of 7,000 tokens (pass; pair-08); 7 thrown away 0 of 46 (pass). Nice-to-have false met 1 (pair-02 R7 citing line 15; reported, not pass/fail). Answers resting on more than one line: 3, of which 2 met (pair-02 R4; pair-07 R4; not met: pair-04 R1, an unsure row). Unsure key rows where the AI said met (not counted): pair-01 R1, pair-05 R6, pair-06 R7. 33,294 tokens (20,860 in, 12,434 out) in 10 calls. TWO IN A ROW: yes. state.json: fingerprint c0f9620f98, met true, complete true. BOTH COUNTED RUNS (AM38 saved 2026-12-03 07:40 Berlin time, this one saved 2026-12-04 01:53 Berlin time) MET THE BAR WITH THE SAME FINGERPRINT: THE EVERY-CV GOAL IS DONE. | 9 |

Chain note: `lib/ai/errors.ts`: EC-3a added the subject check (`ReadSubject`, the log tag, a 500 message); `step-8.3` edits the same file for its own subject; keep both when merging.

Note: `toViewAnswers` (route answer positions to `engineView`'s `ViewAnswer`) is built in EC-4, where the page's lists are known.

## DRAFT wording awaiting the owner's approval

**Waiting now: the CR-38 instruction text of the interview pack, for the reviewer to read before the eval run; and the owner's final look at the CR-36 words.** CR-38 (2026-12-05): the one new sentence a person can read, the dropped reason "praise the CV line does not show", is the reviewer's. CR-37 (2026-12-05): the reviewer approved every CR-36 sentence and the business case. CR-36 (2026-12-05): the reviewer approved CR-35's case study text. CR-35 (2026-12-05): the reviewer approved the CR-32 words, with two changes. CR-34 (2026-12-05): the reviewer approved the two CR-33 sentences. CR-32 (2026-12-05): the reviewer approved every CR-31 sentence (docs/CR-31-CHANGED-SENTENCES.md). CR-26 (2026-12-05): the owner approved `BULLET_CUT_START_REASON` (CR-23). CR-25 (2026-12-05): the owner approved `README.md` and `docs/CASE-STUDY.md`. CR-17 (2026-12-05): the owner approved `PRIVACY_DESCRIPTION` (CR-16). CR-13 (2026-12-04): the owner approved every piece on the "From CR-12" list below, as written. CR-11: EVERY other piece listed below (step 9.3 notices and tick messages, `app/deleteAll.ts`, EC-1, EC-2, EC-3b, EC-4a, EC-7c, EC-7, EC-8a, EC-9 and CR-9) is APPROVED by the owner on 2026-12-04, with 4 fixes:
1. `CONTACT_REFUSAL` and its copy `CHECK_CONTACT`: now say to take the detail out of the CV text, press 'Send for reading' again, then run the check.
2. `CHECK_NOT_CHECKED`: now says the requirements are left out of this check (no past tense).
3. `levelCountLine`: now also says how many of a level's ads are "At best", when there is at least one.
4. `SEND_JSON`: the example entry is named "CV line 1", not "skill name".

Decisions on the open notes: EC-8 (a) the info line keeps "Long lines are cut short" (no change). EC-8 (b) `INSTRUCTIONS_CHECK` is not changed (today's pin d8d0785f78 stays; the note below names 61d7628d46, the pin of that time). EC-4b (i) and (ii) are fixed by fixes 1 and 2. EC-4b (iii) stays a known limit. The CR-9 "At best" note is fixed by fix 3.

From CR-36 (2026-12-05): APPROVED (2026-12-05) by the reviewer (CR-37), with one change to `CLAIM_C20`, so no longer DRAFT; the owner's final look follows after the merge. Texts: docs/CR-36-CHANGED-SENTENCES.md.
- `lib/shell/boardWording.ts` (the whole file), `lib/demo/applications.ts`, `lib/demo/messages.ts`: `DEMO_BOARD_NOTE`, `DEMO_BOARD_BACK`.
- `lib/privacy/messages.ts`, PRIVACY: `CLAIM_C20` and `CLAIM_C21` (new).
- `lib/shell/launchWording.ts`: `BUNDLE_NOTE` and `PLAN_BUNDLE_ITEMS` (two planned items added). `app/SavedControls.tsx`: the question of "Delete everything saved on this device".
- `docs/BUSINESS-CASE.md`, and the changed parts of `README.md` and `docs/CASE-STUDY.md`.

From CR-35 (2026-12-05): APPROVED (2026-12-05) by the reviewer (CR-36), so no longer DRAFT:
- `docs/CASE-STUDY.md`: the part "The Interview pack: failed first, passed second" under "Honest mistakes", and the Interview pack line under "What is left, and known limits".

From CR-33 (2026-12-05): APPROVED (2026-12-05) by the reviewer (CR-34), so no longer DRAFT. Texts: docs/CR-32-CHANGED-SENTENCES.md section 4.
- `lib/shell/packWording.ts`: `PACK_NO_OUTLINE`, and the words of the reason `unknown-requirement` in `PACK_REASON_WORDS`. (The words of `wrong-language`, `points-for-missing` and `over-count` are the reviewer's.)

From CR-32 (2026-12-05): APPROVED (2026-12-05) by the reviewer (CR-35), with the two changes named in docs/CR-32-CHANGED-SENTENCES.md section 3, so no longer DRAFT:
- `lib/shell/packWording.ts`: every constant and function except `PACK_BUTTON`, `PACK_SHORT` and `DEMO_PACK_NONE` (approved in the plan).
- `lib/demo/messages.ts`: `DEMO_PREPARED_WITH_PACKS` (shown only once the demo holds a prepared pack).
- `lib/ai/errors.ts`: the sentence for an unexpected error while making the interview pack, built in `toReadError`.

From CR-31 (2026-12-05): APPROVED (2026-12-05) by the reviewer (recorded in CR-32), so no longer DRAFT:
- `lib/shell/launchWording.ts`: every constant and function in the file at the end of CR-31.

From CR-32 (2026-12-05): APPROVED (2026-12-05) by the reviewer as written in docs/PLAN-INTERVIEW-PACK.md, so not DRAFT:
- `lib/privacy/messages.ts`, PRIVACY: `CV_TICK` (changed), `CLAIM_C19` and `PACK_TICK_NEEDED` (new), `CLAIM_C3B`, `CLAIM_C15` and `CLAIM_C16` (changed: they also name the interview pack).
- `lib/shell/packWording.ts`: `PACK_BUTTON`, `PACK_SHORT`, `DEMO_PACK_NONE`. `lib/shell/launchWording.ts`: "Interview pack" on the plans page.

From CR-12 (2026-12-04, step 8.3 brought in as step-cv-bullets): APPROVED (2026-12-04), as written. The three privacy pieces and the tick message were written in CR-12:
- `lib/privacy/messages.ts`, PRIVACY: `CLAIM_C13` (new; /privacy, under "What leaves your browser, and when").
- `lib/privacy/messages.ts`, PRIVACY: `CLAIM_C3B` (changed: it now also names the CV bullets; /privacy, under "What is stored, and where").
- `lib/privacy/messages.ts`, PRIVACY: `CLAIM_C16` (changed: it now also names writing CV bullets; /privacy, under "What is stored, and where").
- `lib/privacy/messages.ts`: `BULLETS_TICK_NEEDED` (new; the bullets block, after a press with the tick box unticked, app/BulletsView.tsx).

Step 8.3's own sentences, which reach this product for the first time and were never on this list, APPROVED (2026-12-04) (the owner decided the texts of `bulletsNotice`, `BULLETS_INTRO`, `droppedLine` and `BULLETS_NONE_PASSED` on 2026-11-18, docs/PLAN-8.3.md 0.2):
- `lib/saved/messages.ts`, the bullets block under the report (app/BulletsView.tsx): `BULLETS_BUTTON_OPEN`, `BULLETS_BUTTON_WAITING`, `BULLETS_BUTTON_CLOSE`, `bulletsNotice`, `BULLETS_TITLE`, `BULLETS_INTRO`, `sourceLine`, `sourceLineOnly`, `droppedLine`, `BULLETS_NONE_PASSED`, `BULLETS_NOTHING_TO_WRITE`, `BULLETS_COPY`, `BULLETS_TIMEOUT_LINE`, `COULD_NOT_REACH_LINE` and `serverErrorLine` (copies of the page's own lines), `BULLETS_FAILED_LINE`.
- `lib/ai/errors.ts`: the sentence for an unexpected error while writing the bullets, inline in `toReadError` (shown in the bullets block).
- `app/api/bullets/route.ts`: the "Send JSON like" sentence of a refused request (the page never sends such a request).
- `lib/schemas/bullets.ts`: the refusal sentences of a request with wrong fields or limits (the page never sends such a request).

From CR-16 (2026-12-04): APPROVED (2026-12-05) by the owner in chat (CR-17), so no longer DRAFT:
- `lib/privacy/messages.ts`, PRIVACY: `PRIVACY_DESCRIPTION` (changed: the description of /privacy no longer names open facts).

From CR-16 (2026-12-04): APPROVED (2026-12-04) by the owner in chat, so not DRAFT:
- `lib/privacy/facts.ts`, PRIVACY: the words, sources and dates of U3b and U4c (now confirmed, observed).

From CR-24 (2026-12-05): APPROVED (2026-12-05) by the owner in chat (CR-25), so no longer DRAFT:
- `README.md` (cut to one screen; the changed sentences are listed in docs/CR-24-CHANGED-SENTENCES.md; CR-25 put the fit report picture back). `docs/CASE-STUDY.md` (rewritten; CR-25 reworded the target in one row of its numbers).

From CR-23 (2026-12-05): APPROVED (2026-12-05) by the owner in chat (CR-26), so no longer DRAFT:
- `lib/saved/messages.ts`: `BULLET_CUT_START_REASON` (new; the reason of the check `cut-start` in words; no page shows it, the demo run's output prints it).

From CR-22 (2026-12-05): APPROVED (2026-12-05) by the owner in chat (CR-23), so no longer DRAFT:
- `lib/demo/messages.ts`: `DEMO_BULLETS_LABEL` (new; the label over the prepared bullets of an ad in the demo).
- `lib/demo/messages.ts`: `DEMO_NO_PREPARED_BULLETS` (new; an ad of the demo that has pairs and no prepared bullet).
- `lib/demo/messages.ts`: `DEMO_PREPARED` (changed: it now also names the CV bullets).
- `README.md`: the line of the demo link (changed). The rest of README.md was approved later (CR-25).

From CR-13 (2026-12-04): APPROVED (2026-12-05) by the owner in chat (CR-25), as they stood then, so no longer DRAFT:
- `README.md` (the whole file, rewritten for the portfolio, with the three pictures in docs/img/) and `docs/CASE-STUDY.md`.

From CR-13 (2026-12-04): APPROVED (2026-12-04) by the owner in chat, so not DRAFT:
- `lib/privacy/facts.ts`, PRIVACY: the words, sources and dates of facts U1, U3, U4b, U5 and U6 (confirmed) and the words of U3b (new, not confirmed).
- `lib/privacy/messages.ts`, PRIVACY: `NOT_CONFIRMED_POINTER` (changed: singular, one open fact; shown only under "Who processes your text").

From CR-14 (2026-12-04): APPROVED (2026-12-04) by the owner in chat, so not DRAFT:
- `lib/privacy/facts.ts`, PRIVACY: the words of U4c (new, not confirmed); U4b is now shown as observed, its words unchanged.
- `lib/privacy/messages.ts`, PRIVACY: `NOT_CONFIRMED_POINTER` (back to the plural sentence approved before CR-13).

A new or changed sentence is DRAFT again until the owner approves it, and is added to this list. Only the file and the name of each piece of wording are listed (no text is copied here, so this list cannot drift from the code). `WORDING_APPROVED_ON` is 2026-12-04 and is the date of the /privacy page's approval.

APPROVED by the owner on 2026-12-04 with the /privacy page (CR-10), so no longer DRAFT: every word of `lib/privacy/messages.ts` and `lib/privacy/facts.ts` that /privacy shows, among them `CLAIM_C3B`, `CLAIM_C4`, `CLAIM_C16`, `CLAIM_C17` and `PROCESSORS_INTRO`.

From step 9.3, the words /privacy does not show (APPROVED 2026-12-04, CR-11; where each one shows):
- `lib/privacy/messages.ts`: `CV_INFO_LINE` (the notice above "Send for reading", app/CvBox.tsx), `CV_TICK` (the words of the tick box, app/CvBox.tsx), `CV_TICK_NEEDED` (beside the CV button when the box is not ticked, app/CvBox.tsx), `AD_INFO_LINE` (the notice above "Read this ad", app/page.tsx), `LINK_PRIVACY_NOTICE` (the link in the three notices: app/CvBox.tsx, app/page.tsx, app/CheckBox.tsx).
- `app/deleteAll.ts`: `DELETE_ALL_DONE`, `TAB_ONLY_CONFIRM`, `TAB_ONLY_DONE` (the "delete everything" control on the first screen, app/SavedControls.tsx).

From EC-1:
- `lib/engine/evidenceText.ts`: `AI_BLOCK_TITLE`, `INFERRED_NOTE`, `aiCountsSentence`, `aiRowText`, `thrownAwayLine`.
- `app/skillsOnly.ts`: `fitLabelText` (the label forms: "At best", "N must-have(s) judged by AI", "N must-have(s) not judged"), and `NO_REQUIREMENTS_SENTENCE`, `noMustHaveJudgeableSentence` as they were before (not new).

From EC-2:
- `lib/cv/capMessage.ts`: `capMessage` (the 60-skill message).
- `lib/saved/messages.ts`: `OLD_PROFILE_NOTE`.
- `lib/cv/confirmWording.ts`: `UNLISTED_TAG` (the skill row tag), `keptLineText` (the confirm-box text).

From EC-3b:
- `app/api/check/route.ts`: `CONTACT_REFUSAL`, `SEND_JSON`, `WRONG_FIELDS` (the sentences a person can read when a check request is refused).
- `lib/ai/errors.ts`: the sentence for an unexpected error of the check ("Something went wrong while checking your CV lines against the ad. Please try again."), inline in `toReadError`.
- `lib/privacy/messages.ts`: `CHECK_INFO_LINE` (the notice above the check button, app/CheckBox.tsx), `CHECK_TICK_NEEDED` (beside the check button when the box is not ticked, app/CheckBox.tsx).

From EC-4a:
- `lib/cv/checkWording.ts`: `CHECK_BUTTON`, `CHECK_RUNNING`, `CHECK_DONE`, `CHECK_NOT_CHECKED`, `CHECK_NO_ENTRIES`, `CHECK_STALE`, `CHECK_CONTACT` (a copy of `CONTACT_REFUSAL`), `CHECK_UNREACHABLE` and `CHECK_SERVER_ERROR` (copies of the CvBox sentences), `CHECK_BAD_ANSWER`.

From EC-7c:
- `lib/cv/partMessages.ts`: `tooManyPartsMessage` (a CV that would need more than 10 parts; nothing is sent).

From EC-7 (a long CV read in parts):
- `lib/cv/partMessages.ts`: `partProgress` (while reading), `notReadMessage` (lines that were not read), `uncitedIntro` and `UNCITED_HOW` (under the confirm box). `UNCITED_HOW` says a second reading of the same text "normally" gives the same result, because the AI service does not promise it.

From EC-8a (the check reads the CV's own lines):
- `lib/privacy/messages.ts`: `CHECK_INFO_LINE` and `CLAIM_C17` (changed: they now say the check sends the lines of the person's CV, each with its line number, the same text that was sent when the CV was read; the cap is 120 CV lines).
- `lib/cv/checkWording.ts`: `CHECK_NO_ENTRIES` (changed: "There is no CV line to check the rest against.").
- `app/api/check/route.ts`: `WRONG_FIELDS` (changed: 1 to 120 CV entries, was 60). `SEND_JSON` still said "skill name" in its example (fixed by CR-11, fix 4).
- `lib/engine/evalEveryCvCheckReport.ts` (eval report only, not shown to a person): "no CV line to send", "the cap dropped N CV line(s)".
- `INSTRUCTIONS_CHECK` is NOT changed (it never calls an entry a skill: it says "a name and the one CV line it was found on"); the check pin 61d7628d46 and the length 2,665 stay.

From EC-8 (two notes, decided at CR-11, see the top of this list):
- (a) `CHECK_INFO_LINE` and `CLAIM_C17` say the CV lines are "the same text that was sent when your CV was read", but the AI sees each line cut to 240 characters (`CHECK_MAX_LINE_CHARS`), while the page sends up to 1,000. Decide: say "cut after 240 characters" in both (C17 already says it; the info line only says "Long lines are cut short"), or raise the cut.
- (b) `INSTRUCTIONS_CHECK` line 16 says "each with a name and the one CV line it was found on". With CV lines as entries that reads slightly off; changing it moves the check pin 61d7628d46, so it waits for a decision.

From EC-4b (no new sentence; notes, decided at CR-11, see the top of this list):
- (i) `CHECK_CONTACT` says "Take it out", but a CV line cannot be edited on the confirm screen: decide the wording at approval (for example: untick the skill that has the line, or take the contact detail out of the CV and read it again). D1 pins the copy, so the route's `CONTACT_REFUSAL` and `CHECK_CONTACT` change together.
- (ii) `CHECK_NOT_CHECKED` is shown before the click too and reads as past tense: decide at approval.
- (iii) Known limit: a check always takes the first 30 open requirements (musts first); a second click sends the same 30; the rest stay "not judged".

From ST-8 and ST-8b (the page shell): APPROVED by the owner in chat on 2026-12-04, so no longer DRAFT (the whole privacy page was approved later the same day, CR-10):
- `lib/shell/wording.ts`: `TOP_DEMO` (the top bar's demo link), `STEP_CV`, `STEP_PROFILE`, `STEP_AD`, `STEP_REPORT` (the progress strip), `THEME_LIGHT`, `THEME_DARK`, `THEME_SYSTEM` (the theme buttons). The top bar also shows the product name and `LINK_PRIVACY` again.
- `lib/privacy/messages.ts`: `CLAIM_C18` (the Light/Dark choice kept in this browser).
- ST-8b: `lib/shell/wording.ts`: `THEME_NAME` ("Colour theme", the spoken name of the one theme control below 480px) and `THEME_REMOVED_TOO` ("A saved Light or Dark choice is removed too.", said after the "delete everything" question and after `DELETE_ALL_DONE` and `TAB_ONLY_DONE`; those sentences and `TAB_ONLY_CONFIRM` are unchanged). `CLAIM_C9` still does not name the choice.
- Note for the approval: `DELETE_ALL_DONE`, `TAB_ONLY_CONFIRM` and `TAB_ONLY_DONE` (app/deleteAll.ts) do not name the Light/Dark choice, which that button now removes too (`CLAIM_C18` says so); and `CLAIM_C9` does not name it either. No sentence was changed.
- Noted before the privacy-page approval (CR-10 approved the page as shown): `CLAIM_C9` does not name the Light/Dark choice. (The delete question and its two answers are covered since ST-8b by `THEME_REMOVED_TOO`.)

From CR-9 (the dated timeline, the roadmap report and the analytics, brought in from step-7.3, 8.1 and 8.2):
- `lib/saved/messages.ts` (timeline): `TIMELINE_HEADER`, `TIMELINE_FRAMING`, `TIMELINE_NONE`.
- `lib/engine/explain.ts`: `explainTimelineEntry` (the "By <date> (...)" lines, until now only in the command-line report).
- `lib/saved/messages.ts` (report): `REPORT_BUTTON_OPEN`, `REPORT_BUTTON_CLOSE`, `REPORT_TITLE`, `reportBasisLine`, `reportAskedLine`, `REPORT_FOOTNOTE`, `REPORT_COPY`, `REPORT_COPIED`, `REPORT_COPY_FAILED`, `REPORT_FAILED_LINE`.
- `lib/saved/messages.ts` (analytics): `ANALYTICS_BUTTON_OPEN`, `ANALYTICS_BUTTON_CLOSE`, `ANALYTICS_TITLE`, `LEVELS_TITLE`, `LEVELS_NOTE`, `levelCountLine`, `NO_LEVEL_NAME`, `NO_LEVEL_NOTE`, `askedTitle`, `ON_PROFILE_NOTE`, `NOT_ON_PROFILE_NOTE`, `moreSkillsLine`, `yoursTitle`, `yoursNoneLine`, `ANALYTICS_FAILED_LINE`.
- Note before the approval (the first half is fixed by CR-11, fix 3): the analytics level counts dropped "At best" (an "At best Strong" ad counts under "Strong"), while `LEVELS_NOTE` says these are the levels shown on the saved ads. The report, like the box, still counts an ad sentence read as several pieces piece by piece. (Since CR-21, 2026-12-05, both count it once: docs/PLAN-EC-11c.md.)

Known limits of the check eval (EC-5):
- The eval runs the route in this process, so it measures the model's time plus our code, not Vercel's network or time limit; one real click on the deployed site is timed later.
- The caps of 30 requirements and 120 entries (EC-8a: the entries are CV lines) drop the rest; the report shows, for each pair, how many entries the cap dropped and how many open requirements stay not judged.
- (D-R2, fixed in EC-8b) A profile with ONLY unlisted skills used to be shown as "No level (no skills on your profile)" whatever the check answered (`app/fitReport.ts` counted only the profile's own listed skills). Now a must-have judged by the same-name match or by an accepted answer counts as having skills; a profile with no skills and nothing judged by those two is unchanged.

Note: EC-6 (storing answers) must change C4 and C17 (the "not saved" sentence) in the same commit.

Note: The check call's latency is unmeasured and no route sets `maxDuration`; EC-5 records the elapsed time per call; set `maxDuration` only if the numbers need it.

Notes from EC-9 (approved with CR-11): a sentence read as several requirements is ONE row; its label joins the pieces' skill names with " or " (an "or" sentence) or " and " (any other); the evidence of the pieces that count is written one after the other, separated by " | " (a met "or" sentence shows only the piece that is met; the pieces answered by the check share ONE answer text); the counts sentence names, for an "all" sentence, only the pieces that are not met ("One must-have is missing: Excel and Python"). No other new sentence was added.
