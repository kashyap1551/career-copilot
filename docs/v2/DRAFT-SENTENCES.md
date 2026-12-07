# v2 sentences a person can read: all DRAFT until the owner approves them

New or changed sentences of v2 rounds. Each stays DRAFT until approved.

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
| CR-56 | PRIVACY, shown under the ad box while a link is in it (LINK_READ_PRIVACY). NOT on the /privacy page yet (the report's question) | If you paste a link, our server opens that page to read the ad. It does not store the link or the page. The job site sees our server's request, not your address. | DRAFT |
