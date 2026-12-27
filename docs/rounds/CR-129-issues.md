# CR-129: six people walk through it (part 2), and what was found

## The six, written down before their pictures were looked at

| No | Who | What they want | "Done" for them |
|---|---|---|---|
| 1 | A nurse moving to an office job; an honest two-year gap; does not know what "must-have" means. One-page Word CV; English and German ads. | To know whether an office job is realistic and what is missing. | She knows which requirements she meets, sees her own words as proof, understands "must-have", and knows what to do next. |
| 2 | A new graduate with a two-column CV from a design tool; its text comes out in the wrong order. PDF; a "junior, 5 years" ad. | To know whether software reads the CV properly, and whether to apply. | The page shows that the order is wrong and how to repair it; the contradiction in the ad does not crush them. |
| 3 | A mechanical engineer in Germany: three-page Lebenslauf, umlauts, tables, a photo. German ad with 25 requirements. | A clear answer on a long ad without reading for ten minutes. | Sees the count, finds the gaps quickly, trusts the lines shown. |
| 4 | A career coach checking five CVs in a row on one computer. | Each client's result, never mixed up. | At every moment the page shows whose CV and which ad the result belongs to. |
| 5 | Someone with 80 applications and only rejections; tired. An ad that is mostly praise. | To hear the truth without being put down, and one thing to do. | No cruel or hollow sentence; a next step they can take today. |
| 6 | A recruiter with three minutes and no code. | To see what it does and whether to trust it. | Understands it in ten seconds, sees a full result in the demo, finds something to try on a file. |

## How the walks were made
- A script drove Chromium on the production build at 1280x800 and 390x844 and took a picture at every step (`screenshots/cr-129/`, not committed).
- Where the AI would answer, hand-written answers went through the app's own checking code. No AI was asked anything.
- Two fresh AI helpers at a time saw only the pictures and spoke as the person; then the builder looked. Both are AI: this is not a user test.

## Findings (part 2, then part 3)
Scale: 0 not a problem, 1 cosmetic, 2 small, 3 big, 4 stops the person. "Who": persons 1 to 6, or B for the builder's own look. Pictures are named `walk/size-step`.

| No | Bad | Who | Where (picture) | What, and why it hurts |
|---|---|---|---|---|
| F1 | 3 | 4, B | 4-coach/desktop 12, 13 | "New check" keeps the last CV in the box: the coach's next client starts with the previous client's CV. |
| F2 | 4 | 4, B | any result | The result says "Checked against your CV" and nowhere whose CV (no name, no file name): five results cannot be told apart. |
| F3 | 3 | 2 | 2-graduate 06, 07, 14 | A two-column PDF is read out of order and neither the CV step nor the result says so. |
| F4 | 4 | 2, 6 | front page, menu | The CV file check has no door: its only link is at the foot of a result that needs a code. |
| F5 | 3 | 1 | 1-nurse/desktop 13 | "Must-have" (and "Nice to have", "Task") is never explained. |
| F6 | 3 | 1, 2 | 1-nurse 14, 2-graduate 16 | Advice says "No line of your CV is shown for this one" for a requirement whose card above shows a CV line. |
| F7 | 3 | 1, 2, 5 | 1-nurse 15, 2-graduate 17 | Interview prep says the same under a "Strength" the check proved with a line. |
| F8 | 3 | 1, 2 | 1-nurse 14, 2-graduate 16 | After it worked, the access-code box stays open under the advice and the questions with an empty field and "Needs an access code": it reads as a failure. |
| F9 | 3 | 2 | 2-graduate 15 | "Junior" and "5 years" in one ad: nothing says the ad contradicts itself; the person reads it as their failing. |
| F10 | 3 | 1, B | 1-nurse/desktop 13 | Tiles count must-haves only ("1 partly, 1 missing") while the list shows two Partly and three Missing; a Task row comes first. |
| F11 | 2 | 2 | 2-graduate-de 14 | "1 must-have could not be judged" is one small line, so the tiles seem not to add up. |
| F12 | 4 | 6, B | 6-recruiter/desktop 11 | `/demo/applications` rates the demo's ads with the version 1 engine: a "Long shot" ad reads "Good". Seven of the ten differ. Reached only by its address. |
| F13 | 3 | B | 6-recruiter/desktop 10 | "Applications" is first in the menu and, in this version, can only ever be empty: nothing saves ads any more. |
| F14 | 2 | B | 1-nurse 09 | Without a code, the CV lines are sent to the server and refused there; the box should ask before anything is sent. It is also the only console error of the walks besides the planned 404. |
| F15 | 2 | 1, 2, 3 | 1-nurse 14 | "A project cannot add years, but it can show the kind of work" appears with no project shown. |
| F16 | 2 | 1 | 1-nurse/phone 13 | Advice sits at the very bottom; the top of a result offers only "Check another ad". |
| F17 | 3 | 1, 4 | any result | A result cannot be printed or saved cleanly, and it is gone on reload. |
| F18 | 2 | 2 | 2-graduate 02 | The file check says to use one column but not how in Word, Canva or Google Docs, and nothing compares a second file. |
| F19 | 2 | 1 | 1-nurse 12 | "Good" in a proud green tile beside a missing must-have; "Long shot" gets the same look. |
| F20 | 2 | 1, 2 | 1-nurse-de 12 to 15 | A German CV and German ad get an English page, English advice and English questions. |
| F21 | 2 | 1 | 1-nurse 14 | "Code removes parts..." beside an "access code": "code" reads as the access code. |
| F22 | 1 | 1, 2 | 1-nurse 14 | "2 parts of the advice did not pass the check": which check, and what is gone, is not said. |
| F23 | 1 | 1 | 1-nurse 13 | "L8:" looks like an error code; nothing says it is a line number. |
| F24 | 1 | 1, 2 | 1-nurse 04 | The CV boxes are small and cut lines in half. |
| F25 | 1 | B | 6-recruiter 15 | The 404 page is bare: no way on except "Back to the app". |
| F26 | 1 | 2 | 2-graduate 14 | "Show the full line" looks like grey text, not a button. |
| F27 | 1 | 2 | 1-nurse 07, 2-graduate 02 | "OpenRouter", "Zero Data Retention", "Type 3 font" mean nothing to a lay reader. |
| F28 | 2 | 1, 2 | front page | A code is needed for your own CV, and it is only asked for after the CV and the ad are in. (The code itself is the owner's decision.) |
| F36 | 3 | 4 | 4-coach 14 | The ad box is emptied for every client: the same ad has to be fetched and pasted five times. |
| F37 | 2 | 4 | 4-coach 11 | "Your CV gives a lower level than the ad asks" quotes no CV line and names no language. |
| F38 | 2 | 4 | 4-coach/phone 10 | "New check" is inside the menu on a phone; the one big button on a result is "Check another ad". |
| F39 | 1 | 4 | 4-coach 14 | The tick stays on for the next client, and the page says "you" while a coach checks someone else. |
| F41 | 4 | 5 | 5-tired 11 | A result says "Long shot" and offers nothing to do today: no next step that is in the person's hands. |
| F42 | 2 | 5 | 5-tired 11 | "A must-have language is missing, so it is Long shot" stands over three missing must-haves, as if the language alone decided. |
| F43 | 2 | 5 | 5-tired/phone 10 | "Long shot" with "Must-haves met" under it reads as the opposite at a glance. |
| F44 | 1 | 5 | 5-tired 11 | The ad's praise ("You are a visionary") is handed back as something to show in the letter. |
| F45 | 3 | 6 | 6-recruiter 04, 06 | The demo never shows a job ad's own text: nobody can check what was asked or left out. |
| F46 | 3 | 6 | 6-recruiter 03 | "Prepared in advance" does not say that a person wrote the AI's part by hand: it can be taken for real AI output. |
| F47 | 3 | 6, 1 | 6-recruiter 04 | "Strong", "Good", "Stretch", "Long shot" are never explained; 3 of 4 is Strong on one ad and Good on another. |
| F48 | 2 | 6 | 6-recruiter 04 | Only two of the ten ads carry advice and interview prep, and the list does not say which. |
| F49 | 2 | 6 | 6-recruiter 06 | "From your CV" is a closed fold that does not look like one: the proof seems to be missing. |
| F50 | 2 | 6 | 6-recruiter 03 | The demo carries no product name: a forwarded picture does not show what it is. |
| F51 | 2 | 6 | 6-recruiter 09, 12 | The privacy page shows internal working notes; the Plans page names a hiring-manager email finder with nothing about how that data is handled. (Both pages are outside tonight's changes: proposals.) |
| F52 | 2 | 6 | 6-recruiter 04 | One demo verdict reads "Partly" beside a note that says the CV does not show it (the owner's demo data: proposal). |
| F53 | 2 | 6 | 6-recruiter 11 | The demo's tracker has ten dead buttons and dates already past. |
| F54 | 2 | B | every page, phone | At 200% text the theme switch sticks out of the screen by up to 22px. |

## Part 3: breaking it (scripted, on the old build; picture names in screenshots/cr-129/)

| No | Bad | Who found it | Where | What happens, and why it matters |
|---|---|---|---|---|
| F55 | 2 | script | CV step, a file | A binary file renamed .txt is put into the CV box as signs, without a word. |
| F56 | 3 | script | CV step and CV file check, offline | A PDF chosen without a connection is called "damaged or protected by a password". The person would repair a file that is fine. |
| F57 | 3 | script | front page, reload | A reload or a closed tab loses the pasted CV and ad without a question. |
| F58 | 3 | script | after "Check my fit" | A server answer that is only half a report replaces the page with "This page couldn't load"; what was typed is gone. |
| F59 | 3 | script | storage full | The consent box cannot be ticked and a typed access code is lost, so no check can run (private windows of some browsers behave so). |

**Not counted, because the hand-written stand-in answers caused them:** identical advice sentences under every gap; interview hints made of odd words from a line; the German walk's "Your CV does not say" for Berlin (the stand-in gave no place); reasons about ward work under the coach's clients and "since 2016" under a 2020 line.
| F29 | 3 | 3 | 3-engineer-de 13 | 22 cards in one mixed list: no way to go straight to the gaps, and the tiles cannot be pressed. |
| F30 | 2 | 3 | 3-engineer-de 12, 14 | "Couldn't confirm" gives no next step; advice leaves some unmet must-haves out without naming them. |
| F31 | 2 | 3, 1 | 3-engineer-de 11 | While checking, only the button text changes: no sign of how long, and no answer at all if the server stays silent. |
| F32 | 1 | 3 | 3-engineer-de 16 | The file check's summary counts 6 of its 7 checks: "not checked" is left out. |
| F33 | 1 | 3 | 3-engineer-de/phone 12 | "must-have" breaks across two lines on the phone. |
| F34 | 2 | B | every page (headers) | No content policy, no framing, no sniffing or referrer header is sent. |
| F35 | 1 | B | `/v2/ats` (page head) | The CV file check has no description of its own for search and shared links; the 404 page carries two titles. |
