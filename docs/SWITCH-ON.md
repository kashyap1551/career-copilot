# Switching on the new features

For the owner. Written 2026-12-15 (CR-95), reordered in CR-103. **State (CR-114): `ATS_ENABLED`, `INTERVIEW_ENABLED` and `GAPS_ENABLED` are all `true` on the live site, since 15 Dec 2026 (confirmed by the owner on 16 Dec 2026, CR-114): advice for the gaps, interview prep and the CV file check are live. The Market view (`MARKET_ENABLED`) is off.** The steps below are the record of how the three were switched on, and how to check or undo each. Before they were set, the live site was checked with every switch off: `npm run smoke:live` said **SHIP**, 62 of 62 ([rounds/CR-103.md](rounds/CR-103.md)). With the three on, type `ATS_ENABLED=true INTERVIEW_ENABLED=true GAPS_ENABLED=true npm run smoke:live`.

There are four switches (CR-101). **Three work on one checked ad and need nothing else** (`ATS_ENABLED`, `INTERVIEW_ENABLED`, `GAPS_ENABLED`). **The fourth, the Market view (`MARKET_ENABLED`), stays off:** it was built and tested twice, failed its skill-names bar both times, and is not being shipped (section 4). Do the three one at a time, in the order below, and check each before the next.

**The words come first.** [SWITCH-ON-WORDS.md](SWITCH-ON-WORDS.md) numbers every sentence the three switches show that was DRAFT (S1 to S130, with where each shows, the privacy lines and the two AI instructions). **The reviewer (an AI, not the owner) approved all of them on 2026-12-15**, with S24 to S26 in the reviewer's own words and the advice instruction S129 approved for the live site. A switch makes its sentences visible, and its privacy lines appear on `/privacy` at the next deployment; the Market view's words stay DRAFT.

## The variables, in the order to switch them on

Each is a Vercel environment variable, **Production only**. The value is exactly `true` (capital letters and spaces around it do no harm; anything else leaves the switch off). Each works only while `V2_ENABLED` is `true`, which it already is.

| Step | Name | Value | What it adds | Approve first (numbers in SWITCH-ON-WORDS.md) | Cost |
|---|---|---|---|---|---|
| 1 | `ATS_ENABLED` | `true` | the page `/v2/ats` and a link to it under a result; a "CV file check" section on `/privacy` | S27 to S89, S127, S128, S131, S133 | none: no AI, the file stays in the browser |
| 2 | `INTERVIEW_ENABLED` | `true` | "Interview prep" under a result; the example page `/v2/interview/demo`; its sentences on `/privacy` | S1, S22, S23, S26, S90 to S119, S120, S122 to S124, S126, S132, and S130 (the instruction, approved already) | about 4 cents for each set of questions |
| 3 | `GAPS_ENABLED` | `true` | "Advice for the gaps" under a result; its sentences on `/privacy` | S1 to S21, S24, S25, S120, S121, S123 to S125, S129, S132 | a few cents for each piece of advice |

Why this order: the file check uses no AI and sends nothing, so it is the safest first. Interview prep is next: its last run passed a blind rating (21 of 21 questions on topic) and its AI instruction is approved (S130). Advice comes last: its instruction (S129) was approved for a test run first and for the live site only on 2026-12-15, and it has the most sentences that were DRAFT.

**For each step:** add the variable (Settings, **Environment Variables**, name and value as in the table, Production only, save), then **Deployments**, the newest Production one, the **⋯** menu, **Redeploy**. A variable does nothing until the new deployment, and `/privacy` and the top bar change only then. Then do that step's checks below. To undo it, delete the variable and redeploy.

**After each step, the free live check** (read only: it opens the live site in a headless browser, blocks every write and every call to the site's `/api`, uses no access code and makes no AI call). Name, in front of the command, every switch that is on in Vercel by now, and no other:

| After | Type |
|---|---|
| step 1 | `ATS_ENABLED=true npm run smoke:live` |
| step 2 | `ATS_ENABLED=true INTERVIEW_ENABLED=true npm run smoke:live` |
| step 3 | `ATS_ENABLED=true INTERVIEW_ENABLED=true GAPS_ENABLED=true npm run smoke:live` |

Run it from a checkout of the same `main` that is deployed. The words in front make the check build its own copy with those switches on, to compare words with, and read them as what the live site must show: a switch not named must be off. It must say **SHIP**. It checks the pages `/v2/ats` and `/v2/interview/demo` (there, or "not found" when off), that `/v2/market` and `/v2/market/demo` still say "not found", that `/privacy` has exactly the sections and the sentences of the switches that are on and no Market view section, that each page's words equal the copy's, and an accessibility scan of each page that is on. Every earlier check (front page, demo, privacy) runs too. With every switch off (no words in front) it gave **SHIP, 80 of 80** on 2026-12-15. What the features say after a real check needs your access code and a few cents, so it stays in the by-hand checks below.

**Never set `MARKET_ENABLED`.** The Market view's words are not in the list and it is not ready.

## 0. First: what must already be true

**These should be set already** (version 2 is live with them). Look, do not change:

| Name | Value |
|---|---|
| `V2_ENABLED` | `true` |
| `OPENROUTER_API_KEY` | your key |
| `ACCESS_CODE` | your code |

**Leave these unset.** The privacy page names the model and the daily limits, so a changed value would make it wrong: `AI_PROVIDER`, `V2_MODEL`, `V2_DAILY_CHECK_CAP`, `MARKET_DAILY_CAP` (advice shares it; the page says 60), `INTERVIEW_DAILY_CAP` (the page says 40), `INTERVIEW_MAX_USD`, `LINK_READS_DAILY_CAP`.

**Also check at OpenRouter** that the live key has credit left, before step 2.

**Already checked (CR-103, 2026-12-15, main at e5fce84, every switch off, before the three were set):** `npm run smoke:live` says **SHIP** (62 of 62). `/v2/market`, `/v2/market/demo`, `/v2/ats` and `/v2/interview/demo` show "404 This page could not be found." (the web address answers with status 200 for these four, because the page has started to load when it decides; a person sees "not found"). `/privacy` has no "Market view" section.

## 1. CV file check (step 1: `ATS_ENABLED` = `true`)

**Before you set it:** the reviewer has approved S27 to S89, S127 and S128.

**Check, free** (no AI):

- `/v2/ats`: choose `fixtures/ats/good.pdf` from the project. It says 7 passed.
- Choose your own CV. Read "What the software sees". The file stays in your browser.
- `/privacy`: a "CV file check" section.
- After a check, the link "CV file check" under the result opens `/v2/ats`.
- `/v2/interview/demo` and `/v2/market`: still not found.
- `ATS_ENABLED=true npm run smoke:live` says **SHIP** (see "After each step" above; without the variable in front it reports different words, because your computer's copy has the switch off).

## 2. Interview prep, under a result (step 2: `INTERVIEW_ENABLED` = `true`)

**Before you set it:** the reviewer has approved S1, S22, S23, S26 (the reviewer's own words), S90 to S119 (the example page's hints), S120, S122 to S124 and S126. The AI instruction (S130) was approved on 2026-12-15 with hash `2a7cc0affc`; the text with hash `d748a5f7ec` was approved on 16 Dec 2026 (CR-116) and runs on the live site after the next merge.

**Check, free:**

- `ATS_ENABLED=true INTERVIEW_ENABLED=true npm run smoke:live` says **SHIP**.
- `/v2/interview/demo`: three invented ads with 8 questions each. No page links to it; type the address.
- `/privacy`: a section "Advice and interview questions under a result", before "The limits of a check", with the interview sentences. No "Market view" section.

**Check, costs about 4 cents** (invented CV; you type the access code):

- Check a job ad. Under the result: a tick with the privacy link, the line "This is shown only on this page…", "Interview prep" and "Prepare for the interview". Up to 8 questions appear, each point under a numbered line of your CV.
- Read each hint beside its line. It must not say more than the line.
- Reload: the questions are gone. Nothing was saved.
- Vercel **Logs**: one short line for each AI step, with no words from the CV or the ad.

## 3. Advice for the gaps, under a result (step 3: `GAPS_ENABLED` = `true`)

**Before you set it:** the reviewer has approved S1 to S21, S24, S25, S120, S121, S123 to S125 and the instruction S129 for live use. (S24 and S25 are the reviewer's own words: the old ones said "Market view".)

**Check, free:**

- `ATS_ENABLED=true INTERVIEW_ENABLED=true GAPS_ENABLED=true npm run smoke:live` says **SHIP**.
- `/privacy`: the same section, now with the advice sentences too.

**Check, costs a few cents** (invented CV; you type the access code):

- Check a job ad. Under the result: "Advice for the gaps" with the button "Get advice for the gaps". (With every must-have met, it says no must-have is missing.)
- Press it. Read every sentence: none may claim experience the CV does not show. The test cost $0.039 for three plans.
- Reload: the advice is gone. Nothing was saved.
- Vercel **Logs**: one short line for each AI step, with no words from the CV or the ad.

## 4. Market view: stays off

**Before you switch it on, know this:**

- **Skill names failed their bar twice.** CR-96's rules in code reached 32 of 50 (bar 45). CR-100's AI grouping, run by you, reached about 21 of 50 (bar 45), and the reviewer judged 7 really wrong (bar 3). **Do not switch it on yet.** CR-102 built version 2 (type every line first, group only the skills, show the lines in each group, let a person move or rename) and **its paid test has not been run**. It waits for your labels: open `private/label-sheet.html` (`npm run market:type-sheet` makes it again), label 40 lines, put the downloaded `cr102-labels.json` in `private/`, then `npm run market:type-run -- --dry` (free), then you type `CR102_TYPE_GO=yes npm run market:type-run` (cap $0.50). Bars: type right on 36 of 40, pairs agreement 85%, at most 2 lines wrongly called a skill ([rounds/CR-102.md](rounds/CR-102.md)). Do not switch Market view on before it passes. (CR-100's own script, `CR100_GROUP_GO=yes npm run market:group-run`, still exists and has not been run again.)
- **The Market view's own screen words have no approval on record** (M1 to M66 except the advice sentences the reviewer approved for `GAPS_ENABLED` on 2026-12-15, and the CR-102 words H1 to H17, in [market/WORDS-TO-APPROVE.md](market/WORDS-TO-APPROVE.md)). The skill-typing instruction is DRAFT and has not passed its test. Approve or change them first.
- The privacy lines are already on the page, behind this switch. **One of them, PM2, was changed in CR-100 and again in CR-102 because the data flow changed (all must-have and nice-to-have lines are sent, to type them and group the skills), and it is DRAFT.** Approve it first ([market/WORDS-TO-APPROVE.md](market/WORDS-TO-APPROVE.md), CR-100 section).

**Set:** `MARKET_ENABLED` = `true`, then redeploy.

**Check, free:**

- The front page, on a computer: "Market view" in the top bar. A phone does not show the link.
- `/v2/market/demo`: the invented CV and 8 invented ads, and the line that says no AI is used.
- `/v2/market`: "No ads yet…", in a browser where you have saved none.
- `/privacy`: a "Market view" section, and the "Delete everything" sentence now names your Market view.
- `/v2/ats` and `/v2/interview/demo`: still not found.
- `MARKET_ENABLED=true npm run smoke:live` says **SHIP**. (Without the first part it reports different words, because your computer's copy has the switch off.)

**Check, costs a few cents** (use an invented CV):

- Check a job ad, then press "Add to Market view". It says "Added to Market view." Nothing is sent yet.
- Open it and press "Group the skills" (one request for all saved ads; about 1 to 9 cents, see [market/CR-100-COST.md](market/CR-100-COST.md)): the skills the ads ask for, with counts, the ad lines inside each group, and years, degrees and languages counted on their own. A line can be moved to another group and a group renamed; both stay in your browser. If a check of the AI's answer failed, the page says what was left out.
- On one ad, "Get advice for the gaps". Read every sentence: none may claim experience the CV does not show. In the test, three plans cost $0.039 together.
- Save a "This is wrong" note, reload: the note is still there.
- "Clear Market view": the page is empty again.
- Vercel **Logs**: one short line for each AI step, with no words from the CV or the ad.

## To switch something off

Delete its variable and redeploy. What visitors saved stays in their own browsers. The three single-ad switches save nothing in the browser.

## All together

`GAPS_ENABLED`, `INTERVIEW_ENABLED` and `ATS_ENABLED` can all be on, in any mix, with `MARKET_ENABLED` unset: each shows only its own part under the result and its own sentences on `/privacy`. If you ever do switch the Market view on, advice and interview questions are then asked in it, not under the result, and the Market view's own sentences replace the new section.

## After any switch

The README says what is live (CR-114): advice for the gaps, interview prep and the CV file check; the Market view is off. Change the README in the same round as a switch.
