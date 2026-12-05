# CR-31: new and changed sentences

APPROVED by the reviewer on 2026-12-05, every sentence below (recorded in CR-32, under the owner's delegation for CR-31 to CR-33). Since CR-32 the tick has new words and the plans page says "Interview pack" (docs/CR-32-CHANGED-SENTENCES.md).

For CR-31 to CR-33 the reviewer approves new and changed words, and the owner sees them all in the final live check (owner's decision, 2026-12-05). New words are in lib/shell/launchWording.ts unless a file is named. No AI instruction text and no word of the /privacy page changed.

## 1. Long notices: one short line, the old text unchanged under "Details"

| # | Where | Old (shown before; now under "Details", word for word) | New short line |
|---|---|---|---|
| 1 | Before "Send for reading" | `CV_INFO_LINE`: "When you press 'Send for reading', the numbered lines (shown above once you add your CV text) leave your device. They go to our server and on to an AI service (Groq) that reads them. An automatic check has taken out email addresses, most phone numbers and some web links, but it can miss some formats, and it does not touch your name or address. Read the lines before you send. The privacy page says what is kept." | "'Send for reading' sends your CV lines to our server and an AI service (Groq); your name and address are not removed." |
| 2 | Before "Read this ad" | `AD_INFO_LINE`: "When you press 'Read this ad', the whole text in the box leaves your device. It goes to our server and on to an AI service (Groq). It is not cleaned: an email address or phone number in it is sent as it is. Do not paste anything you do not want to send. The privacy page says what is kept." | "'Read this ad' sends the whole ad text, as it is, to our server and an AI service (Groq)." |
| 3 | Before the check button | `CHECK_INFO_LINE` (lib/privacy/messages.ts, unchanged) | "The check sends the ad's requirement lines and your CV lines to our server and an AI service (Groq)." |
| 4 | Before the CV bullets button | "This sends the ad's requirement lines and up to 5 lines of your own CV to the AI service (Groq). We store nothing and do not log the text." | "Writing bullets sends ad lines and up to 5 lines of your CV to our server and an AI service (Groq)." |
| 5 | Under "Save on this device" and "Save this ad" | `SAVE_NOTICE`: "Saved on this device, in this browser only. Saving does not send it anywhere, and anyone who can use this browser can see it. You can delete it at any time. In a private window it is deleted when you close the window." | "Saving keeps it in this browser only, where anyone who uses this browser can see it." |
| 6 | Under the list of lines that gave no skill | `UNCITED_HOW`: "Reading the same text again normally gives the same result. To get skills from these lines, paste only them into the CV box and press 'Send for reading'. That new reading holds only what it finds in the pasted lines, and it replaces the reading on this page." | "To get skills from these lines, send only them; that new reading replaces this one." |
| 7 | "Add a skill by hand" (also on /demo) | "A skill added by hand has no CV line, so it does not count. To make it count, add a line about it to your CV text above and press “Send for reading” again." (moved to `HAND_NOTE`, same words) | "A skill added by hand has no CV line, so it does not count." |

New word at each of them: "Details".

**To look at:** the tick still says "I have read this, and ..." (not changed in CR-31) while the full notice is now behind "Details". New tick words are proposed in docs/PLAN-INTERVIEW-PACK.md section 7.

## 2. The short report (new)

| Sentence | Where |
|---|---|
| "In short" | the card's title |
| "X of Y must-haves met" ("1 of 1 must-have met") | the card |
| "Top met requirements", "Top missing requirements" | the card |
| "No requirement is shown as met.", "No requirement is shown as missing." | the card, when a list is empty |
| "CV line N", "CV lines N and M"; for a typed list "your list, line N", "your list, lines N and M" | beside a requirement |
| "Partly" (as "Partly, CV line N") | a requirement the AI check judged partly met, listed under missing |
| "See full report", "Hide full report" | the button under the card |

Shown on the card with words that already existed: "Fit:" and the fit label, the "Could not judge: ..." counts, the "Long shot because of ..." sentence, and the ad's title.

## 3. The bundle button (new)

| Sentence | Note |
|---|---|
| "Complete bundle for this ad: €9" | the owner's words |
| "Not available yet. A planned paid bundle: a CV tailored to this ad, a cover letter in English or German, a short brief on the company, and a mock interview. Career Co-pilot is a portfolio project: nothing is sold and no payment is taken." | the owner's words |
| "See the plans" | the owner's words (the link) |

## 4. The plans page /plans (new)

| Sentence | Note |
|---|---|
| "Plans" | title, heading and the new footer link |
| "Planned prices. Nothing is for sale." | the page's description (not visible on the page) |
| "Planned prices. Nothing is for sale; this page shows how the product could earn money." | the owner's words |
| "Free" | |
| "Fit report with your CV line as proof" | |
| "What to learn across your saved ads" | |
| "CV bullets for an ad" | |
| "Interview pack (coming soon, not built yet)" | to change in CR-32 |
| "Complete bundle" | |
| "€9 per ad (planned)" | |
| "A CV tailored to the ad", "A cover letter in English or German", "A short brief on the company", "A mock interview" | |

Reused unchanged: "Back to the app", "Try the demo with invented data".

## 5. Long texts left as they are, and why

| Text (about 25 words or more) | Why it stays |
|---|---|
| The tick's words | the consent; it changes in CR-32 |
| Messages after a click: the lines not read, too many parts, contact details found, the skill cap, an old saved reading, "deleted" | they say what happened and what to do |
| The text inside the full report and the roadmap report (the footnote about unlocked jobs, the basis line) | the report stays exactly as it was |
| "No fit levels yet ..." (26 words), "What to learn needs a profile ..." (25) | about 25 words |
| The demo's banner and intro; /privacy | not the main page |
