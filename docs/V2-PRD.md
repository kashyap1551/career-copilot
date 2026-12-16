# Career Co-pilot v2: product requirements

Written by the reviewer, 2026-12-06. **The owner's mandate, in chat, 2026-12-06:** build a really good version, and forget dates; quality comes before time.

## Numbers that moved (added in CR-111, 2026-12-16)

This plan is kept as it was written; nothing below it is rewritten. Where the build or the results differ from a number or a promise in it, the difference is here.

| In this plan | As built or measured | Where it is recorded |
|---|---|---|
| Section 5: budget at most 15,000 tokens a pair | The most in one pair was 21,750 tokens: the bar was not met. The answer was a hard cap of 35,000 tokens per check; a check costs about 4 to 15 US cents | docs/v2/SET-2-RESULTS.md ("The bars"), docs/rounds/CR-60.md (item 5) |
| Section 4.8: compare `qwen/qwen3.8-27b` and `openai/gpt-oss-120b` | No model met every bar in Day 0; the app runs Claude Sonnet 5.5 through OpenRouter | docs/DECISIONS.md (2026-12-08, CR-60 A5) |
| Section 4.5: the top of the report holds 3 strengths and 3 gaps | Not built as lists. The top shows the verdict, "You meet X of Y must-have requirements" and the counts, then each requirement with its CV line | lib/v2/live/wording.ts (LIVE_HEADLINE) |
| Section 5: ad reading, matching and verdict bars | All met in the SET-2 run, except the budget bar above | docs/v2/SET-2-RESULTS.md |
| Section 2: 0 of 0 must-haves, 24 skills dropped, 7,000 px down a 9,000 px page, 23 skill boxes | The owner's own test of the first version, in chat, 2026-12-06. No saved file holds the counts (it used his own CV); they are not re-checkable and are left as written | docs/rounds/CR-82-report.md cites this section as the source |

## 1. Press release (Working Backwards)
**Career Co-pilot tells you, requirement by requirement, whether a job fits you, and proves it with your own CV.**

Students and early-career people apply to many roles: product, working student, founder's office, analyst, engineering. Career Co-pilot reads any job ad, in English or German: the must-haves, the nice-to-haves and the work you would actually do. It judges each requirement against your CV and quotes the line that proves it. When an ad gives too little to judge, it says so instead of guessing. In about a minute you get:
- a verdict
- your strongest proof
- your real gaps
- CV bullets for this ad

**FAQ**
- **How is this different from pasting both texts into a chatbot?** Every "met" points to a line of your CV, and code checks that the line exists and says what is claimed. Nothing is graded without evidence.
- **What happens to my CV?** The same as v1: it is read by an AI service only when you press the button. No analytics, no cookies.
- **Is it for PM roles too?** Yes. v1 only matched listed hard skills; v2 also judges experience, education, qualities and the daily work.

## 2. What v1 got wrong (the owner's test, 2026-12-06)
His CV against a real working student PM ad (Quantum-Systems):
1. **"Fit: Strong" with 0 of 0 must-haves and 0 of 1 nice-to-haves met.** A verdict without evidence.
2. **One requirement read from a full ad.** Tasks, education, qualities and "good English" were missed or set aside.
3. **24 real skills dropped** (JavaScript, SQL, Git, HubSpot and others). The PDF wrapped lines, and the AI cited the neighbouring line.
4. **Noise kept as skills:** "Pick and pack", "Medium", "CSV export".
5. **Facts in the CV were ignored:** "English (fluent)" and the country stayed "not judged".
6. **Some characters were lost in PDF reading** (opening brackets, some colons).
7. **The result started about 7,000 px down a 9,000 px page,** under 23 repeated skill boxes and walls of small text.

## 3. Principles (never cut)
1. **No verdict without evidence:** fewer than 3 judged requirements gives "Not enough in this ad to judge".
2. **Every "met" or "partly" cites a CV line,** checked by code.
3. **Nothing is dropped silently:** what code rejects is shown as "couldn't confirm", with one click to keep it.
4. **Results first:** the answer is at the top; details are below, folded.
5. **Plain words:** one privacy note, no internal terms.
6. **The privacy promise is unchanged.**

## 4. The new model
### 4.1 CV reading
- **Code turns the text into logical lines first:**
  - join lines a PDF wrapped
  - keep bullets and headings apart
  - repair characters lost in reading where the PDF text layer has them
- **The AI returns** sections (experience with role, organisation and dates; projects; education; skills; languages with levels; location), each citing logical line ids.
- **The profile fills itself** with languages and levels, country or city, total years where there are dates, and education level. The user can edit all of it.
- **Skills show as compact chips,** grouped (tools, methods, domains). Never one box per skill.

### 4.2 Ad reading
- **Requirements in three groups,** each with a type and the ad's own quote (code checks the quote is in the ad):
  - **groups:** must-haves, nice-to-haves, tasks (what you would do)
  - **types:** tool or hard skill, experience, education, quality, language, logistics
- **Logistics become a facts strip** compared with the profile: location, hours, duration, start, contract, language.

### 4.3 Matching
- **Each requirement gets one status:** met, partly, missing or can't tell. Each status has CV line ids and a one-sentence reason.
- **Hard skills in the vocabulary keep the code match.** The AI judges the rest.
- **Code refuses a "met" or "partly"** whose line id does not exist, or whose cited words are not in that line.

### 4.4 Verdict (code; starting values, calibrated in the eval)
- **Qualities are never counted (amended in CR-45).** A requirement of type quality (curious, structured, a team player) is not judged and not scored, in any group. The report lists them apart: "Your CV can't show these. Show them in your letter or interview." (DRAFT)
- **Scoring:** must-haves that are not qualities count met as 1, partly as 0.5, missing as 0; "can't tell" is left out.
- **Not enough to judge** when fewer than 3 requirements are judged in total, or no must-have is judged, or fewer than half of the must-haves that are not qualities are judged (the coverage rule, CR-45). An ad with no such must-have also gives "Not enough to judge".
- **Long shot** when a logistics blocker exists (required language level, place, permit), or the score is below 40%.
- **Stretch** from 40%, **Good** from 65%, **Strong** from 85% with no blocker.
- **Nice-to-haves and tasks** never change the level. They show as strengths and gaps.

### 4.5 The report (results first)
1. **The top:**
   - the verdict and one line of why
   - "X of Y must-haves"
   - 3 strengths, each with its CV line
   - 3 gaps
   - the next actions: tailor bullets, prepare for the interview
2. **The requirements in two columns,** "The ad asks" and "Your proof", grouped as must-haves, nice-to-haves and tasks.
3. **The facts strip.**
4. **CV bullets, the interview pack, and save.**

### 4.6 Flow
- **Three steps, each its own screen:** 1 Your CV (with a compact, editable profile), 2 The job ad, 3 The result. A progress bar, Back and Next. The result opens at its top.
- **A returning user** with a saved profile starts at step 2.

### 4.7 Design
- **A new visual system:**
  - a clear type scale and hierarchy
  - few boxes
  - colour only for status
  - light and dark
  - a 390 px phone
  - axe clean
- **The reviewer makes the mockups first,** then the builder builds them.

### 4.8 Models
- **Compare blind:** `qwen/qwen3.8-27b` and `openai/gpt-oss-120b`, in the Day 0 test, for each task (CV reading, ad reading, matching).
- **The model names stay in one config file.**

## 5. The quality bar (eval, fixed before each counted run)
- **The set:**
  - 12 real ads: product management, working student, founder's office, analyst and engineering
  - at least 3 of them in German
  - 3 CVs: the owner's test CV, an invented analyst and an invented developer
- **Ad reading:**
  - at least 90% of the key's requirements found
  - at most 2% invented
  - must or nice right in at least 90%
  - at least 80% of tasks found
- **Matching:**
  - the status agrees with the key in at least 75% of cases
  - "has evidence" or "has none" agrees in at least 90%
  - after the code check, every "met" or "partly" cites a valid line
- **Verdict:**
  - the same level as the key in at least 80% of pairs, and within one level in all of them
  - and better than a baseline that always answers the most common key level (CR-45)
  - never a verdict with fewer than 3 judged requirements
- **Budget:** at most 15,000 tokens and 90 seconds a pair on the free plan.

## 6. Kept from v1, on v2 data
Privacy, the demo (rebuilt on v2 output), saved ads and the applications board, what to learn, CV bullets (from met requirements), the interview pack, the LinkedIn link, the plans page.

## 7. Cut order (first to cut)
1. The interview pack rework: wire the v1 pack to v2 data instead.
2. The roadmap report and the analytics page.
3. The tasks group: keep must-haves and nice-to-haves.

Never cut: section 3, the eval bars, the results-first layout.

## 8. Rounds
1. **CR-44:** Day 0. Can a free model read PM-type ads into the three groups and judge them against a CV with valid citations? Two models, blind.
2. **CR-45:** CV reading v2.
3. **CR-46:** ad reading, matching and the verdict, in the app.
4. **CR-47:** the new flow and report, from the reviewer's mockups.
5. **CR-48:** bullets, the pack, what to learn and the demo on v2.
6. **CR-49:** the full eval on v2, and a case study chapter on what the owner's test showed and what changed.
