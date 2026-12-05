# CR-32: new and changed sentences

## 1. Approved by the reviewer as written in the plan (docs/PLAN-INTERVIEW-PACK.md sections 7 and 8)

| Where | Old | New |
|---|---|---|
| The tick (`CV_TICK`) | "I have read this, and I am sending my own text to an AI service, which reads it and, when I ask, checks it against an ad or writes CV bullets from it." | "I understand that my own text is sent to an AI service (Groq), which reads it and, when I ask, checks it against an ad, writes CV bullets from it or prepares an interview pack." |
| The pack button | new | "Make my interview pack" |
| Short notice at the button | new | "The interview pack sends ad lines and up to 30 lines of your CV to our server and an AI service (Groq)." |
| Under its "Details", and on /privacy (`CLAIM_C19`) | new | "'Make my interview pack' sends the ad's title and company, up to 12 requirement lines of the ad with what the fit report found for each, and up to 30 lines of your CV, each with its line number, to our server and on to an AI service (Groq), which writes likely interview questions and answer outlines. The CV lines are the same text that was sent when your CV was read. They are looked at again with the same automatic check: nothing is sent if it still finds an email address, a phone number or a web link, but it can miss some formats, and it does not touch your name or address. The ad's words are not cleaned: an email address or phone number in them is sent as it is. Our server code keeps nothing from it: no cache, no file, no database. The pack is shown on the screen and is not saved; a file you download is made in your browser. It is sent once: nothing is sent again by itself." |
| Missing tick (`PACK_TICK_NEEDED`) | new | "Tick the box before you make the interview pack." |
| Demo, an ad with no prepared pack | new | "No prepared pack for this ad." |
| Demo, over a prepared pack | the bullets' label, reused unchanged | "Prepared in advance by AI from this invented CV, and checked by code. No AI is used here." |
| Plans page | "Interview pack (coming soon, not built yet)" | "Interview pack" |

## 2. Changed privacy claims: the plan said what they gain; this is the exact wording

APPROVED by the reviewer as written (CR-35, 2026-12-05).

| Claim | Old ending or phrase | New |
|---|---|---|
| `CLAIM_C15` (retries) | "... up to three times for one click." | "... up to three times for one click, except for the interview pack, which is sent once." |
| `CLAIM_C3B` (nothing kept) | "For a CV, for the check and for the CV bullets it keeps nothing." | "For a CV, for the check, for the CV bullets and for the interview pack it keeps nothing." |
| `CLAIM_C16` (the tick) | "When you tick the box before sending your CV, running the check or writing CV bullets, ..." | "When you tick the box before sending your CV, running the check, writing CV bullets or making an interview pack, ..." |

`WORDING_APPROVED_ON` stays 2026-12-05.

## 3. The pack's other words (lib/shell/packWording.ts unless a file is named)

APPROVED by the reviewer (CR-35, 2026-12-05), with two changes: every sentence with a count reads right for 1 ("Only 1 question passed ...", "1 requirement of the ad was left out: ...", "1 line of your CV was left out: ...", "1 item was dropped by the checks:"), on screen and in the download; and "The interview pack could not be worked out." became "The interview pack could not be made.". CR-33 and CR-34 added reasons and changed one (sections 4 and 5).

| Where | Sentence |
|---|---|
| Button states | "Making the pack..." · "Hide the interview pack" · "Show my interview pack" |
| The pack's title and label | "Interview pack" · "Written by AI from your CV lines and checked by code. Read each point beside its CV line before you use it." |
| Section titles | "Likely questions, with an outline of an answer" · "What is missing, and how to talk about it" · "Questions you could ask the employer" · "Why me" |
| Beside a point | "CV line N: "quoted words"" |
| Empty or short sections | "Nothing passed the checks here." · "No must-have of this ad is missing." · "No advice passed the checks for this one." |
| Fewer than a full pack | "Only N questions passed the checks (a full pack has at least 8)." · "Only N questions for the employer passed the checks (a full pack has 3)." · "Only N “why me” points passed the checks (a full pack has at least 3)." |
| Left out by a cap | "N requirements of the ad were left out: one pack takes at most 12." · "N lines of your CV were left out: one pack takes at most 30." |
| Dropped items | "N items were dropped by the checks:" then "n: " and one of: "an empty text" · "the quoted words are not on the cited CV line" · "a number or date that is in neither your CV lines nor the ad" · "a skill that is in neither your CV lines nor the ad" · "a name that is in neither your CV lines nor the ad" · "a word for a role or a result that the cited CV line does not have" · "advice for something that is not a missing must-have" · "a second advice for the same must-have" · "a question with no point left" · "more than one pack shows" |
| No pack | "Nothing passed the checks, so no pack is shown. You can try again in a minute." · "The interview pack could not be made." |
| Contact details found | "Some CV lines still contain an email address, a phone number or a web link, so nothing was sent. Remove it from your CV text, press 'Send for reading' again, then make the pack." |
| Download | "Download as a text file" (the file starts "Interview pack: <ad title>" and holds the same sentences as the screen) |
| Server error (lib/ai/errors.ts) | "Something went wrong while making the interview pack. Please try again." |
| Refusals of a request the page never sends | "Send JSON like { "title": "the job title", "company": "", "requirements": [], "lines": [] }." · "Send the ad's title and company, 1 to 12 requirements and 1 to 30 CV lines." |
| Demo | "Show the prepared interview pack" · "No prepared advice for this one." |
| Demo intro once a pack is prepared (lib/demo/messages.ts) | "The AI readings, CV bullets and interview packs in this demo were prepared in advance and are part of this page. No AI is used here, and nothing you do in the demo is sent anywhere. The live version reads your own CV and ads with AI, and can write CV bullets and an interview pack from your CV." |

Reused unchanged for the pack: "The AI service is busy right now. Please try again in a minute." · "The AI answered, but not in the expected shape. Please try again." · "The AI did not answer in time. Please try again." · "Could not reach the server. Check your connection and try again." · "The server returned an error (N)." · "Open the privacy page in a new tab" · "Details" · the access code box's sentences.

README.md's demo line, changed in CR-35 as the reviewer asked: "Demo with invented data; its AI readings, CV bullets and interview packs were prepared in advance, no AI is used there, and nothing you do there is sent:"

## 4. CR-33 (2026-12-05)

| Sentence | Status |
|---|---|
| Dropped reason "wrong language" (new) | the reviewer's words |
| Dropped reason "answer points for a missing requirement" (new) | the reviewer's words |
| Dropped reason "more than one pack shows" becomes "more than a full pack holds" | the reviewer's words |
| Under a question about a missing requirement: "No answer outline: the fit report shows this requirement as missing." (new) | APPROVED by the reviewer (CR-34) |
| Dropped reason "a question drawn from a requirement that was not sent" (new) | APPROVED by the reviewer (CR-34) |

Not a sentence a person reads: the pack route's server log line now adds the AI service's error type and code, for example "pack: AI service error, status 400, type invalid_request_error, code json_validate_failed". /privacy's example of a log line is unchanged.

## 5. CR-34 (2026-12-05)

| Sentence | Status |
|---|---|
| Dropped reason "wrong form of address" (new) | the reviewer's words |

## 6. CR-38 (2026-12-05)

| Sentence | Status |
|---|---|
| Dropped reason "praise the CV line does not show" (new) | the reviewer's words |

