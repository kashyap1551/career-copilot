# Switching on the new features

For the owner. Written 2026-12-15 (CR-95). Every switch is off, and nothing below has been done.

There are three switches. Gap plans have none of their own: they are part of the Market view. Do them one at a time, in the order below, and check each before the next.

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

## 1. Market view (with gap plans)

**Before you switch it on, know this:**

- **Skill names missed their bar, and the new way is not tested yet.** CR-96's rules in code reached 32 of 50 (bar 45). CR-100 replaced them: one AI pass groups the skills of all saved ads, and code checks it and counts. Its paid test is prepared and **has not been run**: you type `CR100_GROUP_GO=yes npm run market:group-run` (cap $1; `-- --dry` first shows what it sends). Bars: 45 of 50 and at most 3 really wrong ([rounds/CR-100.md](rounds/CR-100.md)). Do not switch Market view on before it passes.
- **The screen words have no approval on record** (M1 to M66 in [market/WORDS-TO-APPROVE.md](market/WORDS-TO-APPROVE.md)). The two AI instructions were approved for test runs only. Approve or change them first.
- The privacy lines are already on the page, behind this switch. **One of them, PM2, was changed in CR-100 because the data flow changed (“Group the skills”), and it is DRAFT.** Approve it first ([market/WORDS-TO-APPROVE.md](market/WORDS-TO-APPROVE.md), CR-100 section).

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
- Open it and press "Group the skills" (one request for all saved ads; about 1 to 9 cents, see [market/CR-100-COST.md](market/CR-100-COST.md)): the skills the ads ask for, with counts. If a check of the AI's answer failed, the page says what was left out.
- On one ad, "Get advice for the gaps". Read every sentence: none may claim experience the CV does not show. In the test, three plans cost $0.039 together.
- Save a "This is wrong" note, reload: the note is still there.
- "Clear Market view": the page is empty again.
- Vercel **Logs**: one short line for each AI step, with no words from the CV or the ad.

## 2. Interview prep (needs the Market view on)

**Before you switch it on:**

- **The last run passed its blind rating** (the reviewer, an AI): 21 of 21 questions on topic, none claiming more than the CV shows. It used the same three CV and ad pairs as before. The reviewer also approved the AI instruction.
- **Still DRAFT:** the demo's hints, and the two sentences I21 and I22 ([interview/WORDS-TO-APPROVE.md](interview/WORDS-TO-APPROVE.md)).

**Set:** `INTERVIEW_ENABLED` = `true`, keep `MARKET_ENABLED` = `true`, then redeploy.

**Check, free:**

- `/v2/interview/demo`: three invented ads with 8 questions each. No page links to it; type the address.
- `/privacy`: the "Market view" section now ends with three paragraphs about interview prep.
- `MARKET_ENABLED=true INTERVIEW_ENABLED=true npm run smoke:live` says **SHIP**.

**Check, costs about 4 cents** (invented CV):

- In Market view, on one saved ad, "Prepare for the interview". Up to 8 questions appear, each point under a numbered line of your CV.
- Read each hint beside its line. It must not say more than the line.
- Reload: the questions are still there, and are not asked for again.

## 3. CV file check: not ready to switch on

Setting the variable today would leave the privacy page saying nothing about it. **First:**

1. Approve or change its words, A1 to A63 and AT1, AT2 ([ats/WORDS-TO-APPROVE.md](ats/WORDS-TO-APPROVE.md)).
2. A short build round puts AT1 and AT2 on `/privacy`. They are not there yet.
3. Say whether a page should link to it. None does, so a visitor would need the address.

**Then set:** `ATS_ENABLED` = `true`, then redeploy.

**Check, free** (no AI):

- `/v2/ats`: choose `fixtures/ats/good.pdf` from the project. It says 7 passed.
- Choose your own CV. Read "What the software sees". The file stays in your browser.
- `/privacy`: a "CV file check" section.

## To switch something off

Delete its variable and redeploy. Switching off the Market view switches interview prep off too. What visitors saved stays in their own browsers.

## After any switch

The README says all of these are switched off. Ask for a round that brings it up to date.
