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
