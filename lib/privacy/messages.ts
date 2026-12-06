// Step 9.3, stage 2.2 (docs/PLAN-9.3.md sections 2, 4 and 6; amendments A12 and A13): the words of the privacy page and of the notices at the two
// send buttons. ONE exported constant per text, so the exact strings are tested (tests/privacyMessages.test.ts, M3) and the components only show them.
//
// APPROVED by the owner on 2026-12-04: the words the /privacy page shows (the page as shown on the step-every-cv preview). Any later change to a word
// in lib/privacy/* needs his approval again, and WORDING_APPROVED_ON changes in the same commit.
// APPROVED by the owner on 2026-12-04 too (CR-11): the words shown only outside /privacy: CV_INFO_LINE, AD_INFO_LINE, CHECK_INFO_LINE, CV_TICK,
// CV_TICK_NEEDED, CHECK_TICK_NEEDED and LINK_PRIVACY_NOTICE.
// An owner edit changes the constant and its pinned string in the test in ONE commit. Plain words; no legal claim of any kind. The word "consent" is
// not used: the tick is an acknowledgement.
// APPROVED by the owner on 2026-12-04 too (CR-13), as written in CR-12: CLAIM_C13 and BULLETS_TICK_NEEDED (new), CLAIM_C3B and CLAIM_C16 (changed).
// APPROVED by the owner on 2026-12-05 (CR-18): the changed words of CLAIM_C13 (the cited line), and PRIVACY_DESCRIPTION (CR-17). WORDING_APPROVED_ON covers
// everything approved up to that day.
// APPROVED by the owner on 2026-12-05 too (CR-21): the new words of CV_TICK (shown only outside /privacy; WORDING_APPROVED_ON stays 2026-12-05).
// APPROVED by the reviewer on 2026-12-05 (CR-37): CLAIM_C20 (with the ending "they are never sent") and CLAIM_C21; the owner's final look follows after
// the merge. WORDING_APPROVED_ON, 2026-12-05, covers them.
//
// Every sentence is a claim about OUR code and is tied to a place in the code and to a test (PLAN-9.3 section 2). What the AI service and the hosting
// service do comes only from lib/privacy/facts.ts, never from here. The claims C11 and C12 are not here.

export const WORDING_APPROVED_ON: string | null = "2026-12-05";

// ---- the notices at the buttons and the tick (section 4, option C) ----------------------------------------------------------------------------

// Next to "Send for reading" (app/CvBox.tsx:153-157, :162-167). Code: CvBox.tsx:149-156 (the lines shown), lib/cv/redact.ts:56-58, lib/ai/readCv.ts:48-54.
export const CV_INFO_LINE =
  "When you press 'Send for reading', the numbered lines (shown above once you add your CV text) leave your device. They go to our server and on to an AI service (Groq) that reads them. An automatic check has taken out email addresses, most phone numbers and some web links, but it can miss some formats, and it does not touch your name or address. Read the lines before you send. The privacy page says what is kept.";

// Next to "Read this ad" (app/page.tsx:230-236). Code: page.tsx:78, lib/schemas/job.ts:70-78, lib/ai/readJob.ts:49-55 (test I9).
export const AD_INFO_LINE =
  "When you press 'Read this ad', the whole text in the box leaves your device. It goes to our server and on to an AI service (Groq). It is not cleaned: an email address or phone number in it is sent as it is. Do not paste anything you do not want to send. The privacy page says what is kept.";

// Next to the check button (EC-3b; the button itself comes with EC-4). Code: app/api/check/route.ts (the refusal of CV lines with contact details),
// lib/ai/checkInput.ts (the cuts), lib/ai/checkEvidence.ts. Tests: checkContactRefusal, checkInput.
export const CHECK_INFO_LINE =
  "When you press the check button, the requirement lines of the ad and the lines of your CV, each with its line number, leave your device. They go to our server and on to an AI service (Groq) that says which CV line shows which requirement. The CV lines are the same text that was already sent when your CV was read, cleaned of email addresses and most phone numbers. The check looks at them again with the same automatic check and sends nothing if it still finds an email address, a phone number or a web link, but it can miss some formats, and it does not touch your name or address. The requirement lines come from the ad, which is not cleaned: an email address or phone number in it is sent as it is. Long lines are cut short. The privacy page says what is kept.";

// The tick before the first CV send in a tab. CR-21: it names the three uses it gates (the read, the check, the CV bullets). CR-32: a fourth use, the
// interview pack, and the tick states the fact instead of "I have read this", since the full notice stands behind "Details" (approved by the reviewer,
// docs/PLAN-INTERVIEW-PACK.md section 7).
export const CV_TICK = "I understand that my own text is sent to an AI service (Groq), which reads it and, when I ask, checks it against an ad, writes CV bullets from it or prepares an interview pack.";

// ---- the claims, in the order of use (section 2) --------------------------------------------------------------------------------------------

// C1. Code: lib/cv/fileToText.ts:55-71, :101-107; app/CvBox.tsx:73-93 and :163 (send only from the button). Tests: fileToText.test.ts, I2.
export const CLAIM_C1 = "A CV file you choose is read on your device. Nothing from it is sent until you press 'Send for reading'.";

// C2. Code: app/CvBox.tsx:149-156; lib/cv/redact.ts:56-58; lib/schemas/cv.ts:34 (refuses a line that still holds contact details). Tests: redact, I9b.
export const CLAIM_C2 =
  "'Send for reading' sends the numbered lines shown on the page. Before that, an automatic check takes out email addresses, most phone numbers and some web links. It can miss some formats. It does not remove your name or address.";

// C3a. Code: app/page.tsx:78; lib/schemas/job.ts:70-78 (trim and length only). Test: I9.
export const CLAIM_C3A = "'Read this ad' sends the whole ad text from the box. It is not cleaned: an email address or phone number in it is sent as it is.";

// C3b. Code: lib/ai/readCache.ts:19, :39, :79 (up to 20 readings, in memory, quotes only); app/api/cv/route.ts has no cache. Tests: readCache N1, N2; I8.
// CR-12: it also names the CV bullets (app/api/bullets/route.ts has no cache either). CR-32: and the interview pack (app/api/pack/route.ts).
export const CLAIM_C3B =
  "Our server code has no database and writes no file. For an ad, the server keeps the reading of the ad (it holds short quotes from the ad, not the whole text) in its memory for a while, up to 20 ads, so the same ad is not read twice. For a CV, for the check, for the CV bullets and for the interview pack it keeps nothing.";

// C4. Code: lib/saved/types.ts (SavedProfile, SavedJob), lib/saved/profile.ts, lib/cv/profile.ts (ConfirmState), lib/saved/idbStore.ts. Tests: I1b, S1b.
export const CLAIM_C4 =
  "A saved ad and a saved profile stay in this browser (IndexedDB). Saving sends nothing. A saved ad holds the whole ad text and the AI's reading of it. A saved profile holds the skills you confirmed, with the CV line each one was found on (word for word; this includes skills that are not in our skill list yet, and a note of which ones the AI read from your wording rather than from a name written in the line), the skills you added by hand, the skills you are learning with the date you expect them, and the cities, languages, work modes, years of experience and start date you entered. It also holds the date you saved it. It does not hold your whole CV.";

// C20 (CR-36; the reviewer's words, changed by the reviewer in CR-37: it speaks of the statuses, dates and notes; the board's LinkedIn links are C21's).
// Rendered on /privacy under HEADING_STORED. Code: lib/saved/applications.ts, lib/saved/saved.ts
// (saveApplication: the status, date and note are a field of the saved ad's record), app/applications/LiveBoard.tsx (writes only from clicks),
// app/ApplicationsBoard.tsx (the CSV file is made in the browser). Tests: board BD2, BD13; privacyInventory I1b, I11; e2e/applications.
export const CLAIM_C20 = "The applications board keeps statuses, dates and notes in this browser only; they are never sent.";

// C5. Code: app/accessFetch.ts:13, :23, :28, :63-79, :102-109. Tests: accessFetch.test.ts, accessGuards P7, I5.
export const CLAIM_C5 =
  "The access code is kept for this tab only. It is forgotten when you close the tab, when the server refuses it, when you press 'Forget the code', and when you press 'Yes, delete everything'. It is sent to our server with each send.";

// C6 (our code's half only; the hosting service's own logs come from facts U4a and U4b). Code: the six console lines (lib/ai/errors.ts, both routes).
// Tests: I4, L1 to L4, errors.test.ts E8, cvRoute.test.ts K6, readCache.test.ts N1, accessCode.test.ts.
export const CLAIM_C6 =
  "Our server code logs only a short fixed message, such as 'read: AI service error, status 429'. It never logs your CV, your ads or your access code.";

// C7 (our code's half only; the hosting service's own analytics come from fact U6). Code: package.json, no cookie API. Tests: I5, I6.
export const CLAIM_C7 = "Our code has no analytics, tracking or advertising code and sets no cookies.";

// C8. Code: app/demo/*, lib/demo/*. Tests: S1 to S5, V1 to V6; step 13 of docs/MANUAL-CHECK-9.1.md. It says what you DO in the demo, never that
// loading the page sends nothing (docs/PLAN-9.1.md A3).
export const CLAIM_C8 = "The demo uses invented data. What you do in the demo is not sent anywhere and not saved.";

// C9 (stage 2.5: the tick goes too). Code: app/SavedControls.tsx (onDeleteAll: forgetCodeOnDeleteAll, forgetConsent, deleteAll), lib/saved/saved.ts,
// app/accessFetch.ts, app/consent.ts. Tests: saved.test.ts, accessFetch.test.ts, deleteMyData.test.ts D1 to D5, accessGuards P6.
export const CLAIM_C9 =
  "'Delete everything saved on this device' removes your saved profile and all your saved ads from this browser, and forgets the access code and the tick kept in this tab. It does not delete anything held by the AI service or the hosting service.";

// C10. Code: app/useSaved.ts:16-22 (the read when the page loads), app/SavedControls.tsx:21-23 (writes only from clicks). Manual check step.
export const CLAIM_C10 =
  "When the first screen loads it opens the saved-data database in your browser (it is created empty in a new browser). Nothing is written into it until you press a save button.";

// C15 (amendment A12). Evidence: the AI SDK's defaults (node_modules/ai/dist/index.js:2429, :2450) and tests L1 to L3. CR-32: the interview pack asks
// once (lib/ai/writePack.ts, maxRetries 0; test PA5).
export const CLAIM_C15 =
  "If the AI service answers with an error or says it is busy, our server asks again up to two more times, so the same text can reach the AI service up to three times for one click, except for the interview pack, which is sent once.";

// C17 (EC-3b). Code: app/api/check/route.ts (no cache, no file, no database; the check route is in tests/privacyInventory I1, I4, I8), lib/ai/checkInput.ts
// (CHECK_MAX_REQUIREMENTS 30, CHECK_MAX_ENTRIES 120, 300 and 240 characters; EC-8a: the entries are the CV's own lines), lib/ai/checkEvidence.ts (the SDK's tries are untouched). Tests: checkInput CI2 and CI6,
// checkRoute CR5 and CR7, logHygieneCheck CR9, privacyInventory I8.
export const CLAIM_C17 =
  "The check sends the requirement lines of the ad and the lines of your CV, each with its line number, to our server and on to an AI service (Groq). The CV lines are the same text that was sent when your CV was read. A requirement line is cut after 300 characters and a CV line after 240, and at most 30 requirement lines and 120 CV lines are sent. Our server code keeps nothing from it: no cache, no file, no database. The answers are shown on the screen and are not saved. If the AI service answers with an error or says it is busy, our server asks again up to two more times, as described above, so the same text can reach the AI service up to three times for one click.";

// C13 (CR-12: step 8.3 is merged; APPROVED 2026-12-04). Code: app/bullets.ts (bulletCandidates: only a requirement the engine says is met, with
// its evidence line, or, CR-17, one the AI check judged met, with the CV line it cited and code verified; a pair the route would refuse is left out), lib/engine/bulletPairs.ts (MAX_PAIRS 5), lib/schemas/bullets.ts (300 and 1,000 characters,
// no contact details in a CV line; the requirement is not cleaned), app/api/bullets/route.ts (no cache, no file, no database), app/BulletsView.tsx (the bullets
// stay in memory). Tests: bulletsPage T37, bulletsRoute T17 to T19, bulletsAsk T39, privacyInventory I1, I4, I8.
export const CLAIM_C13 =
  "'Write CV bullets for this ad' sends up to 5 requirement lines of the ad, each with the one line of your CV that the fit report cites for it, to our server and on to an AI service (Groq), which writes a short bullet from the CV line. The CV lines are the same text that was sent when your CV was read. They are looked at again with the same automatic check: a line in which it still finds an email address, a phone number or a web link is not sent, but it can miss some formats, and it does not touch your name or address. The requirement lines come from the ad, which is not cleaned: an email address or phone number in it is sent as it is. A requirement line longer than 300 characters or a CV line longer than 1,000 is not sent. Our server code keeps nothing from it: no cache, no file, no database. The bullets are shown on the screen and are not saved. If the AI service answers with an error or says it is busy, our server asks again up to two more times, as described above, so the same text can reach the AI service up to three times for one click.";

// C19 (CR-32; approved by the reviewer as written in docs/PLAN-INTERVIEW-PACK.md section 7). Code: lib/engine/packInput.ts (12 requirements, 30 lines,
// each with its number; a line with a contact detail: nothing is built), lib/schemas/pack.ts, app/api/pack/route.ts (the same refusal; no cache, no file,
// no database), lib/ai/writePack.ts (one try), app/pack.ts and app/PackView.tsx (the pack stays in memory), app/PackBody.tsx (the file is made in the
// browser). Tests: packInput PI8 to PI10, packRoute RP1 and RP5, packAi PA5, packPage, privacyInventory I1, I4, I8.
export const CLAIM_C19 =
  "'Make my interview pack' sends the ad's title and company, up to 12 requirement lines of the ad with what the fit report found for each, and up to 30 lines of your CV, each with its line number, to our server and on to an AI service (Groq), which writes likely interview questions and answer outlines. The CV lines are the same text that was sent when your CV was read. They are looked at again with the same automatic check: nothing is sent if it still finds an email address, a phone number or a web link, but it can miss some formats, and it does not touch your name or address. The ad's words are not cleaned: an email address or phone number in them is sent as it is. Our server code keeps nothing from it: no cache, no file, no database. The pack is shown on the screen and is not saved; a file you download is made in your browser. It is sent once: nothing is sent again by itself.";

// C21 (CR-36): the LinkedIn link, on the report and on each row of the board: the one thing there that leaves the browser, and only on a click. Code:
// app/LinkedIn.tsx (a plain anchor, new tab, noopener noreferrer; off in the demo), lib/shell/linkedin.ts (the company name is the only thing put in
// the address). Tests: linkedin LI1 to LI4; privacyInventory I3; e2e/applications.
export const CLAIM_C21 =
  "A 'People at … on LinkedIn' link opens LinkedIn's people search in a new tab, only when you click it; LinkedIn sees the company name and, as with any visit to its site, what your browser sends with it.";

// C22 (CR-42; approved by the reviewer as written in docs/rounds/CR-42.md, 2026-12-06), rendered on /privacy under HEADING_LEAVES: the "Send feedback" link in the
// footer of every page is a plain mailto link. Code: app/SiteFooter.tsx, lib/shell/feedback.ts. Tests: feedbackLink FB1 to FB5; privacyInventory I3.
export const CLAIM_C22 =
  "Send feedback opens your own email app with a message to the owner's address; nothing is sent until you send it yourself, and the owner reads it in his own mailbox.";

// ---- the headings of the /privacy page, in the order of section 6 --------------------------------------------------------------------------

export const HEADING_LEAVES = "What leaves your browser, and when";
export const HEADING_STORED = "What is stored, and where";
export const HEADING_LOGGED = "What is logged";
export const HEADING_PROCESSORS = "Who processes your text";
export const HEADING_COOKIES = "Cookies and analytics";
export const HEADING_CONTROLS = "Your controls";
export const HEADING_DEMO = "The demo";
export const HEADING_NOT_CONFIRMED = "Not confirmed yet";

// ---- the labels of the /privacy page (stage 2.3): no word of the page is typed in its component --------------------------------------------------

export const PRIVACY_TITLE = "Privacy";
// CR-16, APPROVED by the owner on 2026-12-05 (in chat, CR-17). With no open fact the old ending, "and what is not confirmed yet", was no longer true.
export const PRIVACY_DESCRIPTION = "What leaves your browser, and what is kept where.";
export const LABEL_SOURCE = "Source";
export const LABEL_CHECKED_ON = "Checked on";
export const LABEL_BACK_TO_APP = "Back to the app";
export const LABEL_TO_DEMO = "Try the demo with invented data";
// The footer link on the first screen (app/page.tsx).
export const LINK_PRIVACY = "Privacy";

// ---- the lines of the "who processes your text" section (stage 2.3c) ----------------------------------------------------------------------------

// First line under HEADING_PROCESSORS. Groq: lib/ai/model.ts (createGroq). Vercel: the live site is hosted there (docs/HANDOFF.md).
export const PROCESSORS_INTRO =
  "We use two services that handle your text. Groq runs the AI service that reads it. Vercel hosts our server, which receives it first.";

// Last line under HEADING_PROCESSORS: points to the not-confirmed list at the end of the page. CR-16: the page shows this line and that list only while a
// fact is open; today none is. The words are the plural sentence the owner approved with the page (back since CR-14). CR-13: it no longer stands under
// HEADING_COOKIES. When a fact is opened again, check that this sentence still fits the number of open facts.
export const NOT_CONFIRMED_POINTER =
  "Some facts about these services are not confirmed yet. They are listed under 'Not confirmed yet' at the end of this page.";

// ---- the consent stage (stage 2.4) ------------------------------------------------------------------------------------------------------------

// Shown next to "Send for reading" when the button is pressed with the box unticked.
export const CV_TICK_NEEDED = "Tick the box before you send your CV.";

// Shown next to the check button when it is pressed with the box unticked (EC-3b; the button comes with EC-4).
export const CHECK_TICK_NEEDED = "Tick the box before you run the check.";

// CR-12: shown at the bullets button when it is pressed with the box unticked. Code: app/bullets.ts (askBulletsIfTicked), app/BulletsView.tsx.
export const BULLETS_TICK_NEEDED = "Tick the box before you write the bullets.";

// CR-32: shown when the interview pack button is pressed with the box unticked. Code: app/pack.ts (askPackIfTicked), app/PackView.tsx.
export const PACK_TICK_NEEDED = "Tick the box before you make the interview pack.";

// The text of the link in the two notices (it opens the privacy page in a NEW tab, so the CV and the reading on the screen stay as they are).
export const LINK_PRIVACY_NOTICE = "Open the privacy page in a new tab";

// C16, rendered on /privacy under HEADING_STORED (a new browser-storage key is a data flow: PLAN-9.3 section 8). Code: app/consent.ts. Tests: C3, C4, I5.
// Stage 2.5 added "and when you press 'Yes, delete everything'", in the same commit as the code that does it (app/SavedControls.tsx onDeleteAll).
// CR-12: it also names the CV bullets, which the same tick gates (app/bullets.ts). CR-32: and the interview pack (app/pack.ts).
export const CLAIM_C16 =
  "When you tick the box before sending your CV, running the check, writing CV bullets or making an interview pack, the tick is kept for this tab only. It is forgotten when you close the tab, and when you press 'Yes, delete everything'.";

// C18 (ST-8; this sentence approved by the owner on 2026-12-04), rendered on /privacy under HEADING_STORED (a new browser-storage key is a data flow).
// Code: app/theme.ts, app/SavedControls.tsx (onDeleteAll). Tests: theme.test.ts, I5.
export const CLAIM_C18 =
  "If you choose Light or Dark, that choice is kept in this browser (localStorage). It is never sent anywhere. Choosing System, or 'Yes, delete everything', removes it.";
