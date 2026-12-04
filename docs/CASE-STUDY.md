# Career Co-pilot: case study (DRAFT)

DRAFT, not approved. Written 2026-12-04 from the repository's own records only. Square brackets name where a number comes from: HANDOFF, SPRINT, DECISIONS (by date), AMn = an amendment row in docs/PLAN-EVERY-CV.md, LOG = docs/LEARNING-LOG.md.

## In short

Career Co-pilot lets a person add a CV, confirm their skills, paste a job ad and see where they stand, requirement by requirement. I am a product management student, not a coder: I directed, an AI coding assistant (Claude Code) built, and a separate reviewer chat checked its reports [CLAUDE.md; docs/REVIEWER-BRIEF.md]. The budget was €0: free tiers only [CLAUDE.md rule 7].

The latest piece of work, "works on every CV", met its pass bar in two counted runs on 2026-12-03 and 2026-12-04 [AM38, AM39]. That bar had been changed late. Under the rules as first accepted, neither run would have passed. Both facts are explained below.

## The problem

- A person reading a job ad wants to know what they meet, what they are missing and what to learn next. A chat window can give an opinion; it does not give the same answer twice, and it can invent experience.
- The first version could only judge skills that were on a hand-made skill list. For a CV in a field the list did not cover, most must-haves came out as "could not judge", and the level said little. In an invented example, the page could read "Strong" while two of six must-haves were unknown [docs/PLAN-EVERY-CV.md section 2].

## The rule: the AI reads and writes, plain code decides and counts

- The AI turns an ad or a CV into structured data. Fit levels, gaps and counts come from rules in code, so the same input gives the same answer and every answer can be tested [DECISIONS 2026-11-13].
- Every "met" cites a CV line. "Not stated" beats a guess. The screen shows counts, never invented percentages [CLAUDE.md rules 2, 3 and 6].
- Code checks the AI's quotes: a requirement whose quote is not in the ad is dropped [DECISIONS 2026-11-14].
- Known limit, recorded early: a quote check does not stop every planted instruction. In a made-up test ad, a planted company name would pass the check, because the word really is in the ad [LOG 1.5; DECISIONS 2026-11-14].

## Before "every CV": what worked and what did not

| Step | Result | Source |
|---|---|---|
| Reading job ads (3.3) | **Target not met.** 75 and 76 of 100 must-haves found against a target of 94, with 9 and 13 invented. Three prompt changes each fixed their own target and lost items elsewhere, so the step closed on the original prompt. | SPRINT 3.3; DECISIONS 2026-11-15 |
| Reading CVs (4.2) | Check met: in two counted runs invented 0 and every skill tied to a line. Found 25 and 23 of 42 (recorded, no target). | SPRINT 4.2; HANDOFF (g) |
| Matching skill names (5.2) | Pass on a fresh set of 62 names: 2 wrong where the limit was 2, so no margin. The new close-spelling stage supplied only 1 of the 25 right matches on skills; exact matching supplied 24. | DECISIONS 2026-11-16 |
| First live check after that | An invented ad showed a personal trait counted as a missing must-have. Left open on purpose rather than patched one phrase at a time. | DECISIONS 2026-11-16 |

## "Works on every CV"

### The design

The person's confirmed CV lines are kept. For ad requirements the skill list cannot judge, one extra AI call, made only on a click, is asked which CV line shows each one. Code then checks that the quoted words really are on that line. A "partly" counts as not met. If must-haves remain unjudged, the label says "At best", because an unjudged must-have can only lower the level [docs/PLAN-EVERY-CV.md section 4; DECISIONS 2026-11-25].

An early lesson changed the design: a check that sees only the skills a reader already found can never find more than the reader found. Giving it the person's own CV lines is what lifted the rows [LOG EC-8; DECISIONS 2026-11-26].

### How it was measured

- Ten invented CV and ad pairs. The AI assistant wrote the material; I wrote the expected answer for every requirement before any run [docs/PLAN-EVERY-CV.md section 9].
- Two languages, English and German, including cross-language pairs. Two pairs were held back and are reported as counts only.
- The pass bar was accepted on 2026-11-25, before the first run [docs/PLAN-EVERY-CV.md section 12, question 4].

### The runs before the counted ones (all "not counted")

| Run (folder date, UTC) | Pairs | False "met" | Rows the key calls met that were found | Source |
|---|---|---|---|---|
| 2026-11-26 16:44, the first one | not recorded here | 0 | not recorded as a count; 11 such rows came back "partly" or "none" | docs/PLAN-EVERY-CV.md, 2026-11-26 block |
| 2026-11-26, two later runs added together | nine | 0 | 32 of 38 | docs/PLAN-EVERY-CV.md, 2026-11-26 block |
| 2026-11-30 | nine | 0 | 33 of 38 | HANDOFF |
| 2026-12-01 01:17 | one | 0 | 5 of 6 | HANDOFF |
| 2026-12-01 02:27 | two | 1 | 8 of 8 | HANDOFF |
| 2026-12-01 03:07 | seven | 2 | 29 of 30 | HANDOFF |
| 2026-12-01 04:49 | seven | 2 | 30 of 30 | HANDOFF |
| 2026-12-01 17:18 | seven | 2 | 26 of 30 | HANDOFF |
| 2026-12-01 18:17 | seven | 2 (both nice-to-have) | 29 of 30 | HANDOFF; AM30 |
| 2026-12-03 03:18 | ten | 1 (nice-to-have; 0 on must-haves) | 42 of 44 | AM36 |

The sets differ in size and some rules changed between rows, so the rows are a history, not a trend line.

### The two counted runs

Run 1 was saved on 2026-12-03 at 07:40 Berlin time. Run 2, typed by me, was saved on 2026-12-04 at 01:53 Berlin time. Both used all ten pairs, every proposed skill ticked, and the same fingerprint, c0f9620f98 [AM38, AM39].

| Bar item | Run 1 | Run 2 | Bar |
|---|---|---|---|
| 1. False "met" on must-have rows | 0 | 0 | 0 |
| 2. Levels against my key (stronger / equal / weaker / ceiling) | 0 / 8 / 1 / 1 | 0 / 9 / 1 / 0 | none stronger, at least 8 of 10 equal |
| 3. Requirements answered | 45 of 46 | 46 of 46 | at least 90% |
| 4. Rows the key calls met, found | 41 of 44 | 41 of 44 | at least 80% |
| 5. "Too many requests" errors | 0 | 0 | none |
| 6. Biggest call, in tokens | 6,684 | 5,916 | at most 7,000 |
| 7. Answers thrown away by the quote check | 1 of 46 | 0 of 46 | at most 10% |
| Not pass/fail: false "met" on nice-to-have rows | 2 | 1 | reported |
| Tokens used (10 calls each) | 33,240 | 33,294 | |

"Ceiling" means a must-have stayed unjudged, so the page said "At best"; it counts as neither equal nor stronger [AM18]. Run 1 passed item 2 with exactly the minimum.

## The late change to the pass bar, said openly

- **As first accepted:** no false "met" on **any** row [docs/PLAN-EVERY-CV.md section 9].
- **Changed on 2026-12-01 (AM30):** no false "met" on **must-have** rows. False "met" on nice-to-have rows is printed in every report but no longer passes or fails.
- **When:** after 10 saved check runs, none of them counted, and before the first counted run. My answer keys were not changed.
- **Why:** two nice-to-have rows (pair-02 R7 and pair-04 R7) came out "met" in every run since a new version of the check's text (5 of 5 and 4 of 4), while my key says "partly". They were not "met" in the 3 runs with the old text. Later wording changes did not move them (pair-02 R7 stayed "met" under five wordings, pair-04 R7 under four). Nice-to-haves never change the level, and the page shows the quoted CV line next to every "met" [AM30; DECISIONS 2026-12-01].
- **What it means:** counted run 1 had 2 such rows and run 2 had 1. **Under the original item 1, both counted runs would have failed.**

A second rule also changed after numbers had been seen. On 2026-11-30 I adopted a "range rule" for rows I had marked unsure in my own key: the product's level counts as equal if it falls between the strictest and the most generous reading of those rows [AM22; DECISIONS 2026-11-30]. The reports still print the strict comparison. By the strict numbers, run 1 had 1 level stronger than the key and 7 equal, and run 2 had 1 stronger and 8 equal (pair-01 is the stronger one in both) [AM38, AM39]. **Under the original item 2, "none stronger", both runs would also have failed.** This reading comes from the recorded numbers; no run was re-scored.

Other rules about how rows are counted also changed along the way, each written down with its reason: condition rows (years, language level) are listed apart [AM20]; one ad sentence counts once [AM21]; the AI may cite up to three CV lines for one answer [AM23]; a "met" resting on a line my key does not name counts against the bar [AM17].

## What the counted result does and does not show

- It shows that the check step met the changed bar twice on the same ten invented pairs.
- Both counted runs reused the same saved readings of the CVs and ads, so only the check call was run again. They do not measure how much the CV and ad readers vary [docs/PLAN-EVERY-CV.md section 5].
- The check's wording was adjusted while looking at results from this same material, and a passing practice run on all ten pairs came the same day as run 1 [AM24 to AM29, AM36]. This is not a test on unseen data. The held-back pairs were part of some earlier runs, and one of them prompted the range rule [AM22].
- Zero errors in about 40 "met" answers still allows a true error rate of up to about 7% (the "rule of three") [docs/PLAN-EVERY-CV.md section 9].
- The material is invented. No real CV was used.

## Mistakes and changed decisions

| What happened | What changed | Source |
|---|---|---|
| The page said "nothing else stands in the way" while location and language had not been checked. | The sentence was rewritten from the counts and tested. | LOG Day 3 |
| The page said "the ad does not say" about a city the ad did name. | A test grid over 2,048 combinations was added. | LOG Day 4 |
| Of 26 "misses" in an ad eval, 18 were lines the AI had read; my scorer paired them badly. | Check the scorer before blaming the model. | HANDOFF open item 1; LOG Day 5 |
| The word "shift" was matched to the skill Swift by spelling. | No spelling help for words of up to 5 letters, decided before the measure. | DECISIONS 2026-11-16 |
| Every opened saved ad carried the same internal id, so the roadmap named the wrong ad and miscounted. | Each ad now keeps its own id. Lesson: test data must come from the same builder the page uses. | DECISIONS 2026-11-17, defect P0 |
| "Strong" read stronger than the evidence when must-haves were unjudged. | The label now says "At best". | DECISIONS 2026-11-25 |
| The ad reader split one sentence into several requirements, so one "or" sentence could count as two missing must-haves. | Code now joins them in the report and the check. The "What to learn" box still counts the pieces. | DECISIONS 2026-11-30; HANDOFF, EC-11c |
| Adding example lines to the check's text made results worse (30 of 30 found fell to 26 of 30). | Taken out again the same day. | AM27, AM28 |
| A run hit the provider's rate limit on its seventh call. | The pacing now counts a rolling 60-second window. | DECISIONS 2026-11-26 |
| A long CV failed to read, and half of it stopped early without any error; the cause of the early stop is unknown. | Long CVs are read in parts, and the skill cap went from 60 to 150. | AM32, AM33 |
| A reported estimate ("covers all nine reads") was wrong: it covered eight. | Corrected in the record. | DECISIONS 2026-12-03, EC-7d |
| The planned four separate days for the real runs were compressed. | Recorded as a decision, with the risks accepted. | AM19, AM35 |
| On 2026-12-04 the run command showed the first run's report again and saved nothing. | **Not explained.** The code does not account for it. | AM39 block; DECISIONS 2026-12-04 |

## What is not done yet

- The "every CV" work is on a branch. It is not merged into the main branch, so the live site does not have it [HANDOFF, top block].
- The privacy page wording is not approved, five facts about the two services are not confirmed, and the manual privacy check has not been run [lib/privacy/facts.ts; docs/MANUAL-CHECK-9.3.md]. The page still asks visitors to use a made-up CV only.
- Not ticked in the sprint plan: 6.1b, 6.2, 6.3, 7.2, 7.3, 8.1, 8.2, 8.3, 9.2, 9.3, 9.4 and all of Day 10. Some of 7.3 to 8.3 exists on other unmerged branches [SPRINT; DECISIONS 2026-11-24].
- **No outside testers yet.** Nothing here says whether people find it useful [SPRINT 10.1].
- Check answers are not saved, so the saved-ad list and the roadmap can show a more cautious level than the open report [docs/PLAN-EVERY-CV.md 4.6].
- Only English and German have been tested.
- How long one real check takes on the deployed site has not been measured [DECISIONS 2026-11-26].

## Where the build stands

After the last merge on 2026-12-04: 2,423 tests passed and 2 were skipped (176 test files), 154 browser tests passed on desktop and phone in light and dark, and the accessibility scan found 0 serious and 0 critical problems [HANDOFF, top block].

## The timeline

| Date | What | Source |
|---|---|---|
| 2026-11-13 | Start: scope, rules, first live page | DECISIONS; LOG |
| 2026-11-14 to 11-16 | Rules engine, ad and CV reading, skill list, saving in the browser | SPRINT; LOG |
| 2026-11-24, 11-25 | Roadmap box and demo; the "every CV" plan accepted | DECISIONS |
| 2026-11-26 to 12-03 | Building and practice runs | HANDOFF; AM log |
| 2026-12-03, 12-04 | Counted runs 1 and 2 | AM38, AM39 |

The plan said 10 build days to a live product [SPRINT]. A live page came early; the full plan is not finished.
