# v2 sentences a person can read: all DRAFT until the owner approves them

New or changed sentences of v2 rounds. Each stays DRAFT until approved.

On 2026-12-08 the owner approved every sentence a visitor can see with the switch on: [GO-LIVE-WORDING.md](GO-LIVE-WORDING.md) is the record of those, also where a row here still says DRAFT.

| Round | Where | Sentence | State |
|---|---|---|---|
| CR-45 | docs/V2-PRD.md 4.4 (the report's list of qualities, built in a later round) | Your CV can't show these. Show them in your letter or interview. | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_TITLE) | Career Co-pilot, version 2 | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_LEDE) | Version 2 is built one step at a time. This round: the CV step. | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_STEPS) | Your CV / The job ad / The result | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_NEXT_ROUND) | Next round. | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_BACK) | Back | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_NEXT) | Next | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_PROFILE_TITLE) | Your profile | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_PROFILE_NOTE) | Filled from your CV. Change anything that is not right. | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_PLACE) | Place | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_YEARS) | Years of work | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_EDU_DONE) | Education completed | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_EDU_NOW) | Education in progress | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_LANGUAGES) | Languages | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_LANGUAGE) | Language | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_LEVEL) | Level | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_ADD_LANGUAGE) | Add a language | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_REMOVE) | Remove | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_SKILLS_TITLE) | Your skills | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_GROUP_NAMES) | Tools / Methods / Domains | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_NO_SKILLS) | No skill was found in the skills part of your CV. | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_KEPT) | kept by you | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_YOUR_WORD) | your word | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_UNCONFIRMED_TITLE) | Couldn't confirm | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_UNCONFIRMED_NOTE) | The reading named these, but the lines it cited do not show them. Nothing is dropped: keep the ones that are right. | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_KEEP) | Keep | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_EXPERIENCE_TITLE) | Experience and projects | DRAFT |
| CR-45 | /v2 (`lib/v2/wording.ts` V2_READ_SUMMARY) | {n} skill(s) confirmed, {m} to check. | DRAFT |
| CR-45 | /v2 page title and description (`app/v2/page.tsx`) | Career Co-pilot, version 2: your CV. / The CV step of version 2. | DRAFT |
| CR-45 | /v2 (`app/v2/V2Flow.tsx`) | Steps, Your CV, Back, Next headings and labels that repeat the words of the live page ("Send for reading", the privacy notice and the tick) are the existing approved words, unchanged. | existing |
| CR-45b | /v2 (`lib/v2/wording.ts` V2_WORD_TITLE) | Kept without a line | DRAFT |
| CR-45b | /v2 (`lib/v2/wording.ts` V2_WORD_NOTE) | These are your word: they show on your profile and never count as proof. Point to the line of your CV that holds the words, and they count. | DRAFT |
| CR-45b | /v2 (`lib/v2/wording.ts` V2_PICK_LINE) | Pick the line | DRAFT |
| CR-45b | /v2 (`lib/v2/wording.ts` V2_PICK_NONE) | Choose a line | DRAFT |
| CR-45b | /v2 (`lib/v2/wording.ts` V2_PICK_WRONG) | That line does not hold these words. | DRAFT |
| CR-47 | matching step, the reason of a requirement the CV does not show (`lib/v2/cantTellRule.ts` NOT_FOUND_ON_CV) | Not found on your CV. | APPROVED by the owner 2026-12-07 (CR-54 A, Q5) |
| CR-47 | the AI's instruction of the evidence step (`lib/v2/promptsD.ts` MATCH_INSTRUCTIONS_D, hash in docs/rounds/CR-47-report.md) | An instruction to the AI, not a sentence a person reads. New text, so DRAFT until the owner approves it; used only by `npm run v2:match1` with `V2_MATCH_STEP=candidates` | DRAFT |
| CR-50 | matching step, the reason when a language is below the level the ad asks (`lib/v2/languageRule.ts` LANGUAGE_BELOW_REASON) | Your CV gives a lower level than the ad asks. | APPROVED by the owner 2026-12-07 (CR-54 A, Q5) |
| CR-52 | matching step, the reason when the CV states a logistics fact that fits (`lib/v2/logisticsRule.ts` LOGISTICS_REASONS.met) | Your CV states this and it fits. | APPROVED by the owner 2026-12-07 (CR-54 A, Q5) |
| CR-52 | matching step, the reason when the CV places the person in the same country, not in the place the ad asks for (LOGISTICS_REASONS.partly) | Your CV places you in the same country, not in the place the ad asks for. | APPROVED by the owner 2026-12-07 (CR-54 A, Q5) |
| CR-52 | matching step, the reason when the CV states a logistics fact that does not fit (LOGISTICS_REASONS.missing) | Your CV states something that does not fit this. | APPROVED by the owner 2026-12-07 (CR-54 A, Q5) |
| CR-52 | matching step, the reason when the CV does not state the logistics fact (LOGISTICS_REASONS.cant_tell) | Your CV does not say. | APPROVED by the owner 2026-12-07 (CR-54 A, Q5) |
| CR-52 | the AI's instructions of the next test set (`lib/v2/promptsE.ts` CV_INSTRUCTIONS_E, AD_INSTRUCTIONS_E, MATCH_INSTRUCTIONS_E, hash 6d8412d24b) | An instruction to the AI, not a sentence a person reads. New text, so DRAFT until the owner approves it; used only by `npm run v2:set2`. | DRAFT |
| CR-53 | matching step, the reason when a requirement is a quality and code sets it to can't tell (`lib/v2/qualityRule.ts` QUALITY_REASON) | A CV cannot show a quality. | APPROVED by the owner 2026-12-07 (CR-54 A, Q5) |
| CR-53 | the AI's instructions of the next test set (`lib/v2/promptsF.ts` MATCH_INSTRUCTIONS_F; CV and ad texts are CR-52's; hash 8e039e2f62 after CR-54 B): the rule for partly against missing by type | An instruction to the AI, not a sentence a person reads. New text, so DRAFT until the owner approves it; used only by `npm run v2:set2`. Replaces the status lines for partly and missing and Day 0B's two bullets; the full text is in docs/rounds/CR-53-report.md. | APPROVED by the owner 2026-12-07 with CR-54 part B's two changes (the skills-line rule removed, the built-in example now about experience) |
| CR-53 | matching step, the reason when the CV states hours that overlap the ad's without covering them (`lib/v2/logisticsRule.ts` HOURS_PARTLY_REASON) | Your CV states hours that fit only in part. | APPROVED by the owner 2026-12-07 (CR-54 A, Q5) |
| CR-54 | the daily cap of checks is reached (`lib/v2/live/wording.ts` DAILY_CAP_REACHED, answer of POST /api/v2/check) | The daily limit of checks for this site is reached. Try again tomorrow. | DRAFT (shown only when V2_ENABLED is on) |
| CR-54 | the check cannot be asked, the key is not set (MISSING_SETTINGS) | The server is missing its AI settings. Check OPENROUTER_API_KEY. | DRAFT (shown only when V2_ENABLED is on) |
| CR-54 | the switch is off: the route answers as if it did not exist (NOT_AVAILABLE) | Not available. | DRAFT (shown only when V2_ENABLED is on) |
| CR-54 | the credits stop on 402 and 403 (`lib/v2/live/config.ts` CREDITS_USED_UP; the owner's own words in the round file) | The AI credits for this site are used up for now. Try again later. | APPROVED: the owner's own words (docs/rounds/CR-54.md part C) |
| CR-54 | the reason of a row whose cited CV line does not show it (UNCONFIRMED_REASON) | The AI named a CV line that does not show this, so it is not counted. | DRAFT (shown only when V2_ENABLED is on) |
| CR-54 | the reason of a requirement the AI gave no answer for (NO_ANSWER_REASON) | The AI gave no answer for this. | DRAFT (shown only when V2_ENABLED is on) |
| CR-54 | the live page, title and lead (LIVE_TITLE, LIVE_LEDE) | Career Co-pilot / Add your CV, paste a job ad, and see where you stand, requirement by requirement. | DRAFT (shown only when V2_ENABLED is on) |
| CR-54 | the live page, the ad box and the buttons (LIVE_AD_LABEL, LIVE_NEXT_AD, LIVE_CHECK, LIVE_CHECKING, LIVE_AGAIN, LIVE_AD_PROBLEM) | The job ad (paste the text) / Next: the job ad / Check my fit / Checking… / Check another ad / Paste the job ad first. | DRAFT (shown only when V2_ENABLED is on) |
| CR-54 | PRIVACY, shown only when the switch is on: the notice at "Check my fit" (LIVE_INFO). Not on the /privacy page yet (CR-54 report) | When you press “Check my fit”, your CV lines and the job ad are sent to OpenRouter and on to the company that runs the AI model. Each request asks for no data collection and for Zero Data Retention. Nothing is stored on this site's server. | DRAFT (shown only when V2_ENABLED is on) |
| CR-54 | PRIVACY, shown only when the switch is on: the tick (LIVE_TICK) and its reminder (LIVE_TICK_NEEDED) | I understand that my CV lines and the job ad are sent to OpenRouter and to the company that runs the AI model, which reads them and answers. / Tick the box first, so we know you agree to the text being sent. | DRAFT (shown only when V2_ENABLED is on) |
| CR-54 | the report, headings and notes (LIVE_VERDICT_TITLE, LIVE_REQUIREMENTS_TITLE, LIVE_CITED, LIVE_BLOCKER, LIVE_QUALITIES_TITLE, LIVE_QUALITIES_NOTE, LIVE_HINTS) | Where you stand / Requirement by requirement / Your CV lines / A must-have language or logistics requirement is missing. / What a CV can't show / Your CV can't show these. Show them in your letter or interview. / Lines that may hint at it | DRAFT (shown only when V2_ENABLED is on) |
| CR-54 | the report, the counts line (LIVE_VERDICT_LINE) and the left-out note (LIVE_DROPPED) | Of 4 must-have requirements: 2 met, 1 partly, 1 missing; 0 could not be judged. / 1 requirement the AI listed could not be found in the ad and was left out. | DRAFT (shown only when V2_ENABLED is on) |
| CR-54 | the report, the status words and group words (LIVE_STATUS, LIVE_GROUPS) | Met / Partly / Missing / Can't tell / Couldn't confirm; Must-have / Nice to have / Task | DRAFT (shown only when V2_ENABLED is on) |
| CR-55 | the v2 report, the small label on a reason the AI wrote and on a reason code wrote (`lib/v2/live/wording.ts` LIVE_BY_AI, LIVE_BY_RULE; shown by `app/v2/LiveRowView.tsx`) | Written by AI / Checked by code (CR-56 A: was "Rule", the reviewer's answer to CR-55's question) | DRAFT (shown only when V2_ENABLED is on) |
| CR-56 | the job link: the two sentences the round gave (`lib/joblink/messages.ts` LINK_BLOCKED, LINK_NOT_AN_AD) | This site doesn't let us read its job pages. Copy the ad's text and paste it here instead. / This page doesn't look like a job ad. Paste the ad's text instead. | DRAFT (round's own words; shown with the link feature) |
| CR-56 | the job link: one sentence for each other way a read stops (LINK_BAD, LINK_UNREACHABLE, LINK_MISSING, LINK_SLOW, LINK_TOO_BIG, LINK_NOT_PAGE, LINK_DAILY) | That link can't be opened here. Paste the ad's text instead. / We couldn't open that page. Paste the ad's text instead. / The site says that page isn't there. Paste the ad's text instead. / That page took too long to answer. Paste the ad's text instead. / That page is too big to read here. Paste the ad's text instead. / That link isn't a web page we can read. Paste the ad's text instead. / Reading links is used up for today. Paste the ad's text instead. | DRAFT |
| CR-56 | the ad box: the label of the v2 box (LINK_AD_LABEL, used as LIVE_AD_LABEL), the placeholder of both boxes (LINK_AD_PLACEHOLDER; v1 had "Paste the job ad here…", v2 had "The job ad (paste the text)") | The job ad (paste the text, or its link) / Paste the job ad's text, or its link, here… | DRAFT |
| CR-56 | the ad box, buttons and notes (LINK_READ_BUTTON, LINK_READING, LINK_TEXT_READ, LINK_NEEDS_READING) | Read this link / Reading the link… / This is the text we read from the link. Check it and change what you like. Nothing has gone to the AI yet. / That is a link. Press “Read this link” first, to see the text we read from it. | DRAFT |
| CR-56 | PRIVACY, shown under the ad box while a link is in it (LINK_READ_PRIVACY). On /privacy with the switch on since CR-62 | If you paste a link, our server opens that page to read the ad. It does not store the link or the page. The job site sees our server's request, not your address. | APPROVED by the owner 2026-12-08 (CR-62: it is J1 below) |
| CR-60 | the check stopped before it could pass its token cap (`lib/v2/live/wording.ts` TOKEN_CAP_REACHED, answer of POST /api/v2/check, status 413) | This check stopped before it finished, to keep its cost down. Trying again may work. (CR-61b: was "... A shorter job ad may help.") | APPROVED by the owner 2026-12-08 (CR-62) |
| CR-60 | the v2 page: "Delete everything saved on this device", its question, its buttons and its "done" lines (`app/SavedControls.tsx`, `app/deleteAll.ts`) | Version 1's words, unchanged, now also on version 2 | existing, approved |
| CR-62 | /privacy with the switch on, two headings (`lib/privacy/messagesV2.ts` V2_HEADING_LIMITS, V2_HEADING_LINK) | The limits of a check / Reading a job link | DRAFT (shown only when V2_ENABLED is on) |
| CR-62 | version 2's CV step: a PDF of more than 20 pages, or a file far over the limit (`lib/v2/live/wording.ts` LIVE_CV_FILE_TOO_LONG): version 1's file sentence with version 2's number | This CV is too long. The limit is 20 pages or 8,000 characters. | DRAFT (shown only when V2_ENABLED is on) |
| CR-62b (found while listing; on the page since CR-54) | version 2's CV step, under the file button (`app/v2/V2Live.tsx`) | The file is read on your device. Nothing is sent until you press “Check my fit”. | DRAFT (shown only when V2_ENABLED is on) |
| CR-62b (found while listing; on the page since CR-61b) | a CV or an ad over version 2's limit (`LIVE_CV_TOO_LONG`, `LIVE_AD_TOO_LONG`): version 1's sentences with version 2's number | Too long: {n} of 8,000 characters. / This ad is too long. The limit is 8,000 characters. | DRAFT (shown only when V2_ENABLED is on) |
| CR-62b (found while listing; on the page since CR-54) | the report, the verdict when too little can be judged (`lib/v2/verdict.ts`) | Not enough to judge | DRAFT (shown only when V2_ENABLED is on) |

## For /privacy at go-live (CR-58, brought up to date in CR-60)

APPROVED by the owner on 2026-12-08, word for word (CR-62 A2). Since CR-62 they are on `/privacy` when `V2_ENABLED` is on (`lib/privacy/messagesV2.ts`, `app/privacy/v2/page.tsx`); what each rests on is in `lib/privacy/facts.ts`, V2_SOURCES. With the switch off the page is unchanged.

### The check (version 2)

| No | Sentence | From the code | State |
|---|---|---|---|
| P1 | A CV file you choose is read on your device. When you press “Check my fit”, your numbered CV lines and the whole job ad go to our server, and from there to OpenRouter, which passes them to a company that runs the AI model (Claude Sonnet 5.5). | `app/v2/V2Live.tsx`, `lib/v2/live/openrouterModel.ts`, `config.ts` (V2_MODEL) | APPROVED 2026-12-08 |
| P2 | Before that, an automatic check takes email addresses, most phone numbers and some web links out of your CV lines. It can miss some formats, and it does not remove your name or address. Our server checks the lines again and refuses them if it still finds one. The job ad is not cleaned: an email address or phone number in it is sent as it is. | `lib/v2/cvLines.ts`, `lib/schemas/cv.ts`, `lib/v2/live/handler.ts` | APPROVED 2026-12-08 |
| P3 | One check asks the AI four times: twice to read your CV lines (once for what you have done, once for where you are, when you are available and any work permit your CV states), once to read the ad, and once to compare the ad's requirements with your CV lines. | `lib/v2/live/pipeline.ts` (CR-60) | APPROVED 2026-12-08 |
| P4 | Every one of these requests asks OpenRouter for no data collection and for Zero Data Retention. | `config.ts` PROVIDER_OPTIONS | APPROVED 2026-12-08 |
| P5 | If an answer comes back in the wrong form, our server asks that step once more, with the same text and the first answer, unless that could take the check past its limit. After an error or a busy answer it does not ask again by itself. | `lib/v2/callModel.ts`, `maxRetries: 0`, `pipeline.ts` | APPROVED 2026-12-08 |
| P6 | Our server code keeps nothing from a check: no database, no file, no cache. The result is shown on the screen and is not saved. | `lib/v2/live/handler.ts`, `app/v2/V2Live.tsx` | APPROVED 2026-12-08 |
| P7 | Each time our server asks the AI, it logs one short line: which step it was, which model, which version of our instructions, whether it worked and any error number, how long it took, the amount of text sent and received (counted in tokens), whether it had to ask twice, and the check's total so far. | `lib/v2/live/callLog.ts` (CR-60) | APPROVED 2026-12-08 |
| P7b | For each check it also logs one short line: the number of steps, the tokens and an estimated cost, or what went wrong. | `lib/v2/live/handler.ts` | APPROVED 2026-12-08 |
| P7c | These lines never hold your CV, the job ad, a name, a quote, your access code or your IP address. | `callLog.ts` (an allowlist), `handler.ts` | APPROVED 2026-12-08 |
| P7d | Our host, Vercel, keeps these logs for 1 hour on the plan we use. | https://vercel.com/docs/logs/runtime, read 2026-12-08 (as the CR-60 round file gives it; Claude Code did not open it) | APPROVED 2026-12-08 |
| P8 | Each running copy of our server answers at most 20 checks a day (the day starts at midnight UTC), so the site as a whole can answer more. A check that fails still counts. | `lib/v2/live/dailyCap.ts` (V2_DAILY_CHECK_CAP, default 20) | APPROVED 2026-12-08 |
| P10 | Before each step our server estimates the most that step could use. If that could take one check past 40,000 tokens (a token is a small piece of text), the check stops there, says so and shows no result. What was already sent stays sent. | `lib/v2/live/pipeline.ts`, `config.ts` LIVE_TOKEN_CAP (CR-60) | APPROVED 2026-12-08 |
| P9 | Two services receive your text from us: Vercel hosts our server, which receives it first, and OpenRouter passes it to the company that runs the AI model. | `app/api/v2/check/route.ts` | APPROVED 2026-12-08 |

### The job link

| No | Sentence | From the code | State |
|---|---|---|---|
| J1 | If you paste a link, our server opens that page to read the ad. It does not store the link or the page. The job site sees our server's request, not your address. (CR-56's sentence, already shown under the ad box) | `lib/joblink/readLink.ts` | APPROVED 2026-12-08 |
| J2 | Nothing is opened until you press “Read this link”. The text we read comes back into the box for you to check and change. It goes to the AI only if you then press “Check my fit”. | `app/linkRead.ts`, `app/v2/V2Live.tsx` | APPROVED 2026-12-08 |
| J3 | Our request says it comes from “CareerCopilot-LinkReader” and carries no cookie and no login. | `lib/joblink/guardedGet.ts` | APPROVED 2026-12-08 |
| J4 | Before opening a web page, our server reads the site's rules for automatic readers (robots.txt) and does not open a page they close. For Greenhouse and Lever links it asks their public job service instead. | `lib/joblink/readLink.ts`, `adapters.ts` | APPROVED 2026-12-08 |
| J5 | We do not open links to LinkedIn, Indeed, Glassdoor, StepStone, XING or Monster. | `lib/joblink/blockedSites.ts` | APPROVED 2026-12-08 |
| J6 | Our server keeps a site's robots.txt, under the site's name, in its memory for a while (up to 500 sites). It logs nothing about a link. | `lib/joblink/robots.ts`, `handler.ts` | APPROVED 2026-12-08 |
| J7 | Each running copy of our server reads at most 100 links a day, so the site as a whole can read more. | `lib/joblink/config.ts` (LINK_READS_DAILY_CAP, default 100) | APPROVED 2026-12-08 |

### Notes (not sentences for the page)

- **Left off the page with the switch on, because they stopped being true:** CLAIM_C1, C2, C3A, C3B, C13, C15, C17, C19, C6, C16, PROCESSORS_INTRO and the Groq facts U1 to U3b. Version 1's check cannot be reached then.
- **Facts not confirmed, so no sentence says them:** what OpenRouter keeps and its account logging setting; which companies serve the requests, where, and what they keep; the spending limit on the key.
- **The numbers** in P1 (the model), P8 and J7 are the defaults; a changed setting in Vercel changes the sentence. P10's 40,000 is fixed in the code. P10 says "could" because it is an estimate: it assumes about 3 characters a token, which is low for some scripts (Chinese or Japanese text, for example).

## CR-65: the new look of version 2 (approved by the owner 2026-12-08, CR-66)

From `lib/v2/live/wording.ts`. N is a number code counted.

| No | Words | Where | State |
|---|---|---|---|
| L1 | See how well you fit a job before you apply | the headline at the top of `/` | APPROVED 2026-12-08 |
| L2 | Add your CV and paste a job ad. You see where you stand, requirement by requirement, with lines from your own CV as proof. | under the headline | APPROVED 2026-12-08 |
| L3 | You meet N of N must-have requirements (one: "requirement") | the result's headline | APPROVED 2026-12-08 |
| L4 | Checked against your CV, line by line. | after the job's title and company | APPROVED 2026-12-08 |
| L5 | Must-haves met | the fit card | APPROVED 2026-12-08 |
| L6 | N met / N partly / N missing | the three number cards | APPROVED 2026-12-08 |
| L7 | Must-haves you meet | under "N met" | APPROVED 2026-12-08 |
| L8 | Must-haves you meet in part | under "N partly" | APPROVED 2026-12-08 |
| L9 | Must-haves you do not meet | under "N missing" | APPROVED 2026-12-08 |
| L10 | New check | the sidebar | APPROVED 2026-12-08 |
| L11 | Your fit | the sidebar | APPROVED 2026-12-08 |
| L12 | Proof, not a score | the sidebar's card | APPROVED 2026-12-08 |
| L13 | The CV lines shown with a match are your own, word for word. | the sidebar's card | APPROVED 2026-12-08 |
| L14 | Menu / Close menu / Main | read aloud only: the phone's menu buttons and the sidebar's name | APPROVED 2026-12-08 |

## CR-66: conditions of the job (approved by the owner 2026-12-08, CR-67)

From `lib/v2/live/wording.ts`.

| No | Words | Where | State |
|---|---|---|---|
| L15 | Conditions of the job | the heading beside the requirements, shown only when the ad has such a condition | APPROVED 2026-12-08 |
| L16 | These ask nothing of you, so they are not counted. | under that heading | APPROVED 2026-12-08 |

## CR-67: the sections below the tool (approved by the owner 2026-12-09, CR-72)

From `lib/v2/live/wording.ts` and, for L20, `fixtures/example-row.ts`. The sections' other words are already approved.

| No | Words | Where | State |
|---|---|---|---|
| L17 | Example: the job line and the CV line are made up. | over the example row, under "Proof, not a score" | APPROVED 2026-12-09 |
| L18 | Your CV stays yours | the privacy section's heading | APPROVED 2026-12-09 |
| L19 | Check your fit before you apply | the heading over the last "Check my fit" | APPROVED 2026-12-09 |
| L20 | Weekly reporting in SQL / Wrote the weekly sales report for three shops in SQL | the two made-up lines of the example row | APPROVED 2026-12-09 |

## CR-68: what the live check found (approved by the owner 2026-12-09, CR-72)

From `lib/v2/live/wording.ts`, `lib/joblink/messages.ts` (L24) and `lib/v2/concreteRule.ts` (L25).

| No | Words | Where | State |
|---|---|---|---|
| L21 | This doesn't look like a job ad. Check the text in the box before you run the check. | above "Check my fit", when the text does not look like an ad | APPROVED 2026-12-09 |
| L22 | No must-have requirements were found in this text, so there is nothing to count. Check that it is the job ad, with its requirements. | the result with no must-have, in place of the count sentence | APPROVED 2026-12-09 |
| L23 | It is {n} characters over. | after "This ad is too long. The limit is 8,000 characters." | APPROVED 2026-12-09 |
| L24 | To fit the limit, we left out: about the company, benefits, equal-opportunity and legal text, scam warnings. The requirements and tasks are kept. | after the "text we read from the link" note, only when something was left out; it names only what was left out | APPROVED 2026-12-09 |
| L25 | Too general to check against your CV: it names no skill, tool, language or document. | the reason on a "Can't tell" row, labelled "Checked by code" | APPROVED 2026-12-09 |

## CR-70: one more found while making the list (approved by the owner 2026-12-09, CR-72)

What still waits is in [../WORDS-TO-APPROVE.md](../WORDS-TO-APPROVE.md). From `lib/v2/live/wording.ts` (NOT_AVAILABLE, on the CR-54 row above).

| No | Words | Where | State |
|---|---|---|---|
| L26 | Not available. | step 2, only if the switch is turned off while version 2 is still open in a tab | APPROVED 2026-12-09 |

## CR-73: the version 2 demo (approved by the owner 2026-12-09, from the approval sheet, CR-84)

From `lib/v2/demo/wording.ts`. The invented words of the ten results are in [DEMO-WORDS.md](DEMO-WORDS.md).

| No | Words | Where | State |
|---|---|---|---|
| L29 | Ten job ads, already checked | `/demo`, its heading | APPROVED 2026-12-09, owner, approval sheet |
| L30 | These results were prepared in advance and are part of this page. No AI is used here. Code checked every proof line and counted each verdict. | `/demo`, under the heading | APPROVED 2026-12-09, owner, approval sheet |
| L31 | How to use the demo | read aloud only: the name of the three steps | APPROVED 2026-12-09, owner, approval sheet |
| L32 | Pick a job ad. / See where you stand. / Read the proof under each requirement. | `/demo`, the three steps | APPROVED 2026-12-09, owner, approval sheet |
| L33 | The invented CV, line by line | `/demo`, the line that opens the CV | APPROVED 2026-12-09, owner, approval sheet |
| L34 | The ten ads | read aloud only: the heading of the list | APPROVED 2026-12-09, owner, approval sheet |
| L35 | {n} of {m} must-haves met | `/demo`, on each ad in the list | APPROVED 2026-12-09, owner, approval sheet |
| L36 | Back to the ads | `/demo` on a phone, at the top of a result | APPROVED 2026-12-09, owner, approval sheet |
| L37 | Check your own CV | `/demo`, the button at the end of a result | APPROVED 2026-12-09, owner, approval sheet |
| L38 | Reading your own text needs an access code, given on request. | `/demo`, under that button | APPROVED 2026-12-09, owner, approval sheet |

## CR-74 to CR-81: what a failed check says, the typo notes, the count lines (approved by the owner 2026-12-09, from the approval sheet, CR-84)

From `lib/v2/live/wording.ts`. Before, a check that failed with no status said "The AI answered, but not in the expected shape" whatever had gone wrong.

| No | Words | Where | State |
|---|---|---|---|
| L40 | The AI service could not be reached. Please try again. | step 2, when the AI service was not reached | APPROVED 2026-12-09, owner, approval sheet |
| L41 | Something went wrong on our side. Please try again. | step 2, when the app itself made a mistake | APPROVED 2026-12-09, owner, approval sheet |
| L42 | Your CV spells this “Mircosoft Excel”. Check the spelling before you send it. | CR-75, the note on a row matched to a CV line with a misspelling (the quoted words are the CV's own) | APPROVED 2026-12-09, owner, approval sheet |
| L43 | 2 possible typos in your CV. | CR-75, under the requirements list (“1 possible typo in your CV.” for one) | APPROVED 2026-12-09, owner, approval sheet |
| L45 | 1 must-have could not be judged. | CR-81, under the result's heading, only when a must-have could not be judged (“3 must-haves could not be judged.” for more) | APPROVED 2026-12-09, owner, approval sheet |
| L46 | 3 of 4 must-haves met, 1 partly | CR-81, each line of the demo's list: “, 1 partly”, “, 1 missing”, “, 1 could not be judged” follow, each only when above 0 | APPROVED 2026-12-09, owner, approval sheet |

## CR-71 to CR-79: the longer texts (approved by the owner 2026-12-09, from the approval sheet, CR-84)

They show on GitHub, in the demo's results and in the preview picture of a pasted link. What each one is stands in the round reports named in the row.

| No | Words | Where | State |
|---|---|---|---|
| L27 | the line at the top of docs/CASE-STUDY.md: "This tells the story of version 1; the story of version 2, which is live now, is coming." | docs/CASE-STUDY.md (CR-71) | APPROVED 2026-12-09, owner, approval sheet |
| L28 | the new words of README.md, with its picture description, as rewritten in CR-77 (word for word in docs/rounds/CR-77-report.md) | README.md (CR-71, CR-77) | APPROVED 2026-12-09, owner, approval sheet |
| L39 | the invented words of the demo's ten results (docs/v2/DEMO-WORDS.md) | `/demo`, the ten results (CR-73) | APPROVED 2026-12-09, owner, approval sheet |
| L44 | the description of the picture that shows when a link to the site is pasted into a chat (lib/shell/share.ts) | the preview of a pasted link (CR-79) | APPROVED 2026-12-09, owner, approval sheet |

## CR-106: the sentence under the counts names only what is missing (DRAFT, 2026-12-15)

Replaces the CR-54 sentence "A must-have language or logistics requirement is missing." (still on record as approved in GO-LIVE-WORDING.md for what it was), which said both kinds when only one was missing. The three sentences below are new. L47 to L49 were approved by the reviewer (an AI), at the owner's request, 16 Dec 2026 (CR-113).

| No | Words | Where | State |
|---|---|---|---|
| L47 | A must-have language requirement is missing. | under the counts of a result, when only a language must-have is missing (CR-106) | APPROVED 2026-12-16, reviewer (an AI), at the owner's request |
| L48 | A must-have logistics requirement is missing. | the same place, when only a logistics must-have is missing (CR-106) | APPROVED 2026-12-16, reviewer (an AI), at the owner's request |
| L49 | A must-have language requirement and a must-have logistics requirement are missing. | the same place, when both are missing (CR-106) | APPROVED 2026-12-16, reviewer (an AI), at the owner's request |

## CR-107: help first, proof on demand (L50 approved 16 Dec 2026, CR-113)

The long lines "Your CV shows this. / only in part. / does not show this. The ad says: …" under each interview question become a small tag and the requirement's own words; the CV line behind a hint, behind a piece of advice and behind a long fit-check line is one button away. The tags ("Strength", "Partly", "Gap") and "From your CV" belong to interview prep and advice and are on their lists (docs/interview/WORDS-TO-APPROVE.md I21 to I24, docs/market/WORDS-TO-APPROVE.md H18), approved by the reviewer (an AI), at the owner's request, 16 Dec 2026. The one new label of a result is below.

| No | Words | Where | State |
|---|---|---|---|
| L50 | Show the full line | under a CV line cut at about 120 characters in a result, the button that opens the whole line (CR-107) | APPROVED 2026-12-16, reviewer (an AI), at the owner's request |

## CR-108: the walk (L51 and L52 approved 16 Dec 2026, CR-113)

The link to the CV file check under a result opens a new tab, so that the result and the advice, which are kept only on that page, stay. The words after the link say so. (The page's own "Back to the app" is the privacy page's existing sentence.)

| No | Words | Where | State |
|---|---|---|---|
| L51 | (opens in a new tab) | under a result, the grey words after the link "CV file check" (CR-108) | APPROVED 2026-12-16, reviewer (an AI), at the owner's request |
| L52 | Each button below sends your CV lines to the AI. This tick covers them. | under a result, above the agreement box the advice and the interview prep share (CR-108) | APPROVED 2026-12-16, reviewer (an AI), at the owner's request |

## CR-120: the footer, the demo's access sentence, the label line, the demo's new parts (16 Dec 2026)

| No | Words | Where | State |
|---|---|---|---|
| L53 | Built by Chinmay Kashyap · About this project | the footer of every page; "About this project" links to https://chinmaykashyap.com/work/career-copilot | APPROVED by the reviewer (an AI), at the owner's request, 16 Dec 2026 |
| L54 | Reading your own text needs the access code. It is on Chinmay's CV, or ask at contact@chinmaykashyap.com. | `/demo`, under the "Check your own CV" button (CR-120: this replaces L38 on the page; L38's row stays as the record of what was approved on 2026-12-09) | APPROVED by the reviewer (an AI), at the owner's request, 16 Dec 2026 |
| L55 | By the count this would be Stretch, but a must-have language is missing, so it is Long shot. | under the label in a result, and in the demo's list, when a missing must-have language or logistics requirement sets the label (CR-120; reworded in CR-121). The level named changes with the count (Strong, Good, Stretch). The logistics form, as the reviewer (an AI) gave it: "By the count this would be Stretch, but a must-have logistics requirement is missing, so it is Long shot." The code makes the form for both kinds ("...but a must-have language and a must-have logistics requirement are missing, so it is Long shot.") and the form for a count that alone would be Long shot ("A must-have language is missing, so it is Long shot.") in the same way | APPROVED by the reviewer (an AI), at the owner's request, 16 Dec 2026 |
| L56 | CV file check on the invented CV | `/demo`, the heading of the section under the ten ads | APPROVED by the reviewer (an AI), at the owner's request, 16 Dec 2026 |
| L57 | The invented CV as a PDF, read in advance by the same check as the CV file check. No AI is used. | `/demo`, under that heading | APPROVED by the reviewer (an AI), at the owner's request, 16 Dec 2026 |
| L58 | The advice and the questions below were written in advance by an AI from the invented CV and the ad, and checked by code. Nothing is asked of an AI here. | `/demo`, above the advice and the interview prep of an ad that has them (none until the owner's run, CR-120) | APPROVED by the reviewer (an AI), at the owner's request, 16 Dec 2026 |

## CR-123: the front page and the access-code field (17 Dec 2026)

| No | Words | Where | State |
|---|---|---|---|
| L59 | Still being built: this is an early version, and more features are on the way. | the footer of every page, and once under the two buttons of the front page | APPROVED by the reviewer (an AI), at the owner's request, 17 Dec 2026 |
| L60 | Try the demo needs no code. Check my fit reads your own CV and job ad, and needs the access code. | the front page, under the buttons "Check my fit" and "Try the demo" | APPROVED by the reviewer (an AI), at the owner's request, 17 Dec 2026 |
| L61 | The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com. | under every access-code field (the one box, app/AccessBox.tsx), whichever button opened it | APPROVED by the reviewer (an AI), at the owner's request, 17 Dec 2026 |

## CR-127: the hero and the access-code wording (17 Dec 2026, UX-1)

Chinmay's CV is no longer named as the place of the code (L54, L60 and L61 stay above as the record of what was approved before; none of them is shown any more).

| No | Words | Where | State |
|---|---|---|---|
| L62 | Needs an access code. Ask for one at contact@chinmaykashyap.com. | under every access-code field (app/AccessBox.tsx); on `/demo`, under the "Check your own CV" button (replaces L54 and L61); the address is a mailto link | APPROVED by the reviewer (an AI), at the owner's request, 17 Dec 2026 |
| L63 | The demo needs no code. Checking your own CV needs an access code. Ask for one at contact@chinmaykashyap.com. | the front page, in one note under the row of the two buttons (replaces L60); the address is a mailto link | APPROVED by the reviewer (an AI), at the owner's request, 17 Dec 2026 |

## CR-132: what the walks of 27 Dec 2026 found (the night before the owner's morning)

All DRAFT: the owner has not seen them. “…” stands for the ad's own words or the CV's; N for a count.

| No | Words | Where | State |
|---|---|---|---|
| N1 | What you can do today | a result, the heading of one card above the requirements | DRAFT |
| N2 | You meet every must-have. Read the CV lines under each one once, then apply. | that card, every must-have met | DRAFT |
| N3 | “…” is a must-have that one evening will not change. Ask the employer whether it is fixed before you spend time on the application. | that card, a language, place or working time is missing | DRAFT |
| N4 | “…” is met only in part. If there is more to say than your CV says, add one line that says it. Write only what is true. | that card | DRAFT |
| N5 | The check could not judge “…”. If you have it, say so in plain words on your CV. Write only what is true. | that card | DRAFT |
| N6 | Your CV does not show “…”. If you have done it, add a line that says where. If you have not, do not write that you have. | that card | DRAFT |
| N7 | None of this ad’s must-haves was found on your CV. If you do have some, your CV does not say so yet: add them. If you do not, an ad where you meet more is likely a better use of today. | that card, no must-have met | DRAFT |
| N8 | The ad calls this a beginner’s job and also asks for N years of experience. The ad contradicts itself there, not you. You can ask the employer which of the two they mean. | a result, under the verdict, when the ad says both | DRAFT |
| N9 | CV checked: …, which begins “…”. | a result, under the verdict, a CV from a file | DRAFT |
| N10 | CV checked: the text that begins “…”. | the same, a pasted CV | DRAFT |
| N11 | What the words mean | a result, a line to open | DRAFT |
| N12 | Must-have: the ad says you need it. Nice to have: the ad calls it a plus. Task: something you would do in the job. | inside N11 | DRAFT |
| N13 | Strong: at least 17 in 20 of the judged must-haves are met. Good: at least 13 in 20. Stretch: at least 8 in 20. Long shot: fewer. A partly met one counts as half. | inside N11 | DRAFT |
| N14 | A missing must-have language, place or working time also means Long shot. | inside N11 | DRAFT |
| N15 | Not enough to judge: fewer than 3 requirements could be judged, or fewer than half of the must-haves. | inside N11 | DRAFT |
| N16 | This is the CV from your last check. | the CV step after "New check" | DRAFT |
| N17 | Clear it for a new CV | the button beside N16 | DRAFT |
| N18 | Use the ad from your last check | the ad step, when the ad box is empty | DRAFT |
| N19 | This can take a minute or more. Keep this page open. | the ad step, while a check runs | DRAFT |
| N20 | The readings behind these results were written by hand for this demo, in the place of the AI. Code then checked and counted them, as it does with a real check. | `/demo`, under its first sentence | DRAFT |
| N21 | With advice and interview prep | `/demo`, in the list, on the ads that have them | DRAFT |
| N22 | See your CV file the way application software reads it. No AI is used, and the file stays in your browser. | the description of the CV file check's page (tab preview and shared link) | DRAFT |

## CR-133: the CV file check as a third way in, and what to repair first (27 Dec 2026)

All DRAFT: the owner has not seen them. "CV file check" itself is approved (S27 onwards).

| No | Words | Where | State |
|---|---|---|---|
| N23 | CV file check needs no code and no AI. Your PDF is read in your browser and is not sent anywhere. | the front page, under the three buttons | DRAFT |
| N24 | Repair this first | CV file check, the heading of the card above the checks | DRAFT |
| N25 | None of these checks found anything to repair. | that card | DRAFT |
| N26 | In Word, Google Docs or Canva | that card, a line to open | DRAFT |
| N27 | Word: Layout, then Columns, and choose one column. Move text out of tables and text boxes. | inside N26, reading order | DRAFT |
| N28 | Google Docs: Format, then Columns, and choose one column. Move text out of tables. | the same | DRAFT |
| N29 | Canva: choose a one-column design, or move the side column under the main one. | the same | DRAFT |
| N30 | Select all the text and pick a plain, common font. Write icons as words. | inside N26, fonts | DRAFT |
| N31 | Then save it as a PDF again | inside N26 | DRAFT |
| N32 | Word: File, then Save As or Export, and choose PDF. | the same | DRAFT |
| N33 | Google Docs: File, then Download, and choose PDF. | the same | DRAFT |
| N34 | Canva: Share, then Download, choose PDF Standard and leave “Flatten PDF” off. | the same | DRAFT |
| N35 | Check the repaired PDF | that card, the button | DRAFT |
| N36 | Compared with …, the file you checked before / Better now: … / Worse now: … / Still to repair or look at: … / Nothing changed in these checks. | that card, after a second file | DRAFT |
| N37 | Look at your CV yourself: a line that shows this still counts for an employer, even though this check could not confirm it. | a requirement that could not be confirmed | DRAFT |
| N38 | The ad asks how well you know this. The line counted here does not say. | a met requirement that asks a level no counted line says | DRAFT |
| N39 | The line counted here only names it. Be ready to say what you did with it. | a met tool whose counted line is only a name | DRAFT |
| N40 | The ad asks for a number of years that your CV shows only in part: “…”. | a result, under its heading | DRAFT |
