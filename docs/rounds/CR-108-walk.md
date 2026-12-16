# CR-108: the walk, issue by issue

Walked on 2026-12-16 with `npm run e2e:walk` (e2e/walk.flow.ts): the three switches on (CV file check, interview prep, advice for the gaps), the Market view off, every `/api` answer saved and invented, no paid call. The pictures are in `private/cr108-walk/<view>/` (git-ignored; views: `desktop`, `desktop-dark`, `phone`, `phone-dark`). The numbers behind them (page width, small controls, accessibility scan) are in `measures.jsonl` in the same folders.

**What the machine found:** no page is wider than its screen on any view; the accessibility scan (all weights, not only serious) found nothing on any of the 14 screens in any view; dark and light show the same layout and heights. What a scan cannot see is below.

Heuristics: N1 visibility of system status; N2 match with the real world; N3 user control and freedom; N4 consistency and standards; N5 error prevention; N6 recognition rather than recall; N7 flexibility and efficiency; N8 aesthetic and minimalist design; N9 help to recognise and recover from errors; N10 help and documentation. Severity (Nielsen): 1 cosmetic, 2 minor, 3 major, 4 catastrophe.

| # | Screen and picture (file name, in each view's folder) | Heuristic | Sev | What a first-time job seeker meets | New feature needed? | Status |
|---|---|---|---|---|---|---|
| 1 | Result, then CV file check: `04-result`, `07-ats-empty`, `07c-ats-faulty` | N3 | 3 | The link "CV file check" under the result opens in the same tab. The result and the advice are held only on that page, so they are gone; the file-check page has no top bar and no way back except the browser's Back button. | no | **Fixed (F1)** |
| 2 | CV step and ad step with an empty box: `02-cv-empty`, `03-ad-empty` | N1, N9 | 2 | "Next: the job ad" and "Check my fit" are greyed out and nothing says why; the sentences that say why exist in the code but show only after something is typed. | no | **Fixed (F2)** |
| 3 | Ad step without the tick, and the advice button under a result: `03b-ad-no-tick`, `05-advice-before` | N9, N5 | 2 | The "tick the box first" message sits by the button; the box itself is not marked and the focus does not go to it. Under a result the box is above the two sections, so the message can be far from it. | no | **Fixed (F3)** |
| 4 | Result on a phone: `04-result` | N8 | 2 | The three counts are three full-width cards and say again what the headline and the big card say: about 700 px of scrolling before the first requirement. | no | **Fixed (F4)** |
| 5 | Result, under the requirements: `04-result`, `05-advice-before` | N6 | 2 | The agreement box comes back, already ticked, with no words before it. A person cannot tell it belongs to the two buttons below. | no (one DRAFT sentence) | **Fixed (F5)** |
| 6 | Privacy page: `08-privacy` | N6, N7 | 2 | 5,100 px on a computer and 7,400 px on a phone of text with no list of what is on the page and no jump links. | no | Not fixed: the page's words and layout need the owner's approval |
| 7 | Privacy page: `08-privacy` | N2 | 2 | Words a job seeker does not use: IndexedDB, localStorage, tokens, "Hobby plan", "Zero Data Retention". | no | Not fixed: privacy words are the owner's |
| 8 | Result: `04-result` | N7 | 2 | Tap targets under 44 px: the "Privacy" link is 47 x 30, "CV file check" 95 x 40, "Open the privacy page in a new tab" 228 x 42 (see `measures.jsonl`). The theme buttons on a computer are 40 px tall. | no | Not fixed (next round) |
| 9 | CV step, phone: `02b-cv-filled` | N8, N1 | 2 | "What will be sent" is a small box that scrolls inside the page and cuts the 5th line. | no | Not fixed |
| 10 | CV file check with faults: `07c-ats-faulty` | N1, N8 | 2 | The counts say "2 problems" but the two problem rows sit among the passes; a person scans all seven rows to find them. | no | Not fixed (order of the rows is pinned by a test) |
| 11 | Result: `04-result` | N10 | 2 | Nothing explains "Long shot" or the difference between "Written by AI" and "Checked by code". | yes: help text | Not fixed |
| 12 | Home and CV step: `01-home`, `02-cv-empty` | N4 | 1 | The CV step sits inside the dark home page; the ad step is on a plain page with a big "Career Co-pilot" heading: the page changes look between step 1 and step 2. | no | Not fixed |
| 13 | Home: `01-home` | N8 | 1 | The sentence "The file is read on your device. Your CV is not sent until you press "Check my fit"." is on the page twice (under the CV box and in "Your CV stays yours"). | no | Not fixed (existing sentences) |
| 14 | Home and ad step: `01-home`, `03-ad-empty` | N4 | 1 | The first button is "Check my fit" (top), step 1's button is "Next: the job ad", step 2's is "Check my fit" again: same words for two different actions. | no | Not fixed |
| 15 | Advice and interview prep, phone: `06-interview` | N8 | 1 | After both are asked, the page is 4,088 px long and neither part can be folded. | no | Not fixed |
| 16 | Result: `04-result` | N8 | 1 | The counts are said three times (headline, big card, three cards): F4 shrinks the cards, it does not remove them. | no | Partly fixed (F4) |
| 17 | Home, phone: `01-home` | N7 | 1 | The top bar keeps "Try the demo" and "Privacy" but drops "Applications", and the theme switch becomes one round icon. | no | Not fixed |
| 18 | CV file check: `07b-ats-good` | N10 | 1 | "What the software sees" shows plain text with no sentence on how to read it. | yes | Not fixed |
| 19 | Result: `04-result` | N6 | 1 | The line "1 requirement the AI listed could not be found in the ad and was left out." is easy to miss and says nothing about what to do. | no | Not fixed |

## The top 5 and why these

Ranked by severity first, then by how many people meet it. Each needs no new page, no new request and nothing new kept in the browser. #1 is the only 3. #2 to #5 are the 2s that every first-time visitor meets (a greyed button, a missed tick, the phone's first screen, the repeated agreement box); the other 2s touch one page or need the owner (privacy page) or a new feature (help text), or are tap-size work that is next in line.

| Fix | Issue | What changes | Test (e2e/cr108.flow.ts, desktop, phone, light, dark) |
|---|---|---|---|
| F1 | #1 | The link opens the check in a new tab (so the result stays), says so in words (DRAFT L51/S131), and the check page gets a link back to the app, which is an existing sentence. | R1: the link opens a new tab, the first tab still holds the result and the advice, the back link goes to /v2 and is 44 px tall, no serious accessibility finding. Break: the link without a new tab turns it red. |
| F2 | #2 | An empty CV box or empty ad box says why the button waits, in the existing sentences, in a quiet style; the button points to the sentence. | R2: the sentence is there while the box is empty, tied to the button, gone when something is typed. Break: the sentence hidden while empty turns it red. |
| F3 | #3 | A missing tick marks the box as wrong, ties the message to it and moves the focus to it, on the ad step and under a result. | R3: focus on the box, aria-invalid, the message is its description, cleared when ticked; nothing is sent. Break: no focus move turns it red. |
| F4 | #4 | On a phone the three counts sit in one row. | R4: the three cards share one row; the first requirement starts within the height of the screen (before 940 px, after 804 px on the 390 px phone); a computer is as before. Break: one column again turns it red. |
| F5 | #5 | A short lead-in (DRAFT L52/S132) says what the agreement under the result covers, in a group named by it. | R5: the sentence is visible, names the group of the box, and stands before the box and the buttons. Break: the lead-in removed turns it red. |

Status after the fixes: issues 1 to 5 fixed; 16 partly (the cards are smaller, the counts are still said three times); 6 to 15 and 17 to 19 stay open.
