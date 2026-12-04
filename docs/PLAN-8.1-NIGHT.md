# Plan for step 8.1: the roadmap report, reusing what exists (DRAFT)

RECORD (CR-9, 2026-12-04): the chain's work is merged into step-roadmap-analytics. This night draft was written before the merge and is kept for its list of gaps; docs/PLAN-8.1.md is the plan that came with the code.

STATUS: DRAFT, not approved. Revised 2026-12-04 (night round CR-N2) after the branch inventory (docs/BRANCH-INVENTORY.md). No AI was called. All example data is invented.

SPRINT 8.1: "Roadmap report on request: skills in order, why each, the roles each unlocks; the AI writes only the words around numbers the code computed. Check: a check confirms every number matches the engine."

## 0. Where things stand

| Part | State |
|---|---|
| 8.1a: the report from plain code | **Built on step-8.1** (also inside 8.2 and 8.3) |
| The dated timeline (7.3) | **Built on step-7.3** (inside 8.1) |
| 8.1b: AI-written sentences | **Not built:** no file under lib/ai or app/api arrived with 8.1 |

Known from `git log` and `git diff --stat` only; the files were not read.

| Piece of the built report | On the chain |
|---|---|
| Builder and view | app/roadmapReport.ts, app/RoadmapReportView.tsx |
| Shared inputs | app/roadmap.ts (`roadmapBoxFrom`, `roadmapReportFrom` on step-8.2), app/screenOutcomes.ts |
| Page wiring and words | app/page.tsx, lib/saved/messages.ts |
| Tests | tests/roadmapReport.test.ts, roadmapReportView.test.ts, roadmapCopy.test.ts, roadmapGuards.test.ts, support/reportNumbers.ts, support/tenAds.ts |
| Documents | its own docs/PLAN-8.1.md and docs/MANUAL-CHECK-8.1.md |

**So 8.1a is: merge it, then close the gaps. Do not rebuild it.** After the merge, read its plan first. This draft should be renamed docs/PLAN-8.1-NIGHT.md before the merge.

- DECISIONS 2026-11-26 says "Groq 8.1b only after the D2 answer". I could not find in the files on this branch which D2 question that is; the chain's docs/PLAN-8.1.md is the first place to look. **It must be answered before any AI part is built.**

## 1. Gaps to close in 8.1a after the merge

The chain's report is dated 2026-11-18, before the privacy page, the new look and the every-CV work. Confirm each by reading the code.

| Gap | What is needed |
|---|---|
| F1 Same-name bug (fixed here in CR-N2 A) | Carry the fix into the shared inputs; add a report test with different ads where a kept skill matches only a later ad |
| F2 Sentences counted as pieces | The same input rule as docs/PLAN-8.2-NIGHT.md section 3.2 |
| F3 "At best" in "Already Strong" | Your decision, listed in DECISIONS 2026-11-26 as LATER |
| F4 Kept unlisted skills | Their names, never internal ids |
| F5 Delete everything, profile or ad changes | The report must not stay on screen stale |
| F6 Look and browser tests | Styling, dark mode, phone width; a browser test |

## 2. What the report must show, and where each number comes from

Use this to check the built report; it is not a list of things to write.

| Report item | Engine function |
|---|---|
| Ads counted, ads left out and why | `roadmapBasis` |
| Already Strong, blocked, reachable | `classifyJobs` |
| Skills in order, ads each unlocks, running total | `rankMissingSkills` |
| "Together with ..." | `jobsBroughtCloser` |
| By date, from skills in progress | `unlockTimeline` |
| Must-have and nice-to-have ads per skill ("why") | `gapList` |
| Held back by something other than skills | `gapList(...).heldBack` |
| Sentences | lib/engine/explain.ts |

**Worked example, by hand** (threshold set to 4; the four invented ads of docs/PLAN-8.2.md section 4): Already Strong 1 (ad 3). Blocked 0. First, Python: must-have in 2 ads, nice-to-have in 1; unlocks 2 ads (2 and 4; ad 4 has 1 must-have not judged); total 2. Second, Tableau (in progress, 2027-03-01): must-have in 1 ad, nice-to-have in 2; unlocks 1 ad (ad 1); total 3. By 2027-03-01: 1 more Strong match (ad 1).

**Tests for the gaps** (new cases only; the chain's tests run first; an existing expectation changes only after it is listed and approved):

| Id | Case | Expected |
|---|---|---|
| R1 | Kept skills matching only later ads, every order | no `kept:` anywhere; never listed as missing |
| R2 | A sentence "You know SQL or Python." read as two must-haves, person has SQL | the ad is Already Strong |
| R3 | The SPRINT check on today's page: every number in the drawn report has a hand-counted source | holds |
| R4 | Delete everything, or a changed profile | no stale report |
| E1 | Browser: open the report with 10 invented ads | no `/api` call |

## 3. The AI part (8.1b), still to be built

**The AI writes only words.** It gets no number, and it may return none. If it fails, is paused, is refused or is never approved, the report is complete without it.

**What is sent (recommended, the smallest):** for each ranked skill, a position number and the skill's name from our skill list. At most 10. **Not sent:** CV lines, ad text, job titles, company names, dates, counts, cities, languages. A richer option for you to decide: up to 3 ad requirement lines per skill (cut at 300 characters); it sends ad text a second time and needs the contact-detail refusal of app/api/check/route.ts.

**Answer shape** (strict mode): `{ items: [{ skill: number, sentence: string | null }] }`. Null is preferred to guessing.

**Proof in code** (new lib/engine/roadmapWordsProof.ts). A sentence is dropped if it:
- is for a number we did not send, or a number answered twice;
- is empty, over 200 characters, or more than one sentence;
- holds a digit, a number word (English and German list), "%", "percent", a currency sign, a month name, or a time or result promise;
- holds an email address, phone number or link (`containsContactDetails`);
- names another skill from our list or its aliases;
- holds a capitalised word after the first that is not part of the skill's name (catches company and tool names; drops some harmless sentences, the safe side).

The screen counts dropped sentences. Code cannot prove a sentence true or useful, so each is labelled "Written by the AI. The numbers and job names above come from code." (DRAFT).

**When it fails:** nothing changes, a plain message, no automatic retry by our code (the library's own two retries still apply, claim C15).

**Cost, estimated, not measured:** about 600 tokens in and 1,500 to 2,500 out for 10 skills.

**New files:** lib/schemas/roadmapWords.ts, lib/ai/roadmapWordsInput.ts, lib/ai/writeRoadmapWords.ts, lib/ai/roadmapWordsRequestHash.ts, lib/engine/roadmapWordsProof.ts, app/api/roadmap/route.ts, app/runRoadmapWords.ts, a dry-run and fingerprint script with the eval-check guard. **Changed:** app/roadmapReport.ts and app/RoadmapReportView.tsx (the chain's), lib/ai/errors.ts, app/accessFetch.ts, lib/privacy/messages.ts, app/privacy/page.tsx (privacy in the same commit as the route). If step-8.3 is in by then, its bullets route is the closest pattern, with app/api/check/route.ts.

**Tests first:** one per drop rule (P1 to P9) and one clean sentence kept (P10); an AI failure leaves the report equal to the code report (P11); the captured request holds only numbers and listed skill names (Q1); the route as /api/check for pause, code, bad body, 429 and fixed log lines (A1); in the browser nothing is sent before a click, one click, one request (E2).

**Breaks:** accept a digit; accept another skill's name; send a job title; skip the access check; log the body; send from an effect.

**Existing tests that will have to change**, listed and approved before the edit: tests/privacyInventory.test.ts, tests/privacyMessages.test.ts, and the no-store, log and access tests.

## 4. What needs the owner's approval before any real AI call

1. The D2 question (section 0).
2. Whether 8.1b is wanted at all, once 8.1a is on screen.
3. What is sent: names only, or names plus ad lines.
4. The full instruction text, its example and the answer shape.
5. The new request hash and length that pin it. No existing pin moves.
6. The drop rules and word lists.
7. The label and every other new sentence.
8. The privacy changes: new claim, info line, /privacy page. WORDING_APPROVED_ON stays null until the whole page is approved.
9. Whether the existing tick covers this send.
10. An accuracy test: invented profiles only, a pass bar written **before** the first run (proposed: 0 invented facts in the owner's reading of every sentence), unchanged after results are seen.
11. The token estimate, the day, and the owner's go. The owner types the run. A stopped run is never retried automatically.

## 5. Order

Merge 7.3 and 8.1 (docs/BRANCH-INVENTORY.md, owner's go), read the chain's plan, F1 and R1 first, then F2 to F6, the owner's check with docs/MANUAL-CHECK-8.1.md brought up to date. Only then section 4, items 1 to 3.
