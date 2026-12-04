# Plan for step 8.2: the analytics page (DRAFT)

STATUS: DRAFT, not approved, nothing built. Written 2026-12-04 on branch step-every-cv by reading the code; nothing was run. All example data is invented. All new wording is DRAFT.

SPRINT 8.2: "Analytics page: fit levels across saved jobs, the most-asked skills, your skills employers ask for most. Check: each chart has a table view that matches the data." This plan adds a fourth block: "N more ads become Strong if you learn X".

Plain code only: **no AI call, no network, no new storage, no new dependency.** Careful lane, because it adds counting rules in lib/engine and tells a person what to learn.

## 0. Do these before building

**0a. Look at the earlier build.** The records say analytics already exists on the unmerged chain (app/analytics.ts on step-8.x; DECISIONS 2026-11-24, PLAN-EVERY-CV section 7). This session had no git, so I did not read it. That chain may also have its own docs/PLAN-8.2.md, which would clash with this file at merge. Decide: reuse it, or replace it with this plan. The new file names below avoid app/analytics.ts.

**0b. Fix a likely bug in the "What to learn" box (found by reading, not run).** app/roadmap.ts:90-91 builds one view per ad but takes the profile from the **first** view only (`views[0].engineProfile`). Since EC-1, each view adds its own "same-name" skills (lib/engine ids `kept:<slug>`) to its own profile. So a same-name match in any ad that the first ad does not share would be counted as missing, and the gap row would show the internal id `kept:...`, which AM2 forbids. Test SN6 (tests/sameName.test.ts) uses four identical ads, so it cannot catch this. The analytics would inherit it.

- Test first (case K1 in section 5). If it is red, the code is wrong.
- Likely fix: build one profile that holds the added skills of all counted views, each id once.

**0c. One sentence, two counts (already recorded: HANDOFF, EC-11c).** The report and the saved-ad levels count an ad sentence once. The roadmap code counts its pieces. For an "or" sentence the person partly meets, a level table would say Strong while the unlock line says "learn Python and it becomes Strong". See decision D2.

## 1. Decisions for the owner

| # | Question | Recommendation |
|---|---|---|
| D1 | A new address /analytics, or a section on the first page? | **A section** under "What to learn". The profile in use lives in the first page's memory; a separate page could only use a saved profile, would need its own "Use this profile" click, and would open the saved-data database on load, which changes a privacy sentence (CLAIM_C10 speaks of the first screen). |
| D2 | The "or" sentence disagreement | **Fix the input, not the engine:** build the unlock input from the report's own sentence view (section 3.2), and use it for "What to learn" too. The alternative is a DRAFT warning line and two numbers that can differ. |
| D3 | Skills not in our skill list | Show them in the two demand tables, matched only by the very same words. Keep them out of the unlock block (as the roadmap does today). Without this, analytics is nearly empty for the CVs the every-CV work was about. |
| D4 | Unlock block below 10 counted ads | Same threshold as the roadmap (`ROADMAP_FROM_JOBS`), same sentence (`thresholdLine`). The three tables show from 1 ad. |
| D5 | Charts | A table with a plain CSS bar in one column. The table is the data; the bar is decoration and hidden from screen readers. Counts only, no percentages. |

## 2. What it reads (exact files and functions)

| Need | File | Function or value |
|---|---|---|
| Saved ads already loaded by the page | app/useSaved.ts | `saved.state.ads.list`, `saved.state.ctx.stamps` (no new storage read) |
| Opening each saved ad | app/savedAdRows.ts | `openedReadings(ads, { stamps, skills })` |
| Level of one ad | app/savedAdRows.ts, app/fitReport.ts | `reportFor(reading, profile, skills)`: `level`, `couldNotJudge.musts` |
| Profile in use | app/page.tsx | `profile = savedBuilt ?? built` |
| Which ads count for unlocking | lib/engine/roadmapJobs.ts | `roadmapBasis`, `listedAlternatives`, `ROADMAP_FROM_JOBS` |
| The engine's view of one ad | lib/cv/engineView.ts | `engineView(job, built, { sentences: true })`, `displayNamer` |
| Jobs unlocked by one skill | lib/engine/unlock.ts | `classifyJobs`, `rolesUnlockedBy(profile, jobs, [skillId])` |
| Order of equal rows | lib/engine/gaps.ts | same order as `gapList`: must count, nice count, name, id |
| Names | fixtures/skills.ts; the reading's `unlisted`; the kept entry's `name` | never a raw `new:`, `kept:`, `ev:` or `sent:` id |
| Existing words reused unchanged | lib/saved/messages.ts | `ALTERNATIVES_NOTE`, `thresholdLine`, `NO_PROFILE_NOTE` pattern, `learningNote`, `NO_CV_LINE_NOTE` |

Not read: the check's answers (nothing is stored, AM15). Analytics therefore shows the same cautious picture as the saved-ad list.

## 3. The four blocks

### 3.1 Fit levels across saved ads

- One row each: Strong, Good, Stretch, Long shot, No level, "Could not be worked out".
- A second count column: "of these, at best": level shown, not Long shot, and at least 1 must-have not judged (rule R7). Without it, the table would read stronger than the evidence.
- The six rows add up to the number of saved ads that were opened. Ads saved by a newer app are named in a line.
- Needs a profile in use.

### 3.2 The most-asked skills

- New pure function `askedSkills(ads)` in lib/engine/demand.ts: for each skill id, the number of ads that ask it as a must-have, and as a nice-to-have. One ad counts once per skill and importance. A requirement with alternatives counts for each.
- Uses every opened ad. Needs no profile.
- Traits are not requirements, so they never appear.

### 3.3 Your skills employers ask for most

- New pure function `mySkillsAsked(built, ads)` in lib/engine/demand.ts: the rows of 3.2 limited to skills the person has **with a CV line** (profile `have` skills with evidence, plus `unlistedKept` entries with the same id).
- Not listed: skills added by hand with no line, and skills in progress. Each gets one count line.

### 3.4 "N more ads become Strong if you learn X"

- New pure function `singleSkillUnlocks(profile, jobs)` in lib/engine/demand.ts: for each skill missing in a reachable ad, `rolesUnlockedBy(profile, jobs, [id])`. Rows with N of 1 or more, largest first.
- Job ids must be the saved-ad ids (the lesson of defect P0). Move the input building of app/roadmap.ts:79-96 into one exported function so both use it.
- D2: new pure function `unlockInput(job, built)` in lib/engine/unlockInput.ts. It starts from `engineView(..., { sentences: true })`. An unmet "or" sentence becomes one requirement with the listed ids of all its pieces. An unmet "all" sentence becomes one requirement per unmet listed piece. An unjudged piece inside such a sentence is counted as not judged, so the ad reads "at best". A met sentence stays met. A sentence not judged stays set aside. fit.ts, match.ts and unlock.ts are not changed.
- Each count is "learning only this one skill". The counts overlap and must not be added up.
- Blocked ads (any conflict) never count; one line says how many are blocked.

## 4. Worked example, by hand (the four invented ads of docs/PLAN-7.1.md)

Profile: SQL (CV line 2), Excel (CV line 4), Tableau in progress for 2027-03-01, city Berlin. All ads in Berlin, hybrid.

| Ad | Must-haves | Nice-to-haves |
|---|---|---|
| 1 | SQL, Tableau | Excel |
| 2 | SQL, Python | Tableau |
| 3 | Excel | Python, Power BI |
| 4 | SQL, Python, "Kombucha brewing" (not in our list) | Tableau |

**Fit levels:** Strong 1 (ad 3). Good 3 (ads 1, 2, 4), of which at best 1 (ad 4). Stretch 0. Long shot 0. No level 0. Could not be worked out 0. Total 4.

**Most asked** (must, nice): SQL 3, 0. Python 2, 1. Tableau 1, 2. Excel 1, 1. Kombucha brewing 1, 0. Power BI 0, 1.

**Your skills:** SQL 3, 0. Excel 1, 1.

**Unlock** (test with the threshold set to 4): already Strong 1; blocked 0; Python 2 (ads 2 and 4; ad 4 is only "at best"); Tableau 1 (ad 1). At the real threshold of 10 the block shows only: "The roadmap shows from 10 saved ads we could judge. You have 4. Save 6 more to see it."

## 5. Tests first

Expectations come from the hand work above and below, never from the code.

| Id | Case | Expected |
|---|---|---|
| L1 | Fit-level counts for section 4 | as above, total 4 |
| L2 | One record that cannot be opened is added | "could not be worked out" 1, others unchanged |
| L3 | No profile | no level table, one note |
| D1 | `askedSkills` for section 4 | the six rows in that order |
| D2 | One ad asks SQL twice as must | SQL counted once for that ad |
| D3 | `mySkillsAsked`, plus a hand-added "Python" with no line | rows unchanged; 1 "added by hand" line |
| K1 | Section 4, and the person keeps unlisted "Kombucha brewing" (CV line 5); ads in order 1 to 4 | gap rows: Python (must 2, nice 1), Tableau (must 1, nice 2), Power BI (nice 1). No row or line contains `kept:`. Ad 4 misses only Python. Nothing "not judged". Your skills: SQL 3, 0; Excel 1, 1; Kombucha brewing 1, 0 |
| K2 | K1 with ads in reverse order | the same rows |
| U1 | `singleSkillUnlocks` for section 4, threshold 4 | Python 2, Tableau 1 |
| U2 | Ad 5: one sentence "You know SQL or Python." read as two must-haves | level Strong; already Strong 2; Python still 2 |
| U3 | Ad with one sentence "SQL and Python" read as two must-haves | not Strong; counted in Python's number |
| U4 | An ad with one met must-have, plus an "all" sentence of a missing listed piece and an unlisted piece | learning the listed one counts the ad, "at best", 1 not judged |
| U5 | A fifth ad in another city | blocked 1; no unlock number changes |
| U6 | Property: for every opened ad with a level, "already Strong" here equals `level === "strong"` in `reportFor`, apart from ads left out by `roadmapBasis` | holds on all fixtures |
| U7 | The first row of `rankMissingSkills` unlocks no more ads than the first unlock row | holds |
| M1 | Every DRAFT string, pinned word for word | as section 6 |
| G1 | Source guard: the new files import no lib/ai, no store, no fetch; no "%" in a string | holds |

New files: tests/analyticsLevels.test.ts, tests/analyticsDemand.test.ts, tests/analyticsKept.test.ts, tests/analyticsUnlock.test.ts, tests/analyticsMessages.test.ts, tests/analyticsGuards.test.ts.

**Breaks** (each must turn a test red): count a requirement twice per ad (D2); drop "at best" (L1); use the first view's profile (K1, K2); skip the sentence step (U2); use `pasted-ad` as the id (U1); list a hand-added skill (D3); show a raw id (K1); ignore the threshold (W4).

## 6. DRAFT words (owner approves; none is final)

In a new file lib/saved/analyticsMessages.ts.

| Name | Draft |
|---|---|
| ANALYTICS_TITLE | Across your saved ads |
| LEVELS_TITLE | Fit levels |
| LEVELS_COLUMNS | Level / Ads / Of these, "at best" |
| LEVEL_FAILED_ROW | Could not be worked out |
| LEVELS_NEED_PROFILE | Fit levels need a profile in use. Read and confirm a CV, or press "Use this profile" if one is saved on this device. |
| ASKED_TITLE | Skills asked for most |
| ASKED_COLUMNS | Skill / Must-have in (ads) / Nice-to-have in (ads) |
| UNLISTED_MARK | (not in our skill list yet; counted only when the words are the same) |
| MINE_TITLE | Your skills that these ads ask for |
| MINE_NONE | None of your skills with a CV line is asked for in these ads. |
| MINE_HAND(n) | n skill(s) you added by hand have no CV line, so they are not listed. |
| MINE_LEARNING(n) | n skill(s) you are still learning are not listed. |
| UNLOCK_TITLE | What one more skill would open |
| UNLOCK_LINE(n, x) | n more saved ad(s) become Strong if you learn x. |
| UNLOCK_AT_BEST(m) | m of them has/have a must-have we could not judge, so Strong is the best case there. |
| UNLOCK_OVERLAP | Each line counts one skill alone. Do not add the numbers up. |
| UNLOCK_NONE | No single skill would make another saved ad Strong. |
| UNLOCK_BLOCKED(n) | n saved ad(s) are held back by something other than skills and are not counted here. |

Singular and plural are written out as two strings each; "(s)" never reaches the screen.

## 7. Files that change

| File | Change |
|---|---|
| lib/engine/demand.ts, lib/engine/unlockInput.ts | new, pure |
| app/savedAnalytics.ts | new, pure: assembles the four blocks |
| app/AnalyticsView.tsx | new: draws tables; no button, effect, storage or request |
| app/roadmap.ts | 0b fix; shared input function; D2 |
| app/page.tsx | one section under the "What to learn" box |
| lib/saved/analyticsMessages.ts | new DRAFT words, added to the docs DRAFT list |
| app/globals.css | table and bar styles, light and dark |

Privacy: nothing new leaves the device or is stored, so lib/privacy/* and /privacy do not change. If any step turns out to need a new read or write, stop and update them in the same commit. The demo is not changed (9.1b is separate).

Existing tests: none should need an edit. If one turns red, stop and report whether the code or the old hand count is wrong. e2e/text-baseline.json and e2e/axe-baseline.json get new entries only after the owner approves the words.

## 8. Browser tests (new file e2e/analytics.e2e.ts, faked AI answers, invented material)

| Id | Steps | Expected |
|---|---|---|
| W1 | Open the first screen with nothing saved | no analytics section |
| W2 | Read and save 2 invented ads, no profile | the asked table shows; the levels note shows |
| W3 | Read and confirm an invented CV | level counts equal the "Fit:" lines of the saved list |
| W4 | With 4 ads | the threshold line, no unlock line |
| W5 | Save up to 10 ads | unlock lines appear; the top one agrees with the "What to learn" box |
| W6 | Delete one saved ad | tables update without a reload |
| W7 | Delete everything | the section is gone |
| W8 | While viewing, record requests and storage names | no `/api` call; no new storage name |
| W9 | Phone and desktop, light and dark | no sideways scroll; table headers read by the accessibility scan; 0 new serious or critical findings |
| W10 | Read the section's text | no "%", no `new:`, `kept:`, `sent:` |

## 9. Acceptance list

- [ ] Every number in every table equals a hand count on the invented example.
- [ ] Each bar sits in a table row that shows the same number.
- [ ] Level counts agree with the saved-ad list; unlock lines agree with "What to learn".
- [ ] No level reads stronger than the evidence ("at best" shown).
- [ ] No internal id and no percentage on screen.
- [ ] No AI call, no request, no new storage.
- [ ] All new words approved by the owner, or listed as DRAFT.
- [ ] Every break turned a test red.
- [ ] tsc, lint (0 errors, the same 3 old warnings), test, build and browser tests green.
- [ ] The owner looked at the section on a phone and on a computer.

## 10. Order of work

1. Owner: 0a and D1 to D5. 2. Tests K1, K2; fix 0b (own commit). 3. Tests U2 to U4, U6; D2 (own commit). 4. demand.ts with tests. 5. Words, assembly, view. 6. Browser tests. 7. Owner's look, then the wording.
