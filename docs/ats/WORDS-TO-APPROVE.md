# CV file check: the words to approve (CR-89)

**A64 (CR-109): approved by the reviewer (an AI), at the owner's request, 16 Dec 2026 (CR-113). Approved by the reviewer (an AI, not the owner) on 2026-12-15 (CR-103): A1 to A63, AT1 and AT2** (docs/SWITCH-ON-WORDS.md, S27 to S89, S127, S128). The CV file check is live: `ATS_ENABLED` is true on the live site since 15 Dec 2026 (confirmed by the owner, 16 Dec 2026, CR-114).

**What approving covers:** section 1 (the screen) and section 2 (the privacy page). Section 2 is not on the page yet: after approval it goes on the page, with its source in `lib/privacy/facts.ts`, and only then may the switch go on.

`{n}`, `{m}`, `{k}` stand for numbers, `{name}` for the name read from the file.

## 1. Sentences on the screen

### The page

| No | Words | Where |
|---|---|---|
| A1 | CV file check | heading; also the tab title, “CV file check · Career Co-pilot” |
| A2 | Choose your CV as a PDF. Code reads it much as application software does, and shows you what comes out. No AI is used. | under the heading |
| A3 | The file is read in your browser. It is not sent anywhere and not saved. | under it |
| A4 | Choose PDF | button |
| A5 | No file chosen | beside the button |
| A6 | This is one common way of reading a PDF. Another product may read it a little differently, and passing does not promise anything about an application. | under the button |
| A7 | Reading the file… | while it reads |
| A8 | The checks | heading of the results |
| A9 | {n} passed · {m} to look at · {k} problems | the count (one: “1 problem”) |
| A10 | Passed | a check’s result |
| A11 | Look at this | a check’s result |
| A12 | Problem | a check’s result |
| A13 | Not checked | a check’s result |
| A14 | What to do | in front of each fix |
| A15 | What the software sees | heading of the text |
| A16 | The text of your file, in the order it is read. | under it |
| A17 | No text came out of this file. | when there is none |

### A file that cannot be read

| No | Words | Where |
|---|---|---|
| A18 | This is not a PDF file. Choose a file that ends in .pdf. | another kind of file |
| A19 | This file is too big. The limit is 5 MB. | over 5 MB |
| A20 | This file is too long to check. The limit is 20 pages. | over 20 pages |
| A21 | This file could not be read. It may be damaged or protected by a password. | it will not open |

### The seven checks: names, results and fixes

| No | Words | Where |
|---|---|---|
| A22 | Real text, not a picture | check 1 |
| A23 | Every page with something on it has text the software can read. | passed |
| A24 | No text came out of this file. It may be a scan, a photo of a page, or letters saved as shapes. | problem |
| A25 | No text came out of page {n}. It may be a picture of a page. | problem (several: “pages 2, 3”) |
| A26 | Save the CV as a PDF straight from the program you wrote it in, with “Save as PDF” or “Export”. Do not scan or photograph it. | fix |
| A27 | Not checked: there is no text to read. | checks 2 to 7 when there is no text |
| A28 | Your name | check 2 |
| A29 | We took “{name}” to be your name. Check that it is spelt and spaced as you write it. | passed |
| A30 | Your name comes out with its letters apart: “{name}”. | problem |
| A31 | Your name comes out as one word: “{name}”. | problem |
| A32 | We read only one word as your name: “{name}”. If your name has more, a space was lost. | look |
| A33 | We took “{name}” to be your name, but it comes late in the text, after other lines. | look |
| A34 | We could not tell which line is your name. | look |
| A35 | Type your name as normal words at the top of page 1, in a larger size, with no extra space between the letters. | fix |
| A36 | Section headings | check 3 |
| A37 | Headings for experience, education and skills were found. | passed |
| A38 | No standard heading was found for experience or education. | look (the one or two that are missing: experience, education, skills) |
| A39 | No standard heading was found for experience, education or skills. | problem |
| A64 | A heading comes out with its letters apart: “{example}”. Software may not read it as a heading. | look or problem (CR-109, approved 2026-12-16 by the reviewer (an AI), at the owner's request): `{example}` is the first heading line whose letters are apart, such as “S K I L L S”; the fix is A40 |
| A40 | Put each heading on a line of its own, such as “Experience”, “Education” and “Skills”, or in German “Berufserfahrung”, “Ausbildung” and “Kenntnisse”. Do not add space between the letters. | fix |
| A41 | Contact details | check 4 |
| A42 | An email address and a phone number were found. | passed |
| A43 | An email address was found, but no phone number. | look |
| A44 | No email address was found in the text. | problem |
| A45 | Your email address is only behind a link. The software may see the words of the link and not the address. | problem |
| A46 | Write your email address and phone number out as text at the top of page 1, not as an icon or a picture. Start the number with the country code. | fix |
| A47 | Reading order | check 5 |
| A48 | The text comes out from top to bottom, and no parts side by side were found. | passed |
| A49 | Parts of your CV stand side by side, and the software read across them: lines from the two sides are mixed. | problem |
| A50 | Parts of your CV stand side by side. This reading kept each side together, but other software may read straight across. | look |
| A51 | The order inside the file is not the order on the page: the reading jumps back up. | look |
| A52 | Use one column, with no table and no text boxes, so that the page reads from top to bottom. | fix |
| A53 | Fonts | check 6 |
| A54 | No Type 3 font and no unreadable letters were found. | passed |
| A55 | The file uses a Type 3 font. Some software reads the letters of such fonts badly. | look |
| A56 | {n} letters or signs come out as symbols that software cannot read. | look for 1 to 4, problem from 5 (one: “1 letter or sign comes out …”) |
| A57 | Use a common font, such as Arial or Calibri, and save the PDF again. Icons can be left out or written as words. | fix |
| A58 | Links | check 7 |
| A59 | Every web address written in your CV is also a link you can click. | passed |
| A60 | A web address is written but cannot be clicked. | look |
| A61 | A link stands behind other words, and its address is not written. The software may see only the words. | look |
| A62 | No web address or web link was found, so there is nothing to check. | not checked |
| A63 | Write each address out in full, and make it a link in your program before you save the PDF. | fix |

## 2. The privacy page

> CR-101: AT1 and AT2 are now on the page (`lib/privacy/messagesAfter.ts`), shown with `ATS_ENABLED`. Approved by the reviewer (an AI, not the owner) on 2026-12-15 (CR-103).

For the page `/privacy` shows with version 2 on, only when the CV file check is on too. A new section before “The limits of a check”.

| No | Words | Rests on |
|---|---|---|
| AT1 | CV file check | heading of the section |
| AT2 | A PDF you choose on the CV file check page is read in your browser, on your device. The file and the text in it are not sent to our server or to an AI, and they are not saved. Closing or reloading the page removes them. | `lib/v2/ats/read.ts`, `app/v2/ats/AtsCheck.tsx` |
