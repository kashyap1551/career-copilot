# Switching on the new features

For the owner. Written 2026-12-15 (CR-95). Every switch is off, and nothing below has been done.

There are four switches now (CR-101). **Three work on one checked ad and need nothing else** (`GAPS_ENABLED`, `INTERVIEW_ENABLED`, `ATS_ENABLED`). **The fourth, the Market view (`MARKET_ENABLED`), stays off:** it was built and tested twice, failed its skill-names bar both times, and is not being shipped (section 4). Do them one at a time, in the order below, and check each before the next. Each needs only `V2_ENABLED`.

## How to set a variable in Vercel

1. The project, then **Settings**, then **Environment Variables**.
2. Add the name and the value exactly as written here. Choose **Production** only. Save.
3. **Deployments**, the newest Production one, the **⋯** menu, **Redeploy**. A variable does nothing until a new deployment.

## 0. First, with every switch still off

Only `main` deploys, so the work has to be merged into `main` (the reviewer's pull request) before any switch can do anything.

**These should be set already** (version 2 is live with them). Look, do not change:

| Name | Value |
|---|---|
| `V2_ENABLED` | `true` |
| `OPENROUTER_API_KEY` | your key |
| `ACCESS_CODE` | your code |

**Leave these unset.** The privacy page names the model and the daily limits, so a changed value would make it wrong: `AI_PROVIDER`, `V2_MODEL`, `V2_DAILY_CHECK_CAP`, `MARKET_DAILY_CAP`, `INTERVIEW_DAILY_CAP`, `INTERVIEW_MAX_USD`, `LINK_READS_DAILY_CAP`.

**Check on the live site after the merge** (free; have `main` checked out on your computer):

- `npm run smoke:live` says **SHIP**.
- These four addresses say the page is not found: `/v2/market`, `/v2/market/demo`, `/v2/interview/demo`, `/v2/ats`.
- `/privacy` has no "Market view" section.

**Also check at OpenRouter** that the live key has credit left.

## 1. Advice for the gaps, under a result (own switch)

**Before you switch it on:**

- **Still DRAFT:** the heading and one sentence on the screen (U1, U2) and the privacy words AS-H, AS1, AS3 to AS6 ([market/WORDS-TO-APPROVE.md](market/WORDS-TO-APPROVE.md), section "CR-101"). Approve or change them first: they are on `/privacy` the moment the switch is on.
- The advice itself is the Market view's gap advice, with the same AI instruction and the same code checks. Its test cost $0.039 for three plans.

**Set:** `GAPS_ENABLED` = `true`, then redeploy. `MARKET_ENABLED` stays unset.

**Check, free:**

- `/privacy`: a section "Advice and interview questions under a result", before "The limits of a check". No "Market view" section.

**Check, costs a few cents** (invented CV):

- Check a job ad. Under the result: a tick with the privacy link, the line "This is shown only on this page…", and "Advice for the gaps" with the button "Get advice for the gaps". (With every must-have met, it says no must-have is missing.)
- Press it. Read every sentence: none may claim experience the CV does not show.
- Reload: the advice is gone. Nothing was saved.

## 2. Interview prep, under a result (own switch)

**Before you switch it on:**

- **The last run passed its blind rating** (the reviewer, an AI): 21 of 21 questions on topic, none claiming more than the CV shows. The reviewer also approved the AI instruction. It is unchanged.
- **Still DRAFT:** the demo's hints, I21 and I22 ([interview/WORDS-TO-APPROVE.md](interview/WORDS-TO-APPROVE.md)), and the privacy words AS-H, AS2 to AS5 and AS7 ([market/WORDS-TO-APPROVE.md](market/WORDS-TO-APPROVE.md), section "CR-101").

**Set:** `INTERVIEW_ENABLED` = `true`, then redeploy. It no longer needs `MARKET_ENABLED`.

**Check, free:**

- `/v2/interview/demo`: three invented ads with 8 questions each. No page links to it; type the address.
- `/privacy`: the same new section, with the interview sentences.

**Check, costs about 4 cents** (invented CV):

- Check a job ad. Under the result, "Interview prep" and "Prepare for the interview". Up to 8 questions appear, each point under a numbered line of your CV.
- Read each hint beside its line. It must not say more than the line.
- Reload: the questions are gone. Nothing was saved.

## 3. CV file check (own switch, no AI)

**Before you switch it on:**

1. Approve or change its words, A1 to A63 ([ats/WORDS-TO-APPROVE.md](ats/WORDS-TO-APPROVE.md)) and AT1, AT2 ([market/WORDS-TO-APPROVE.md](market/WORDS-TO-APPROVE.md), section "CR-101"). AT1 and AT2 are now on `/privacy`, behind this switch.
2. The result of a check now links to it (the words "CV file check"), only while the switch is on.

**Set:** `ATS_ENABLED` = `true`, then redeploy.

**Check, free** (no AI):

- `/v2/ats`: choose `fixtures/ats/good.pdf` from the project. It says 7 passed.
- Choose your own CV. Read "What the software sees". The file stays in your browser.
- `/privacy`: a "CV file check" section.
- After a check, the link "CV file check" under the result opens `/v2/ats`.

## 4. Market view: stays off

**Before you switch it on, know this:**

- **Skill names failed their bar twice.** CR-96's rules in code reached 32 of 50 (bar 45). CR-100's AI grouping, run by you, reached about 21 of 50 (bar 45), and the reviewer judged 7 really wrong (bar 3). **Do not switch it on yet.** CR-102 built version 2 (type every line first, group only the skills, show the lines in each group, let a person move or rename) and **its paid test has not been run**. It waits for your labels: open `private/label-sheet.html` (`npm run market:type-sheet` makes it again), label 40 lines, put the downloaded `cr102-labels.json` in `private/`, then `npm run market:type-run -- --dry` (free), then you type `CR102_TYPE_GO=yes npm run market:type-run` (cap $0.50). Bars: type right on 36 of 40, pairs agreement 85%, at most 2 lines wrongly called a skill ([rounds/CR-102.md](rounds/CR-102.md)). Do not switch Market view on before it passes. (CR-100's own script, `CR100_GROUP_GO=yes npm run market:group-run`, still exists and has not been run again.)
- **The screen words have no approval on record** (M1 to M66 and the CR-102 words H1 to H17 in [market/WORDS-TO-APPROVE.md](market/WORDS-TO-APPROVE.md)). The two AI instructions were approved for test runs only. Approve or change them first.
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

The README says all of these are switched off. Ask for a round that brings it up to date.
