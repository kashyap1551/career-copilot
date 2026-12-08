# Go-live wording: every sentence a visitor can see with the switch on

Made by Claude Code in CR-62b (2026-12-08), for the owner to approve before `V2_ENABLED` is set.

**The owner approved all 57 rows that were DRAFT, and every proposal of the first section, on 2026-12-08.** Nothing is waiting. CR-63 built the replacements: they show only with the switch on, and the tables below give the new sentences.

How it was made: the pages were built with the switch on and read in a browser (AI answers faked); messages a browser run cannot reach were taken from the code. "APPROVED" with a date is the approval on record; version 1 sentences with no record of their own carry 2026-12-06, the day HANDOFF records every version 1 sentence as approved. `{…}` stands for a number, a name or the visitor's own text.

## To remove or replace

APPROVED by the owner 2026-12-08 and built in CR-63, with the switch on only. With the switch off each page keeps the words in the first column.

### Written for building, not for visitors

| Sentence | Where it shows | Proposal |
|---|---|---|
| Career Co-pilot, version 2: your CV | browser tab of `/` | "Career Co-pilot", the title the site has today |
| The CV step of version 2. | page description of `/` | "Paste a job ad and see where you stand, requirement by requirement.", the description the site has today |
| The server is missing its AI settings. Check OPENROUTER_API_KEY. | `/`, if the AI key is not set | "This site is not set up to read yet. Please try again later." (already approved) |

"Version 2 is built one step at a time. This round: the CV step.", "Next round." and the other words of the old CV step no longer show in either state: since CR-62b nothing leads to that step.

### No longer true once `/` is version 2

Version 2 saves no ad and no profile, and writes no CV bullets, interview pack, roadmap or analytics. These pages stay reachable and still say it does.

| Sentence | Where | Proposal |
|---|---|---|
| No saved ads yet. Save an ad on the main page and it appears here. | `/applications` | "No saved ads on this device." |
| No profile is saved on this device, so no fit level is shown. Save your profile on the main page to see it here. | `/applications` | "No profile is saved on this device, so no fit level is shown." |
| …The live version reads your own CV and ads with AI, and can write CV bullets and an interview pack from your CV. | top of `/demo` | Replace that last sentence with: "This demo shows an earlier version of the app. The live version checks your CV against one job ad at a time." |
| …add a line about it to your CV text above and press “Send for reading” again. | `/demo`, under "Details" | Show only "A skill added by hand has no CV line, so it does not count." |
| In the live app this opens LinkedIn's people search for the company. It is off in the demo, which sends nothing. | `/demo`, `/demo/applications` | "It is off in the demo, which sends nothing." |
| What to learn across your saved ads / CV bullets for an ad / Interview pack | `/plans`, the free plan | Remove the three; keep "Fit report with your CV line as proof" |
| The file is read on your device. Nothing is sent until you press “Check my fit”. | `/`, step 1 | "The file is read on your device. Your CV is not sent until you press “Check my fit”." (a job link goes to our server before that) |

## Every sentence, page by page

### Every page

The bar at the top is not on the demo pages. The line at the foot is on every page.

| Sentence | Where it shows | State |
|---|---|---|
| Career Co-pilot | top bar, browser tab | APPROVED 2026-12-06 |
| Applications | top bar | APPROVED 2026-12-05 |
| Try the demo | top bar | APPROVED 2026-12-04 |
| Privacy | top bar | APPROVED 2026-12-06 |
| Light | colour theme | APPROVED 2026-12-04 |
| Dark | colour theme | APPROVED 2026-12-04 |
| System | colour theme | APPROVED 2026-12-04 |
| Colour theme | read aloud on a narrow screen | APPROVED 2026-12-04 |
| Send feedback | foot of every page | APPROVED 2026-12-06 |
| Paste a job ad and see where you stand, requirement by requirement. | page description of the demo pages (search results, link previews) | APPROVED 2026-12-06 |

### `/`: the top and step 1, your CV

| Sentence | Where it shows | State |
|---|---|---|
| Career Co-pilot | page heading | APPROVED 2026-12-08 |
| Add your CV, paste a job ad, and see where you stand, requirement by requirement. | under the heading | APPROVED 2026-12-08 |
| Steps | read aloud, the list of steps | APPROVED 2026-12-06 |
| Your CV / The job ad / The result | the three steps (3 names) | APPROVED 2026-12-08 |
| Your CV | box heading | APPROVED 2026-12-06 |
| Choose a PDF, Word (.docx) or .txt file, or paste the text below | CV box | APPROVED 2026-12-06 |
| Choose file | button | APPROVED 2026-12-06 |
| No file chosen | beside the button | APPROVED 2026-12-06 |
| The file is read on your device. Your CV is not sent until you press “Check my fit”. | CV box | APPROVED 2026-12-08 |
| Reading the file… | while a file is read | APPROVED 2026-12-06 |
| Your CV text (what was read from the file, or paste it here) | label of the text box | APPROVED 2026-12-06 |
| Your CV text appears here… | empty text box | APPROVED 2026-12-06 |
| What will be sent ({n} lines, {n} characters) | over the numbered lines | APPROVED 2026-12-06 |
| Next: the job ad | button | APPROVED 2026-12-08 |
| Too long: {n} of 8,000 characters. | beside the button, for a file, and from the server (version 1's sentence, new number) | APPROVED 2026-12-08 |
| Add your CV text first. | beside the button | APPROVED 2026-12-06 |
| Too many lines: {n} of 400. | beside the button | APPROVED 2026-12-06 |
| A line is longer than 1,000 characters; split it. | beside the button | APPROVED 2026-12-06 |
| This CV is too long. The limit is 20 pages or 8,000 characters. | a file that is too long to count (version 1's sentence, new number) | APPROVED 2026-12-08 |
| No text was found in this file. It may be a scan (a picture of a page). Paste your CV text into the box instead. | file message | APPROVED 2026-12-04 |
| This file type is not supported. Use a PDF, a Word file (.docx) or a .txt file, or paste your CV text into the box. | file message | APPROVED 2026-12-04 |
| This file is too big. The limit is 5 MB. | file message | APPROVED 2026-12-04 |
| This file could not be read. It may be damaged or protected by a password. Paste your CV text into the box instead. | file message | APPROVED 2026-12-04 |

### `/`: step 2, the job ad

| Sentence | Where it shows | State |
|---|---|---|
| The job ad | box heading | APPROVED 2026-12-06 |
| The job ad (paste the text, or its link) | label of the ad box | APPROVED 2026-12-08 |
| Paste the job ad's text, or its link, here… | empty ad box | APPROVED 2026-12-08 |
| When you press “Check my fit”, your CV lines and the job ad are sent to OpenRouter and on to the company that runs the AI model. Each request asks for no data collection and for Zero Data Retention. Nothing is stored on this site's server. | notice over the tick | APPROVED 2026-12-08 |
| Open the privacy page in a new tab | link in the notice | APPROVED 2026-12-06 |
| I understand that my CV lines and the job ad are sent to OpenRouter and to the company that runs the AI model, which reads them and answers. | the tick | APPROVED 2026-12-08 |
| Tick the box first, so we know you agree to the text being sent. | button pressed without the tick | APPROVED 2026-12-08 |
| Back | button | APPROVED 2026-12-08 |
| Check my fit | button | APPROVED 2026-12-08 |
| Checking… | button while it runs | APPROVED 2026-12-08 |
| Paste the job ad first. | beside the button | APPROVED 2026-12-08 |
| This ad is too long. The limit is 8,000 characters. | beside the button and from the server (version 1's sentence, new number) | APPROVED 2026-12-08 |

### `/`: the job link (step 2)

| Sentence | Where it shows | State |
|---|---|---|
| If you paste a link, our server opens that page to read the ad. It does not store the link or the page. The job site sees our server's request, not your address. | under the box while it holds a link | APPROVED 2026-12-08 |
| Read this link | button | APPROVED 2026-12-08 |
| Reading the link… | button while it reads | APPROVED 2026-12-08 |
| This is the text we read from the link. Check it and change what you like. Nothing has gone to the AI yet. | under the box after a read | APPROVED 2026-12-08 |
| That is a link. Press “Read this link” first, to see the text we read from it. | if a link is about to be checked | APPROVED 2026-12-08 |
| This site doesn't let us read its job pages. Copy the ad's text and paste it here instead. | a refused site, or its rules for automatic readers say no | APPROVED 2026-12-08 |
| This page doesn't look like a job ad. Paste the ad's text instead. | the page is not a job ad | APPROVED 2026-12-08 |
| That link can't be opened here. Paste the ad's text instead. | a link that cannot be used | APPROVED 2026-12-08 |
| We couldn't open that page. Paste the ad's text instead. | the page did not open | APPROVED 2026-12-08 |
| The site says that page isn't there. Paste the ad's text instead. | the page is not there | APPROVED 2026-12-08 |
| That page took too long to answer. Paste the ad's text instead. | too slow | APPROVED 2026-12-08 |
| That page is too big to read here. Paste the ad's text instead. | too big | APPROVED 2026-12-08 |
| That link isn't a web page we can read. Paste the ad's text instead. | not a web page | APPROVED 2026-12-08 |
| Reading links is used up for today. Paste the ad's text instead. | the day's link reads are used up | APPROVED 2026-12-08 |

### `/`: step 3, the report

{…} stands for a number, a name or a line of the visitor's own text.

| Sentence | Where it shows | State |
|---|---|---|
| Where you stand | heading | APPROVED 2026-12-08 |
| {job title}, {company} | under the heading (read from the ad by the AI) | not ours: from the ad |
| Strong | verdict (version 1's word) | APPROVED 2026-12-06 |
| Good | verdict (version 1's word) | APPROVED 2026-12-06 |
| Stretch | verdict (version 1's word) | APPROVED 2026-12-06 |
| Long shot | verdict (version 1's word) | APPROVED 2026-12-06 |
| Not enough to judge | verdict | APPROVED 2026-12-08 |
| Of {n} must-have requirement(s): {n} met, {n} partly, {n} missing; {n} could not be judged. | counts line | APPROVED 2026-12-08 |
| A must-have language or logistics requirement is missing. | under the counts | APPROVED 2026-12-08 |
| {n} requirement(s) the AI listed could not be found in the ad and was/were left out. | under the counts | APPROVED 2026-12-08 |
| Requirement by requirement | heading | APPROVED 2026-12-08 |
| Met | status of a requirement | APPROVED 2026-12-08 |
| Partly | status of a requirement | APPROVED 2026-12-08 |
| Missing | status of a requirement | APPROVED 2026-12-08 |
| Can't tell | status of a requirement | APPROVED 2026-12-08 |
| Couldn't confirm | status of a requirement | APPROVED 2026-12-08 |
| Must-have | group of a requirement | APPROVED 2026-12-08 |
| Nice to have | group of a requirement | APPROVED 2026-12-08 |
| Task | group of a requirement | APPROVED 2026-12-08 |
| Written by AI | label of a reason the AI wrote | APPROVED 2026-12-08 |
| Checked by code | label of a reason code wrote | APPROVED 2026-12-08 |
| Your CV lines | over the cited lines | APPROVED 2026-12-08 |
| Not found on your CV. | reason, by code | APPROVED 2026-12-07 |
| Your CV gives a lower level than the ad asks. | reason, by code | APPROVED 2026-12-07 |
| Your CV states this and it fits. | reason, by code | APPROVED 2026-12-07 |
| Your CV places you in the same country, not in the place the ad asks for. | reason, by code | APPROVED 2026-12-07 |
| Your CV states something that does not fit this. | reason, by code | APPROVED 2026-12-07 |
| Your CV does not say. | reason, by code | APPROVED 2026-12-07 |
| Your CV states hours that fit only in part. | reason, by code | APPROVED 2026-12-07 |
| The AI named a CV line that does not show this, so it is not counted. | reason, by code | APPROVED 2026-12-08 |
| The AI gave no answer for this. | reason, by code | APPROVED 2026-12-08 |
| What a CV can't show | heading | APPROVED 2026-12-08 |
| Your CV can't show these. Show them in your letter or interview. | under that heading | APPROVED 2026-12-08 |
| Lines that may hint at it | over a quality's lines | APPROVED 2026-12-08 |
| Check another ad | button | APPROVED 2026-12-08 |

### `/`: the access code

| Sentence | Where it shows | State |
|---|---|---|
| Access code | the box | APPROVED 2026-12-04 |
| Use this code | button | APPROVED 2026-12-04 |
| Forget the code | button | APPROVED 2026-12-04 |
| Enter the access code you were given, then press the button again. | no code yet | APPROVED 2026-12-04 |
| That access code was not accepted. Check it and try again. | wrong code | APPROVED 2026-12-04 |
| Type the access code first. | empty field | APPROVED 2026-12-04 |
| Access code kept in this tab until you close it. | after typing it | APPROVED 2026-12-04 |
| The access code was forgotten. | after forgetting it | APPROVED 2026-12-04 |
| This site is not set up to read yet. Please try again later. | the site has no code set | APPROVED 2026-12-04 |

### `/`: errors of a check

| Sentence | Where it shows | State |
|---|---|---|
| The daily limit of checks for this site is reached. Try again tomorrow. | the day's checks are used up | APPROVED 2026-12-08 |
| The AI credits for this site are used up for now. Try again later. | no AI credits | APPROVED 2026-12-07 |
| This check stopped before it finished, to keep its cost down. Trying again may work. | the token cap stopped the check | APPROVED 2026-12-08 |
| This site is not set up to read yet. Please try again later. | the AI key is not set | APPROVED 2026-12-08 |
| The AI reading is paused right now. Please try again later. | the AI is switched off | APPROVED 2026-12-04 |
| The AI service is busy right now. Please try again in a minute. | error | APPROVED 2026-12-06 |
| The AI service had a problem (status {n}). Please try again. | error | APPROVED 2026-12-06 |
| The AI answered, but not in the expected shape. Please try again. | error | APPROVED 2026-12-06 |
| Remove email addresses, phone numbers and links before sending. | the server still finds a contact detail | APPROVED 2026-12-06 |
| The server returned an error ({n}). | an error with no sentence (check or link) | APPROVED 2026-12-06 |
| Could not reach the server. Check your connection and try again. | no connection | APPROVED 2026-12-06 |

### `/`: delete everything saved on this device

Version 1's control, now also on version 2.

| Sentence | Where it shows | State |
|---|---|---|
| Delete everything saved on this device | button | APPROVED 2026-12-04 |
| Delete the saved profile, the saved ads, the applications board and everything else saved on this device? | question | APPROVED 2026-12-05 |
| A saved Light or Dark choice is removed too. | after the question and the result | APPROVED 2026-12-04 |
| Yes, delete everything | button | APPROVED 2026-12-04 |
| Cancel | button | APPROVED 2026-12-04 |
| Deleting… | while it runs | APPROVED 2026-12-04 |
| Deleted: the saved profile and ads on this device, and the access code and the tick kept for this tab. Text still on the screen goes away when you reload the page. | result | APPROVED 2026-12-04 |
| Forget the access code and the tick for this tab? | question when saving is not available | APPROVED 2026-12-04 |
| Forgotten: the access code and the tick kept for this tab. Text still on the screen goes away when you reload the page. | result when saving is not available | APPROVED 2026-12-04 |
| Saving is not available in this browser (private mode, blocked storage, or a page that is not secure). Everything else still works. | saving is not available (also on the board) | APPROVED 2026-12-04 |
| Could not delete everything. Try again, or clear this site's data in your browser settings. | the delete failed | APPROVED 2026-12-04 |

### `/privacy`

In the order of the page.

| Sentence | Where it shows | State |
|---|---|---|
| Privacy | heading and browser tab | APPROVED 2026-12-05 |
| What leaves your browser, and what is kept where. | page description | APPROVED 2026-12-05 |
| What leaves your browser, and when | heading | APPROVED 2026-12-05 |
| A CV file you choose is read on your device. When you press “Check my fit”, your numbered CV lines and the whole job ad go to our server, and from there to OpenRouter, which passes them to a company that runs the AI model (Claude Sonnet 5.5). | P1 | APPROVED 2026-12-08 |
| Before that, an automatic check takes email addresses, most phone numbers and some web links out of your CV lines. It can miss some formats, and it does not remove your name or address. Our server checks the lines again and refuses them if it still finds one. The job ad is not cleaned: an email address or phone number in it is sent as it is. | P2 | APPROVED 2026-12-08 |
| One check asks the AI four times: twice to read your CV lines (once for what you have done, once for where you are, when you are available and any work permit your CV states), once to read the ad, and once to compare the ad's requirements with your CV lines. | P3 | APPROVED 2026-12-08 |
| Every one of these requests asks OpenRouter for no data collection and for Zero Data Retention. | P4 | APPROVED 2026-12-08 |
| If an answer comes back in the wrong form, our server asks that step once more, with the same text and the first answer, unless that could take the check past its limit. After an error or a busy answer it does not ask again by itself. | P5 | APPROVED 2026-12-08 |
| A 'People at … on LinkedIn' link opens LinkedIn's people search in a new tab, only when you click it; LinkedIn sees the company name and, as with any visit to its site, what your browser sends with it. | same section | APPROVED 2026-12-05 |
| Send feedback opens your own email app with a message to the owner's address; nothing is sent until you send it yourself, and the owner reads it in his own mailbox. | same section | APPROVED 2026-12-06 |
| Who processes your text | heading | APPROVED 2026-12-05 |
| Two services receive your text from us: Vercel hosts our server, which receives it first, and OpenRouter passes it to the company that runs the AI model. | P9 | APPROVED 2026-12-08 |
| For each request the hosting service (Vercel) logs the time, the method, the path, the status, the host, your browser's user agent text, a request ID and the receiving location. Its firewall view also shows the visitor's IP address, country, network provider and browser type. | fact U4a | APPROVED 2026-12-05 |
| The hosting service’s documentation lists the retention of runtime logs as “1 hour of logs” on the Hobby plan, the plan this site uses. | fact U4b | APPROVED 2026-12-05 |
| On the plan this site uses, the hosting service’s firewall view shows at most the past day; longer views, up to 30 days, need a paid add-on this site does not have. Its documentation on this view does not say how long it keeps these records. | fact U4c | APPROVED 2026-12-05 |
| Our server code runs in the hosting service’s Washington, D.C., USA (East) region (iad1). | fact U5 | APPROVED 2026-12-05 |
| To limit abuse, the hosting service counts requests to paths that start with /api/ for each IP address in 60-second windows, and refuses a request with 'Too Many Requests' (429) after 10. | fact U9 | APPROVED 2026-12-05 |
| Source: {source}. Checked on: {date}. | under each fact | APPROVED 2026-12-05 |
| What is stored, and where | heading | APPROVED 2026-12-05 |
| Our server code keeps nothing from a check: no database, no file, no cache. The result is shown on the screen and is not saved. | P6 | APPROVED 2026-12-08 |
| A saved ad and a saved profile stay in this browser (IndexedDB). Saving sends nothing. A saved ad holds the whole ad text and the AI's reading of it. A saved profile holds the skills you confirmed, with the CV line each one was found on (word for word; this includes skills that are not in our skill list yet, and a note of which ones the AI read from your wording rather than from a name written in the line), the skills you added by hand, the skills you are learning with the date you expect them, and the cities, languages, work modes, years of experience and start date you entered. It also holds the date you saved it. It does not hold your whole CV. | same section | APPROVED 2026-12-05 |
| The applications board keeps statuses, dates and notes in this browser only; they are never sent. | same section | APPROVED 2026-12-05 |
| The access code is kept for this tab only. It is forgotten when you close the tab, when the server refuses it, when you press 'Forget the code', and when you press 'Yes, delete everything'. It is sent to our server with each send. | same section | APPROVED 2026-12-05 |
| If you choose Light or Dark, that choice is kept in this browser (localStorage). It is never sent anywhere. Choosing System, or 'Yes, delete everything', removes it. | same section | APPROVED 2026-12-05 |
| When the first screen loads it opens the saved-data database in your browser (it is created empty in a new browser). Nothing is written into it until you press a save button. | same section | APPROVED 2026-12-05 |
| The limits of a check | heading | APPROVED 2026-12-08 |
| Each running copy of our server answers at most 20 checks a day (the day starts at midnight UTC), so the site as a whole can answer more. A check that fails still counts. | P8 | APPROVED 2026-12-08 |
| Before each step our server estimates the most that step could use. If that could take one check past 40,000 tokens (a token is a small piece of text), the check stops there, says so and shows no result. What was already sent stays sent. | P10 | APPROVED 2026-12-08 |
| What is logged | heading | APPROVED 2026-12-05 |
| Each time our server asks the AI, it logs one short line: which step it was, which model, which version of our instructions, whether it worked and any error number, how long it took, the amount of text sent and received (counted in tokens), whether it had to ask twice, and the check's total so far. | P7 | APPROVED 2026-12-08 |
| For each check it also logs one short line: the number of steps, the tokens and an estimated cost, or what went wrong. | P7B | APPROVED 2026-12-08 |
| These lines never hold your CV, the job ad, a name, a quote, your access code or your IP address. | P7C | APPROVED 2026-12-08 |
| Our host, Vercel, keeps these logs for 1 hour on the plan we use. | P7D | APPROVED 2026-12-08 |
| Reading a job link | heading | APPROVED 2026-12-08 |
| If you paste a link, our server opens that page to read the ad. It does not store the link or the page. The job site sees our server's request, not your address. | J1 | APPROVED 2026-12-08 |
| Nothing is opened until you press “Read this link”. The text we read comes back into the box for you to check and change. It goes to the AI only if you then press “Check my fit”. | J2 | APPROVED 2026-12-08 |
| Our request says it comes from “CareerCopilot-LinkReader” and carries no cookie and no login. | J3 | APPROVED 2026-12-08 |
| Before opening a web page, our server reads the site's rules for automatic readers (robots.txt) and does not open a page they close. For Greenhouse and Lever links it asks their public job service instead. | J4 | APPROVED 2026-12-08 |
| We do not open links to LinkedIn, Indeed, Glassdoor, StepStone, XING or Monster. | J5 | APPROVED 2026-12-08 |
| Our server keeps a site's robots.txt, under the site's name, in its memory for a while (up to 500 sites). It logs nothing about a link. | J6 | APPROVED 2026-12-08 |
| Each running copy of our server reads at most 100 links a day, so the site as a whole can read more. | J7 | APPROVED 2026-12-08 |
| Cookies and analytics | heading | APPROVED 2026-12-05 |
| Our code has no analytics, tracking or advertising code and sets no cookies. | same section | APPROVED 2026-12-05 |
| No analytics code is in this app, and the hosting service’s own Web Analytics and Speed Insights are not switched on for this site. | fact U6 | APPROVED 2026-12-05 |
| Your controls | heading | APPROVED 2026-12-05 |
| 'Delete everything saved on this device' removes your saved profile and all your saved ads from this browser, and forgets the access code and the tick kept in this tab. It does not delete anything held by the AI service or the hosting service. | same section | APPROVED 2026-12-05 |
| The demo | heading | APPROVED 2026-12-05 |
| The demo uses invented data. What you do in the demo is not sent anywhere and not saved. | same section | APPROVED 2026-12-05 |
| Back to the app | link (also on the board and the plans page) | APPROVED 2026-12-05 |
| Try the demo with invented data | link (also on the plans page) | APPROVED 2026-12-05 |

### `/applications` (version 1's board)

Rows appear only for ads saved with version 1; version 2 saves none.

| Sentence | Where it shows | State |
|---|---|---|
| Applications | heading and tab | APPROVED 2026-12-05 |
| Your saved ads with their status, next-step date and note, kept in this browser. | page description | APPROVED 2026-12-05 |
| One row for each ad you saved. The status, date and note are kept in this browser only. | under the heading | APPROVED 2026-12-05 |
| No saved ads on this device. | no saved ad | APPROVED 2026-12-08 |
| No profile is saved on this device, so no fit level is shown. | no saved profile | APPROVED 2026-12-08 |
| The fit levels use your saved profile. | profile in use | APPROVED 2026-12-05 |
| Use this profile | button | APPROVED 2026-12-05 |
| A profile is saved on this device ({date}) | over that button | APPROVED 2026-12-06 |
| Filter by status | read aloud | APPROVED 2026-12-05 |
| All ({n}) | filter | APPROVED 2026-12-05 |
| {status} ({n}) | filter | APPROVED 2026-12-05 |
| To apply | status | APPROVED 2026-12-05 |
| Applied | status | APPROVED 2026-12-05 |
| Interview | status | APPROVED 2026-12-05 |
| Offer | status | APPROVED 2026-12-05 |
| Closed | status | APPROVED 2026-12-05 |
| No ad has this status. | empty filter | APPROVED 2026-12-05 |
| Fit: not shown | row | APPROVED 2026-12-05 |
| Fit: {level} (judged: {kinds}) | row | APPROVED 2026-12-06 |
| Saved on {date} | row | APPROVED 2026-12-05 |
| Status | row | APPROVED 2026-12-05 |
| Next step | row | APPROVED 2026-12-05 |
| Note | row | APPROVED 2026-12-05 |
| {n} of 280 characters | under the note | APPROVED 2026-12-05 |
| Save | button | APPROVED 2026-12-05 |
| Delete | button | APPROVED 2026-12-05 |
| Delete this saved ad with its status, date and note? | question | APPROVED 2026-12-05 |
| Yes, delete it | button | APPROVED 2026-12-05 |
| Cancel | button | APPROVED 2026-12-05 |
| Download as CSV | button | APPROVED 2026-12-05 |
| People at {company} on LinkedIn | link | APPROVED 2026-12-05 |
| Opens LinkedIn's people search in a new tab; LinkedIn sees the company name. | under the link | APPROVED 2026-12-05 |
| Saved on this device. | after Save | APPROVED 2026-12-04 |
| The saved ad was deleted. | after Delete | APPROVED 2026-12-04 |
| That saved ad is no longer there. | the ad is gone | APPROVED 2026-12-04 |
| Your browser says its storage is full, so nothing was saved. | storage full | APPROVED 2026-12-04 |
| Saving did not work, and we could not confirm that anything was saved. | saving failed | APPROVED 2026-12-04 |
| The saved data could not be read. You can delete it below. | saved data unreadable | APPROVED 2026-12-04 |
| This was saved by a newer version of the app, so it is left untouched. You can delete it below. | newer saved data | APPROVED 2026-12-04 |
| Could not delete the saved ad. Try again, or clear this site's data in your browser settings. | the delete failed | APPROVED 2026-12-04 |
| {n} saved ad(s) could not be read. | over the board | APPROVED 2026-12-04 |
| {n} saved ad(s) was/were saved by a newer version of the app and is/are left untouched. | over the board | APPROVED 2026-12-04 |

### `/plans` (version 1)

Reached from the demo's bundle note, or by its address.

| Sentence | Where it shows | State |
|---|---|---|
| Plans | heading and tab | APPROVED 2026-12-05 |
| Planned prices. Nothing is for sale. | page description | APPROVED 2026-12-05 |
| Planned prices. Nothing is for sale; this page shows how the product could earn money. | notice | APPROVED 2026-12-05 |
| Free | plan | APPROVED 2026-12-05 |
| Fit report with your CV line as proof | in the free plan | APPROVED 2026-12-05 |
| Complete bundle | plan | APPROVED 2026-12-05 |
| €9 per ad (planned) | price | APPROVED 2026-12-05 |
| A CV tailored to the ad | in the bundle | APPROVED 2026-12-05 |
| A cover letter in English or German | in the bundle | APPROVED 2026-12-05 |
| A short brief on the company | in the bundle | APPROVED 2026-12-05 |
| A mock interview | in the bundle | APPROVED 2026-12-05 |
| Hiring manager finder: likely hiring managers at the company, and a work email where a data provider has one | in the bundle | APPROVED 2026-12-05 |
| Application workflow: reminders, and follow-up emails drafted for you to send | in the bundle | APPROVED 2026-12-05 |

### `/demo` (version 1's demo)

The lines the demo shows as it opens, and after every ad and button is pressed. Sentences that appear only after a visitor changes the demo's ticks or settings are not listed: they are version 1's report, live today and unchanged.

| Sentence | Where it shows | State |
|---|---|---|
| Demo: invented data. The person, the CV and the ten job ads are made up. Nothing you do here is saved or sent anywhere. | top of the demo | APPROVED 2026-12-06 |
| Leave the demo | top of the demo | APPROVED 2026-12-06 |
| Career Co-pilot demo | top of the demo | APPROVED 2026-12-06 |
| The AI readings, CV bullets and interview packs in this demo were prepared in advance and are part of this page. No AI is used here, and nothing you do in the demo is sent anywhere. This demo shows an earlier version of the app. The live version checks your CV against one job ad at a time. | top of the demo | APPROVED 2026-12-08 |
| Untick a skill below and watch the fit levels change. | top of the demo | APPROVED 2026-12-06 |
| Preparing the demo ... | while it loads, or if it fails | APPROVED 2026-12-06 |
| The demo could not start in this browser. Leave the demo and try again. | while it loads, or if it fails | APPROVED 2026-12-06 |
| The invented CV | the invented CV and profile | APPROVED 2026-12-06 |
| Show the eight lines of the invented CV | the invented CV and profile | APPROVED 2026-12-06 |
| Confirm your profile | the invented CV and profile | APPROVED 2026-12-06 |
| Skills found in your CV | the invented CV and profile | APPROVED 2026-12-06 |
| {skill} (CV line {n}) | the invented CV and profile | APPROVED 2026-12-06 |
| Add a skill by hand | the invented CV and profile | APPROVED 2026-12-06 |
| Skill name | the invented CV and profile | APPROVED 2026-12-06 |
| Add | the invented CV and profile | APPROVED 2026-12-06 |
| Skills you are learning | the invented CV and profile | APPROVED 2026-12-06 |
| Skill you are learning | the invented CV and profile | APPROVED 2026-12-06 |
| Expected date | the invented CV and profile | APPROVED 2026-12-06 |
| What the job should be judged against | the invented CV and profile | APPROVED 2026-12-06 |
| Set only what you want judged. Anything you leave empty stays “not judged” in the report. | the invented CV and profile | APPROVED 2026-12-06 |
| Languages | the invented CV and profile | APPROVED 2026-12-06 |
| Language | the invented CV and profile | APPROVED 2026-12-06 |
| Level | the invented CV and profile | APPROVED 2026-12-06 |
| Cities you can work in (separate with commas) | the invented CV and profile | APPROVED 2026-12-06 |
| Berlin, Manchester | the invented CV and profile | APPROVED 2026-12-06 |
| Work modes you accept | the invented CV and profile | APPROVED 2026-12-06 |
| On-site | the invented CV and profile | APPROVED 2026-12-06 |
| Hybrid | the invented CV and profile | APPROVED 2026-12-06 |
| Remote | the invented CV and profile | APPROVED 2026-12-06 |
| Years of experience (total) | the invented CV and profile | APPROVED 2026-12-06 |
| e.g. 3 | the invented CV and profile | APPROVED 2026-12-06 |
| Available from | the invented CV and profile | APPROVED 2026-12-06 |
| English, German, French, Spanish, Italian, Portuguese, Dutch, Polish, Hindi, Kannada | the invented CV and profile | APPROVED 2026-12-06 |
| A1, A2, B1, B2, C1, C2 | the invented CV and profile | APPROVED 2026-12-06 |
| A skill added by hand has no CV line, so it does not count. | the invented CV and profile | APPROVED 2026-12-05 |
| Saved ads | saved ads | APPROVED 2026-12-06 |
| Open | saved ads | APPROVED 2026-12-06 |
| {title}, {company} ({date}) | saved ads | APPROVED 2026-12-06 |
| Fit: {level} (judged: {kinds}) | saved ads | APPROVED 2026-12-06 |
| Long shot because of location: The job is in {city}; the cities on your profile are: {cities}. That can't be closed soon. | saved ads | APPROVED 2026-12-06 |
| What to learn | what to learn | APPROVED 2026-12-06 |
| Skills you are missing across your {n} saved ads | what to learn | APPROVED 2026-12-06 |
| (Counted against the profile in use. Must-haves and nice-to-haves are counted apart.) | what to learn | APPROVED 2026-12-06 |
| {skill}: must-have in {n} ads, nice-to-have in {n} ad | what to learn | APPROVED 2026-12-06 |
| {n} of your {n} counted saved ads is held back by something other than skills (location), so learning the skills above may not open it. | what to learn | APPROVED 2026-12-06 |
| Already Strong: {n} jobs ({jobs}) | what to learn | APPROVED 2026-12-06 |
| Skills to build, in order: | what to learn | APPROVED 2026-12-06 |
| {n}. {skill}: unlocks {n} jobs ({jobs}). Total so far: {n} jobs. | what to learn | APPROVED 2026-12-06 |
| Blocked jobs (skills alone can't make these Strong): {n} | what to learn | APPROVED 2026-12-06 |
| - {job}: blocked by {n} thing; it can't be closed soon | what to learn | APPROVED 2026-12-06 |
| (can't be closed soon) The job is in {city}; the cities on your profile are: {cities}. | what to learn | APPROVED 2026-12-06 |
| Timeline from skills in progress: none. | what to learn | APPROVED 2026-12-06 |
| Make my roadmap report | roadmap report | APPROVED 2026-12-06 |
| Hide the roadmap report | roadmap report | APPROVED 2026-12-06 |
| Your roadmap report | roadmap report | APPROVED 2026-12-06 |
| Based on {n} saved ads we could judge and the profile in use. Every number was counted by the app from them; none is a prediction. | roadmap report | APPROVED 2026-12-06 |
| Asked as a must-have in {n} of your {n} saved ads, and as a nice-to-have in {n}. | roadmap report | APPROVED 2026-12-06 |
| A skill can be asked in more ads than it unlocks: an ad may need more than one skill, may already be unlocked by a skill higher up this list, or may be held back by something other than skills. | roadmap report | APPROVED 2026-12-06 |
| Copy report as text | roadmap report | APPROVED 2026-12-06 |
| Show my analytics | analytics | APPROVED 2026-12-06 |
| Hide the analytics | analytics | APPROVED 2026-12-06 |
| Your analytics | analytics | APPROVED 2026-12-06 |
| Fit levels across your saved ads | analytics | APPROVED 2026-12-06 |
| (These are the levels shown on your saved ads, counted against the profile in use.) | analytics | APPROVED 2026-12-06 |
| {level}: {n} of your {n} saved ads | analytics | APPROVED 2026-12-06 |
| Skills asked across your {n} saved ads | analytics | APPROVED 2026-12-06 |
| {skill} (on your profile / not on your profile): must-have in {n} ads, nice-to-have in {n} ad | analytics | APPROVED 2026-12-06 |
| Skills of yours that are asked for in your {n} saved ads | analytics | APPROVED 2026-12-06 |
| In short | short report of an ad | APPROVED 2026-12-05 |
| {n} of {n} must-haves met | short report of an ad | APPROVED 2026-12-05 |
| {n} of {n} must-have met | short report of an ad | APPROVED 2026-12-05 |
| Top met requirements | short report of an ad | APPROVED 2026-12-05 |
| Top missing requirements | short report of an ad | APPROVED 2026-12-05 |
| No requirement is shown as met. | short report of an ad | APPROVED 2026-12-05 |
| No requirement is shown as missing. | short report of an ad | APPROVED 2026-12-05 |
| CV line {n} | short report of an ad | APPROVED 2026-12-05 |
| See full report | short report of an ad | APPROVED 2026-12-05 |
| Hide full report | short report of an ad | APPROVED 2026-12-05 |
| It is off in the demo, which sends nothing. | short report of an ad, and the demo's board | APPROVED 2026-12-08 |
| Show the prepared interview pack | short report of an ad | APPROVED 2026-12-06 |
| Hide the interview pack | short report of an ad | APPROVED 2026-12-06 |
| No prepared pack for this ad. | short report of an ad | APPROVED 2026-12-06 |
| Complete bundle for this ad: €9 | bundle note | APPROVED 2026-12-05 |
| Not available yet. A planned paid bundle: a CV tailored to this ad, a cover letter in English or German, a short brief on the company, and a mock interview. Hiring manager finder: likely hiring managers at the company, and a work email where a data provider has one. Application workflow: reminders, and follow-up emails drafted for you to send. Career Co-pilot is a portfolio project: nothing is sold and no payment is taken. | bundle note | APPROVED 2026-12-05 |
| See the plans | bundle note | APPROVED 2026-12-05 |
| You meet all {n} must-haves on your profile. | full report | APPROVED 2026-12-06 |
| You meet the only must-have on your profile. | full report | APPROVED 2026-12-06 |
| One must-have is missing: {skill}. | full report | APPROVED 2026-12-06 |
| {n} of {n} must-haves are missing: {skills}. | full report | APPROVED 2026-12-06 |
| No conflict was found in what you set. | full report | APPROVED 2026-12-06 |
| {n} conflict was found in what you set (listed below). | full report | APPROVED 2026-12-06 |
| Conflicts found in what you set: | full report | APPROVED 2026-12-06 |
| Not judged here: language, work mode, years, start date. | full report | APPROVED 2026-12-06 |
| Must-haves met: {n} of {n}. Nice-to-haves met: {n} of {n}. | full report | APPROVED 2026-12-06 |
| Evidence for each skill is the CV line it came from. A kind you did not set is not judged. Skill levels (such as advanced) are not compared. | full report | APPROVED 2026-12-06 |
| Checked and fine: | full report | APPROVED 2026-12-06 |
| Location: fine. The job is in {city}, and {city} is on your profile. | full report | APPROVED 2026-12-06 |
| Must-haves | full report | APPROVED 2026-12-06 |
| Nice-to-haves | full report | APPROVED 2026-12-06 |
| Met | full report | APPROVED 2026-12-06 |
| Missing | full report | APPROVED 2026-12-06 |
| — {skill}: CV line {n}: "{line}" | full report | APPROVED 2026-12-06 |
| — {skill}: not on your profile | full report | APPROVED 2026-12-06 |
| Not judged: | full report | APPROVED 2026-12-06 |
| Language: not judged (you did not set yours, and the ad does not say). | full report | APPROVED 2026-12-06 |
| Work mode: the ad says {mode}; not judged because you did not set yours. | full report | APPROVED 2026-12-06 |
| Years: not judged (you did not set yours, and the ad does not say). | full report | APPROVED 2026-12-06 |
| Start date: not judged (you did not set yours, and the ad does not say). | full report | APPROVED 2026-12-06 |
| CV bullets for this ad | prepared CV bullets | APPROVED 2026-12-06 |
| Each bullet is built from the words of the CV line shown under it. Read each one before you use it. | prepared CV bullets | APPROVED 2026-12-06 |
| from your CV line {n}: "{line}" | prepared CV bullets | APPROVED 2026-12-06 |
| from your CV line {n} | prepared CV bullets | APPROVED 2026-12-06 |
| Copy bullets as text | prepared CV bullets | APPROVED 2026-12-06 |
| No requirement of this ad is met by a line of your CV, so there is nothing to write from. | prepared CV bullets | APPROVED 2026-12-06 |
| Could not copy. Select the text and copy it by hand. | prepared CV bullets | APPROVED 2026-12-06 |
| Prepared in advance by AI from this invented CV, and checked by code. No AI is used here. | prepared CV bullets | APPROVED 2026-12-05 |
| No prepared bullets for this ad. | prepared CV bullets | APPROVED 2026-12-05 |
| Interview pack | prepared interview pack | APPROVED 2026-12-05 |
| Likely questions, with an outline of an answer | prepared interview pack | APPROVED 2026-12-05 |
| No answer outline: the fit report shows this requirement as missing. | prepared interview pack | APPROVED 2026-12-05 |
| What is missing, and how to talk about it | prepared interview pack | APPROVED 2026-12-05 |
| No must-have of this ad is missing. | prepared interview pack | APPROVED 2026-12-05 |
| Questions you could ask the employer | prepared interview pack | APPROVED 2026-12-05 |
| Why me | prepared interview pack | APPROVED 2026-12-05 |
| CV line {n}: "{line}" | prepared interview pack | APPROVED 2026-12-05 |
| Download as a text file | prepared interview pack | APPROVED 2026-12-05 |

### `/demo/applications` (version 1)

The board's words are in the `/applications` table.

| Sentence | Where it shows | State |
|---|---|---|
| Invented statuses, dates and notes for the demo's ten ads. Nothing here is saved or sent. | under the heading | APPROVED 2026-12-05 |
| Back to the demo | link | APPROVED 2026-12-05 |
| Status: {status} | row | APPROVED 2026-12-05 |
| Next step: {date} | row | APPROVED 2026-12-05 |
| Note: {note} | row | APPROVED 2026-12-05 |

## Written by the AI: not ours to approve word by word

| What | Where |
|---|---|
| The reason of a requirement, labelled "Written by AI" | `/`, step 3 |
| The job title and company, read from the ad | `/`, step 3 |
| The words of each requirement and quality: copied from the ad by the AI, and kept only if code finds them in the ad | `/`, step 3 |
| The CV bullets and interview packs of the demo, written once in advance from the invented CV | `/demo` |

## Not listed

- The visitor's own text (CV lines, the ad) and the demo's invented person, ads, statuses and notes.
- The framework's own "This page could not be found." for an address with no page.
- "A CV cannot show a quality." (approved 2026-12-07): the report lists qualities without a reason, so it never shows.
