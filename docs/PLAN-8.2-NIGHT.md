# Plan for step 8.2: analytics, reusing what exists (DRAFT)

RECORD (CR-9, 2026-12-04): the chain's work is merged into step-roadmap-analytics. This night draft was written before the merge and is kept for its list of gaps; docs/PLAN-8.2.md is the plan that came with the code.

STATUS: DRAFT, not approved. Revised 2026-12-04 (night round CR-N2) after the branch inventory (docs/BRANCH-INVENTORY.md). All example data is invented. All new wording is DRAFT.

SPRINT 8.2: "Analytics page: fit levels across saved jobs, the most-asked skills, your skills employers ask for most. Check: each chart has a table view that matches the data." This plan also covers "N more ads become Strong if you learn X".

Plain code only: **no AI call, no network, no new storage, no new dependency.** Careful lane.

## 0. Where things stand

**0a. Most of it is built, on step-8.2.** Known from `git log` and `git diff --stat` only; the files were not read.

| Piece | On step-8.2 |
|---|---|
| Counting | lib/engine/analytics.ts: `tallyLevels`, `askedSkills` |
| Assembly | app/analytics.ts: `analyticsFrom` (line order and tie rule from its own plan) |
| View | app/AnalyticsView.tsx: a button; plain bars, hidden from screen readers, for the fit levels |
| Wiring | app/screenOutcomes.ts returns box, report and analytics from inputs worked out once; app/page.tsx shows analytics under the report |
| Gate | 10 counted ads and a profile in use |
| Words | its messages "A1 to A16" in lib/saved/messages.ts |
| Tests | tests/analytics.test.ts, analyticsEngine.test.ts, analyticsView.test.ts, screenOutcomes.test.ts, additions to roadmapGuards.test.ts |
| Documents | its own docs/PLAN-8.2.md (owner's answers recorded in a commit) and docs/MANUAL-CHECK-8.2.md |

**So 8.2 is: merge it, then close the gaps. Do not rebuild it.** First step after the merge: read its plan. Where it holds an answer of yours, that answer stands unless you change it. This draft should be renamed docs/PLAN-8.2-NIGHT.md before the merge.

**0b. The same-name bug is fixed here** (CR-N2 A: app/roadmap.ts, tests/roadmapKept.test.ts K0 to K5). The chain moved the roadmap inputs into a shared function that I have not read; the fix has to be carried into it at merge (case AK1).

**0c. One sentence, two counts** (HANDOFF, EC-11c). The report and saved-ad levels count an ad sentence once; the roadmap code counts its pieces. For a partly met "or" sentence, a level table can say Strong while the roadmap says one skill is still needed.

## 1. Gaps to close after the merge

The chain's 8.2 is dated 2026-11-18, before the every-CV work. Each gap below is expected from dates and messages; confirm by reading the code first.

| Gap | What is needed |
|---|---|
| G1 "At best" (rule R7, 2026-11-25) | The level table shows how many of each level are "at best" |
| G2 Kept unlisted skills | Same-name matches count; no internal id on screen |
| G3 Sentences | Unlock numbers agree with the report's levels |
| G4 Skills not on our list | Show them in the two demand tables, matched only by the very same words |
| G5 The unlock block | "N more saved ads become Strong if you learn X" |
| G6 Look | Styling, light and dark, phone width |
| G7 Browser tests | None of the chain's work has them |

## 2. Decisions for the owner

| # | Question | Recommendation |
|---|---|---|
| D1 | Separate address, or on the first page? | **Keep the chain's choice:** on the first page. A separate address would need its own use of the saved profile and a changed privacy sentence. |
| D2 | The "or" sentence disagreement (G3) | Fix the input, not the engine (section 3.2), for the box, report and analytics together. |
| D3 | G4 | Yes. Without it the tables are nearly empty for the CVs the every-CV work was about. |
| D4 | The gate | **Keep the chain's gate** (10 counted ads and a profile) for the first merge. Showing the demand table from 1 ad is a later choice. |
| D5 | Where the unlock block sits | With the analytics block. First check whether the roadmap report (8.1) already prints enough of it; if so, only the single-skill count is new. |

## 3. How to close the gaps

### 3.1 Files

| File | Change |
|---|---|
| lib/engine/analytics.ts | extend `tallyLevels` (G1) and `askedSkills` (G4); add `mySkillsAsked` if "your skills" is not already a function; add `singleSkillUnlocks` (G5) |
| lib/engine/unlockInput.ts | new, pure (G3) |
| app/analytics.ts, app/AnalyticsView.tsx | new rows and the unlock block |
| the shared roadmap inputs (app/roadmap.ts or app/screenOutcomes.ts) | carry the CR-N2 A fix (G2), use `unlockInput` (G3) |
| lib/saved/messages.ts | new DRAFT words only, beside A1 to A16, added to the docs DRAFT list |
| app/globals.css | G6 |

Read, unchanged: `reportFor` and `openedReadings` (app/savedAdRows.ts), `engineView` (lib/cv/engineView.ts), `roadmapBasis` and `listedAlternatives` (lib/engine/roadmapJobs.ts), `classifyJobs` and `rolesUnlockedBy` (lib/engine/unlock.ts). fit.ts, match.ts and unlock.ts are not changed.

### 3.2 Rules for the new parts

- **At best:** a level is shown, it is not Long shot, and at least 1 must-have is not judged.
- **Your skills:** only skills with a CV line (profile skills with evidence, and kept unlisted skills). Hand-added and in-progress skills get one count line each.
- **Unlock:** for each skill missing in a reachable ad, `rolesUnlockedBy(profile, jobs, [id])`. Each line is one skill alone; the numbers overlap. Blocked ads never count.
- **Sentences:** start from `engineView(..., { sentences: true })`. An unmet "or" sentence becomes one requirement with the listed ids of its pieces. An unmet "all" sentence becomes one requirement per unmet listed piece, and an unjudged piece inside it counts as not judged. A met sentence stays met; an unjudged one stays set aside.
- Job ids are saved-ad ids (defect P0).

## 4. Worked example, by hand (the four invented ads of docs/PLAN-7.1.md)

Profile: SQL (CV line 2), Excel (CV line 4), Tableau in progress for 2027-03-01, city Berlin. All ads in Berlin, hybrid.

| Ad | Must-haves | Nice-to-haves |
|---|---|---|
| 1 | SQL, Tableau | Excel |
| 2 | SQL, Python | Tableau |
| 3 | Excel | Python, Power BI |
| 4 | SQL, Python, "Kombucha brewing" (not in our list) | Tableau |

- **Fit levels:** Strong 1 (ad 3). Good 3 (ads 1, 2, 4), of which at best 1 (ad 4). Stretch 0. Long shot 0. No level 0.
- **Most asked** (must, nice): SQL 3, 0. Python 2, 1. Tableau 1, 2. Excel 1, 1. Kombucha brewing 1, 0. Power BI 0, 1.
- **Your skills:** SQL 3, 0. Excel 1, 1.
- **Unlock** (pure function, no gate): already Strong 1; blocked 0; Python 2 (ads 2 and 4; ad 4 only "at best"); Tableau 1 (ad 1).

Row order and tie rules are the chain's. If its order differs from the order above, the chain's written rule decides and the hand order here is rewritten from that rule, before running.

## 5. Tests first (only what is new)

Run the chain's own tests first. Add cases; edit an existing expectation only after listing it (old, new, reason) and getting a go.

| Id | Case | Expected |
|---|---|---|
| AK1 | Section 4, and the person keeps unlisted "Kombucha brewing" (CV line 5); ads in every order | Gaps: Python (must 2, nice 1), Tableau (must 1, nice 2), Power BI (nice 1). No `kept:` anywhere in box, report or analytics. Your skills: SQL 3, 0; Excel 1, 1; Kombucha brewing 1, 0 |
| AL1 | Fit levels of section 4 | as above, with "at best" 1 |
| AD1 | Demand with the unlisted skill | six rows |
| AD2 | A hand-added "Python" with no line | not in "your skills"; 1 count line |
| AU1 | Unlock for section 4 | Python 2, Tableau 1 |
| AU2 | Ad 5: one sentence "You know SQL or Python." read as two must-haves | level Strong; already Strong 2; Python still 2 |
| AU3 | One sentence "SQL and Python" read as two must-haves | not Strong; counted in Python's number |
| AU4 | One met must-have, plus an "all" sentence of a missing listed piece and an unlisted piece | learning the listed one counts the ad, at best, 1 not judged |
| AU5 | A fifth ad in another city | blocked 1; no unlock number changes |
| AU6 | For every opened ad with a level and counted by `roadmapBasis`: "already Strong" equals `level === "strong"` in `reportFor` | holds |
| AG1 | Nine counted ads, then ten | no analytics, then analytics (the chain's gate) |
| AM1 | Every new DRAFT string, word for word | as section 6 |

**Breaks** (each must turn a test red): use one view's profile (AK1); drop "at best" (AL1); skip the sentence step (AU2); use `pasted-ad` as the id (AU1); list a hand-added skill (AD2); count blocked ads (AU5).

## 6. DRAFT words (new rows only; the chain's A1 to A16 stay as they are)

| Name | Draft |
|---|---|
| AT_BEST_COLUMN | Of these, "at best" |
| UNLISTED_MARK | (not in our skill list yet; counted only when the words are the same) |
| MINE_HAND_ONE / MANY | 1 skill you added by hand has no CV line, so it is not listed. / n skills you added by hand have no CV line, so they are not listed. |
| MINE_LEARNING_ONE / MANY | 1 skill you are still learning is not listed. / n skills you are still learning are not listed. |
| UNLOCK_TITLE | What one more skill would open |
| UNLOCK_ONE / MANY | 1 more saved ad becomes Strong if you learn x. / n more saved ads become Strong if you learn x. |
| UNLOCK_AT_BEST_ONE / MANY | 1 of them has a must-have we could not judge, so Strong is the best case there. / m of them have a must-have we could not judge, so Strong is the best case there. |
| UNLOCK_OVERLAP | Each line counts one skill alone. Do not add the numbers up. |
| UNLOCK_NONE | No single skill would make another saved ad Strong. |
| UNLOCK_BLOCKED_ONE / MANY | 1 saved ad is held back by something other than skills and is not counted here. / n saved ads are held back by something other than skills and are not counted here. |

## 7. Browser tests (new file e2e/analytics.e2e.ts, faked AI answers, invented material)

| Id | Steps | Expected |
|---|---|---|
| W1 | Confirm an invented CV, save 9 invented ads | no analytics |
| W2 | Save the 10th | the analytics block, with its button |
| W3 | Open it | level counts equal the "Fit:" lines of the saved list |
| W4 | Read the unlock block | its top line agrees with "What to learn" |
| W5 | Delete one saved ad | analytics goes (below the gate) |
| W6 | Delete everything | no analytics |
| W7 | While viewing, record requests and storage names | no `/api` call; no new storage name |
| W8 | Phone and desktop, light and dark | no sideways scroll; 0 new serious or critical accessibility findings |
| W9 | Read the block's text | no "%", no `new:`, `kept:`, `sent:` |

e2e/text-baseline.json and e2e/axe-baseline.json get new entries only after the owner approves the words.

## 8. Privacy

From its file list, the chain's 8.2 adds no route and no AI file, so nothing new should leave the device. Confirm in the code after the merge (no new request, no new storage). If either exists, update lib/privacy/* and /privacy in the same commit.

## 9. Acceptance list

- [ ] The chain's tests and every new test are green.
- [ ] Every number equals a hand count on the invented example.
- [ ] Each bar sits beside the same number in text.
- [ ] Level counts agree with the saved-ad list; unlock lines agree with "What to learn" and the report.
- [ ] No level reads stronger than the evidence.
- [ ] No internal id and no percentage on screen.
- [ ] No AI call, no request, no new storage.
- [ ] All words approved, or listed as DRAFT.
- [ ] Every break turned a test red.
- [ ] tsc, lint (0 errors, the same 3 old warnings), test, build and browser tests green.
- [ ] The owner ran docs/MANUAL-CHECK-8.2.md (brought up to date) on a phone and a computer.

## 10. Order of work

1. Merge as in docs/BRANCH-INVENTORY.md (owner's go). 2. Read the chain's plan; owner confirms D1 to D5. 3. AK1; carry the fix. 4. AU2 to AU6; the sentence step. 5. AL1, AD1, AD2. 6. Unlock block and words. 7. Styling and browser tests. 8. Owner's check, then the wording.
