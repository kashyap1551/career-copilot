# Plan for step 8.1: the roadmap report on request (DRAFT)

STATUS: DRAFT, not approved, nothing built. Written 2026-12-04 on branch step-every-cv by reading the code; nothing was run and no AI was called. All example data is invented.

SPRINT 8.1: "Roadmap report on request: skills in order, why each, the roles each unlocks; the AI writes only the words around numbers the code computed. Check: a check confirms every number matches the engine."

## 0. Read first

- The records say a roadmap report was already built on the unmerged chain (step-7.3 to step-8.3; DECISIONS 2026-11-24; its tests are named in PLAN-EVERY-CV section 7). This session had no git, so I did not read it. It may include its own docs/PLAN-8.1.md, which would clash with this file. Compare before building.
- DECISIONS 2026-11-26 says "Groq 8.1b only after the D2 answer". I could not find, in the files I read, which D2 question that is. **The owner or reviewer must answer or restate it before any AI part is built.**
- Fix the input first: items 0b and 0c of docs/PLAN-8.2.md (a likely same-name bug in "What to learn", and sentences counted as pieces). A report built on today's input could print wrong numbers.

## 1. Two parts, built one after the other

| Part | What | AI | Can ship alone |
|---|---|---|---|
| 8.1a | The full report: every number, name and sentence from code | none | yes |
| 8.1b | One short AI sentence under each skill | one call per click | optional extra on top of 8.1a |

If the AI part fails, is paused, is refused or is never approved, the report is complete without it.

## 2. Every number comes from code

| Report item | Function | File |
|---|---|---|
| Ads counted, ads left out and why | `roadmapBasis` | lib/engine/roadmapJobs.ts |
| Already Strong, blocked (with the conflict), reachable | `classifyJobs` | lib/engine/unlock.ts |
| Skills in order, ads each unlocks, running total | `rankMissingSkills` | lib/engine/unlock.ts |
| "Together with ..." for a skill that unlocks nothing alone | `jobsBroughtCloser` | lib/engine/unlock.ts |
| "Learning only this one" count | `rolesUnlockedBy` | lib/engine/unlock.ts |
| By date, from skills in progress | `unlockTimeline` | lib/engine/unlock.ts (step 7.3) |
| Must-have and nice-to-have ads per skill ("why") | `gapList` | lib/engine/gaps.ts |
| Ads held back by something other than skills | `gapList(...).heldBack`, `heldBackLine` | lib/engine/gaps.ts, app/roadmap.ts |
| Sentences | `explainRankedSkill`, `explainTimelineEntry`, `blockedHeader`, `conflictLine`, `YEARS_NOTE` | lib/engine/explain.ts |

New pure function `roadmapFacts(built, ads, skills)` in lib/engine/roadmapFacts.ts returns one object holding all of the above. The screen is drawn only from that object.

The ad count threshold stays `ROADMAP_FROM_JOBS` (10). Below it, no report button; the existing threshold line shows.

## 3. The report (all words DRAFT)

1. Title: "Your roadmap". Line: "Based on N saved ads and the profile in use. Made on this device."
2. "Already Strong": the job names, or "none".
3. "Skills to build, in order": for each skill, its name; the counted why ("asked as a must-have in 2 ads"); the engine's unlock sentence with the job names; and, only after 8.1b, the AI's sentence marked "Written by the AI. The numbers and job names above come from code."
4. "By date" (only with skills in progress).
5. "Blocked jobs": each with its conflicts.
6. "Not counted": ads left out, requirements not judged.
7. Footer: "The order is a simple rule, not a guaranteed best one." (DECISIONS 2026-11-14.)

The report lives in page memory and is not saved. It is dropped when the profile or the saved ads change, and by "Delete everything".

## 4. Worked example, by hand (threshold set to 4; the four invented ads of docs/PLAN-8.2.md section 4)

- Already Strong: 1 (ad 3). Blocked: 0.
- 1. Python: must-have in 2 ads, nice-to-have in 1. Unlocks 2 ads (2 and 4; ad 4 has 1 must-have not judged). Total so far 2.
- 2. Tableau (in progress, 2027-03-01): must-have in 1 ad, nice-to-have in 2. Unlocks 1 ad (1). Total so far 3.
- By 2027-03-01 (Tableau): 1 more Strong match (ad 1).

## 5. The AI part (8.1b)

**The AI writes only words.** It gets no number, and it may return none.

**What is sent (recommended, the smallest):** for each ranked skill, a position number and the skill's name from our skill list. At most 10 skills. **Not sent:** CV lines, ad text, job titles, company names, dates, counts, cities, languages.

A richer option, for the owner to decide: add up to 3 ad requirement lines per skill (each cut at 300 characters) so the sentence can speak about what those ads ask. It sends ad text a second time, ads are not cleaned, and it needs the contact-detail refusal of app/api/check/route.ts.

**Answer shape** (strict mode, every field required): `{ items: [{ skill: number, sentence: string | null }] }`. Null is allowed and preferred to guessing.

**Proof in code** (lib/engine/roadmapWordsProof.ts). A sentence is dropped if it:
- is for a number we did not send, or a number answered twice;
- is empty, or longer than 200 characters, or more than one sentence;
- holds any digit, a number word (English and German list), "%", "percent", a currency sign, a month name, or a time or result promise (for example "weeks", "guarantee", "salary");
- holds an email address, phone number or link (`containsContactDetails`);
- names another skill from our skill list or its aliases;
- holds a capitalised word after the first that is not part of the skill's own name (this catches company and tool names; it will also drop some harmless sentences, which is the safe side).

A dropped sentence leaves the code text alone, and the screen counts the dropped ones.

**What code cannot prove:** that a sentence is true or useful. Only the owner's reading can. That is why the sentence is labelled and kept apart.

**When it fails** (error, too many requests, AI paused, bad answer): nothing changes, a plain message shows, no automatic retry by our code. The AI library's own two retries still apply (claim C15).

**Cost, estimated, not measured:** about 600 tokens of instructions and input and 1,500 to 2,500 of answer and model thinking for 10 skills. One real run would replace this guess.

## 6. Files

| File | Part |
|---|---|
| lib/engine/roadmapFacts.ts | 8.1a, new, pure |
| app/RoadmapReport.tsx, app/page.tsx (one button, one block) | 8.1a |
| lib/saved/roadmapReportMessages.ts (DRAFT words) | 8.1a |
| lib/schemas/roadmapWords.ts, lib/ai/roadmapWordsInput.ts, lib/ai/writeRoadmapWords.ts, lib/ai/roadmapWordsRequestHash.ts | 8.1b |
| lib/engine/roadmapWordsProof.ts, app/api/roadmap/route.ts, app/runRoadmapWords.ts | 8.1b |
| lib/ai/errors.ts (new subject word), app/accessFetch.ts (new source) | 8.1b |
| lib/privacy/messages.ts, lib/privacy/facts.ts (checked; probably no new row), app/privacy/page.tsx | 8.1b, same commit as the route |
| scripts/ (a dry-run and fingerprint tool with the same guard as eval-check) | 8.1b |

The route follows app/api/check/route.ts in this order: pause switch, access code, body, schema, contact-detail refusal, call, proof; no-store on every answer; no text in logs.

## 7. Tests first

| Id | Case | Expected |
|---|---|---|
| R1 | `roadmapFacts` on section 4 | the counts and order above |
| R2 | **The SPRINT check:** collect every number in the drawn report and match each to a hand-counted value in the facts object | no number without a source; no source differs |
| R3 | Nine counted ads | no report; the threshold line |
| R4 | A blocked ad | listed under blocked, never as unlocked |
| R5 | No internal id and no "%" anywhere | holds |
| R6 | Profile or saved ads change after the report | report dropped |
| P1 to P9 | One test for each drop rule in section 5 | dropped, with the reason |
| P10 | A clean sentence | kept |
| P11 | AI fails | report equals the 8.1a report, plus the message |
| Q1 | The captured request holds only position numbers and listed skill names | no ad, CV, title or company text |
| A1 | Route: paused, no code, bad body, 429 | as /api/check; nothing logged but the fixed line |
| E1 | Browser: nothing is sent before a click; one click, one request | holds |

**Breaks:** read a count from the AI answer; accept a digit; accept another skill's name; send a job title; skip the access check; log the body; send from an effect; show a stale report.

**Existing tests that will have to change in 8.1b**, listed and approved before the edit: tests/privacyInventory.test.ts (the route list, the call sites, the console lines), tests/privacyMessages.test.ts (new strings), and the no-store, log and access tests (added cases). Nothing in 8.1a should need an edit.

## 8. What needs the owner's approval before any real AI call

1. The D2 question of DECISIONS 2026-11-26 (section 0).
2. Whether 8.1b is wanted at all, once 8.1a is on screen.
3. What is sent: names only, or names plus ad lines.
4. The full instruction text sent to the AI, its example, and the answer shape.
5. The new request hash and length that pin that text. No existing pin moves.
6. The drop rules and the number-word and promise-word lists.
7. The label on the AI sentence and every other new sentence on screen.
8. The privacy changes: new claim, info line by the button, the /privacy page. WORDING_APPROVED_ON stays null until the whole page is approved.
9. Whether the existing tick covers this send, or the info line alone does.
10. An accuracy test before release: invented profiles only, a pass bar written **before** the first run (proposed: 0 invented facts in the owner's reading of every sentence; a limit on dropped sentences), and no change to the bar after results are seen.
11. The token estimate, the day it runs, and the owner's go. The owner types the run. A stopped run is never retried automatically.

## 9. Order

8.1a: input fixes, tests, facts, words, view, browser test, owner's look. Then items 1 to 3 above. 8.1b only after items 1 to 9, built with a fake AI; then items 10 and 11.
