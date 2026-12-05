# Manual check for CR-17 (CV bullets from a row the AI check judged met)

Written on 2026-12-05, before any run; step 6 updated the same day for CR-19, still before any run. Run on 2026-12-05 (see Result and the run record at the end).

For the reviewer, with the owner at hand to type the access code. One small action per step. Each step has **Do**, **Expect** and **Send back**. If what you see is not what is written under Expect, and the step does not say what to do then, stop, write down the step number and what you saw, and do not try to fix anything.

Use the invented CV and ad below only: no real CV and no real ad goes into this check. The access code is typed by the owner into the app's own code box only. Never open the **Request headers** section of a request in the developer tools, and never open **Session storage**.

## What this checks

Before CR-17 the CV bullets could only be written from a requirement the skill list (or a same-name skill) marks met. Now a requirement that only the AI check judged met, with a CV line the code has verified, can be used too. The ad below asks for two things our skill list does not hold, so before the check there is nothing to write from. After the check there should be.

**The check's verdict comes from the AI and may differ from what is expected here.** That is not by itself a failure of the app. If it differs, write down what the AI judged, for each requirement, with the CV line it cited, and follow the "if it differs" line of step 5.

Every Expect below was worked out by hand from the code before any run. The words after `Text:` are the code's own sentences.

## Before you start

- **Which address.** The Vercel preview of the branch `cr-17-bullets-ai-met`, pinned to one commit: in the Vercel dashboard open **Deployments**, find the deployment of the commit you were given, wait for **Ready**, and open that deployment's own address.
- **AI calls: at most 5.** The CV once (step 3), the ad (step 4), the check (step 5), the bullets (step 6) and the ad once more (step 7; the server may answer it from its memory, then it costs none). Wait about a minute between two AI calls. **Never press an AI button a second time to get a different answer.** If a call fails or the page says the AI service is busy, stop and report it; do not press again.
- **One new private window**, on that one address, until the end.

## The invented material

### The CV

CV text:

```text
Jane Sample, Apiary Helper, Madeupton
jane.sample@example.com | +49 30 0000000
2022-2025 Apiary Helper, Imaginary Meadow Honey
Inspected thirty beehives every week for mites and brood disease and noted what I found
Kept the harvest records in Excel
Languages: English (native)
```

### The ad

AD:

```text
Apiary Assistant
Pretend Orchard Cooperative, Madeupton

What you will need
- Inspect beehives and recognise signs of disease.
- Repair dry stone walls.

Questions to recruiter@example.org
```

## The steps

1. **Open the preview and set up the Network list.**
   **Do:** open the address in a new private window. Open the developer tools (Cmd+Option+I), the **Network** tab, tick **Preserve log**, press **Fetch/XHR**, clear the list.
   **Expect:** the empty first page, no bullets block, an empty list.
   **Send back:** "passed", or what you see.

2. **Paste the CV.**
   **Do:** paste the CV text into the CV box. Press nothing else.
   **Expect:** six numbered lines; line 2 reads `[email removed] | [phone removed]`. The list stays empty.
   **Send back:** "passed", or what you see.

3. **Read the CV, then untick every skill (AI call 1 of 5).**
   **Do:** tick Text: `I have read this, and I am sending my own text to be read by an AI service.` and press **Send for reading**. The code box opens: Text: `Enter the access code you were given, then press the button again.` The owner types the code there and presses the button next to it; then press **Send for reading** again. When **Confirm your profile** appears, **untick every skill that is ticked** and tick none under `From your wording, keep only if true`. Add nothing. Do not save.
   **Expect:** after the code Text: `Access code kept in this tab until you close it.` After the reading, the confirm box with no skill ticked. (With no skill ticked, no requirement can be met by the skill list or by a same-name skill.)
   **Send back:** "passed", and the skill names the AI found.

4. **Read the ad (AI call 2 of 5; wait about a minute).**
   **Do:** paste the AD into the ad box and press **Read this ad**.
   **Expect:** the report. Fit shows no level, with Text: `No level can be shown: none of the ad's 2 must-haves is in our skill list yet, so none could be judged.` Both requirements read `Could not judge`. Under the report a button Text: `Check 2 requirements against my CV lines`. In the bullets block, one sentence and no button: Text: `No requirement of this ad is met by a line of your CV, so there is nothing to write from.`
   **If it differs:** the AI that reads the ad may name a skill our list holds, or split the requirements another way. Write down the report's rows and stop.
   **Send back:** "passed", or the rows.

5. **Run the check (AI call 3 of 5; wait about a minute).**
   **Do:** press `Check 2 requirements against my CV lines` once.
   **Expect:** Text: `Check finished: 2 of 2 requirements judged by the AI.` A block Text: `Judged by the AI from your CV lines (read each quote)`. The beehive requirement reads `met. CV line 4` with a quote from line 4; the stone wall requirement reads `no evidence found`. The report says `You meet 1 of 2 must-haves (2 judged by AI)`. In the bullets block the "nothing to write from" sentence is **gone**; in its place Text: `This sends the ad's requirement lines and up to 5 lines of your own CV to the AI service (Groq). We store nothing and do not log the text.`, the link Text: `Open the privacy page in a new tab` and the button Text: `Write CV bullets for this ad`. The check itself sends nothing to `bullets`: no such line in the list.
   **If it differs:** record what the AI judged for each requirement (verdict, CV line, quote). The rule to hold the page to: the bullets button is there exactly when at least one row reads `met` on a CV line; if no row reads `met`, the "nothing to write from" sentence stays, and you skip step 6.
   **Send back:** the two rows word for word, and what the bullets block shows.

6. **Write the bullets (AI call 4 of 5; wait about a minute).**
   **Do:** press `Write CV bullets for this ad` once.
   **Expect:** exactly one request named `bullets`. Then a card Text: `CV bullets for this ad` with Text: `Each bullet is built from the words of the CV line shown under it. Read each one before you use it.` and **one** bullet (one requirement was met, so one pair was sent), with `from your CV line 4` under it, with the line's words unless the bullet is the line itself. Also valid: Text: `No bullet passed the checks, so none is shown. You can try again, or use your CV lines as they are.` (do not press again).
   Answer for the bullet: (a) is every word from line 4? (b) in the line's order? (c) is a limiting word lost? (d) is there a new fact? Expected: yes, yes, no, no.
   **If it differs** (step 5 judged other rows `met`): each `met` row sends one pair, with the CV line the row cites first (a further line after a `;` in the same row is never sent), and two rows that cite the same line send one pair between them. So there is at most one bullet for each of those lines, never more than 3 shown, and no other line stands under a bullet.
   **Send back:** the bullet, its source line and the four answers.

7. **Read the same ad again: the check's answers go, and the bullets with them (AI call 5 of 5; wait about a minute).**
   **Do:** press **Read this ad** again, with the same text in the box.
   **Expect:** the report as in step 4: both rows `Could not judge`, the button `Check 2 requirements against my CV lines`, no bullet on screen, and the sentence Text: `No requirement of this ad is met by a line of your CV, so there is nothing to write from.` No new `bullets` request. **Do not press the check again.**
   **Send back:** "passed", or what you see.

8. **Count and close.**
   **Do:** count the lines of the list by name, then look at the **Console** tab, then close the window.
   **Expect:** `cv`: 2 (status 401 before the code, then 200). `read`: 2, both 200. `check`: 1, status 200. `bullets`: 1, status 200 (none if step 6 was skipped). No red error of ours in the console (the 401 line is expected).
   **Send back:** the counts, and any red text (never a request header).

## What NOT to send back

The access code, request headers, anything from Session storage, and anything real.

## Result

Results are recorded with the commit of the preview used: commit 72bfe07.

- [x] All 8 steps passed
- [x] The check judged as expected (if not, its verdicts are written below)
- [x] The bullet answered (a) yes, (b) yes, (c) no, (d) no

**Result:** passed; the check judged as expected; the bullet answered yes, yes, no, no.

## Run of 2026-12-05

- Run by the reviewer in the owner's Chrome (a normal window, not a private one), on the preview of commit 72bfe07 (career-copilot-685ock10m-chinmay-rk.vercel.app), 2026-12-05 about 01:09 to 01:17 Berlin time. The owner typed the access code once into the app's code box; the reviewer never saw it.
- 5 AI calls as planned (`cv` 1, `read` 2, `check` 1, `bullets` 1), about a minute apart.
- Network: Claude in Chrome's network log of the tab instead of the developer tools' list (started at step 1). Console: Claude in Chrome's console log, from about the CV read on.

1. Passed (empty first page, no bullets block).
2. Passed: six numbered lines, line 2 `[email removed] | [phone removed]`.
3. Passed: `Access code kept in this tab until you close it.`; `2 skills found. Confirm them below.`; the AI found Excel (CV line 5, `Kept the harvest records in Excel`, ticked) and, from your wording, `Bee inspection` (CV line 4, not in our skill list yet, not ticked). The reviewer unticked Excel; no skill ticked, nothing added, nothing saved.
4. Passed: `No level can be shown: none of the ad's 2 must-haves is in our skill list yet, so none could be judged.`; both rows `Could not judge` (the first row in two parts: `Inspect beehives` and `recognise signs of disease`); the button `Check 2 requirements against my CV lines`; in the bullets block `No requirement of this ad is met by a line of your CV, so there is nothing to write from.` and no button.
5. Passed, the check judged as expected: `Check finished: 2 of 2 requirements judged by the AI.`; `Inspect beehives and recognise signs of disease: met. CV line 4: "Inspected thirty beehives every week for mites and brood disease" (CV line 4)`; `Repair dry stone walls: no evidence found`; `You meet 1 of 2 must-haves (2 judged by AI), missing: Repair dry stone walls. ...`; the "nothing to write from" sentence gone; the notice `This sends the ad's requirement lines and up to 5 lines of your own CV to the AI service (Groq). We store nothing and do not log the text.`, the privacy link and the button `Write CV bullets for this ad` shown; no `bullets` request.
6. Passed: exactly one `bullets` request (200); the card `CV bullets for this ad` with its sentence and ONE bullet: `Inspected thirty beehives every week for mites and brood disease`, `from your CV line 4: "Inspected thirty beehives every week for mites and brood disease and noted what I found"`. Answers: (a) yes, (b) yes, (c) no (the part left out, "and noted what I found", is not a limiting word), (d) no.
7. Passed: after **Read this ad** again, both rows `Could not judge`, the check button back, no AI-judged block, no bullet on screen, the "nothing to write from" sentence back; no new `bullets` request.
8. Passed: `cv` 2 (401, then 200); `read` 2 (200, 200); `check` 1 (200); `bullets` 1 (200). No error of ours in the console (only a browser extension's messages). Afterwards the reviewer checked IndexedDB `career-copilot` (`jobs` 0, `profile` 0) and closed the tab, so the kept code is gone.
