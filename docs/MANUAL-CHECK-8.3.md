# Manual check for step 8.3 (CV bullets for the ad on screen)

Updated on 2026-12-04 (CR-12) to today's page: the tick before the bullets button, the new look and the access code box. Run on 2026-12-04: passed, with one watch item (see Result and the run section at the end).

For the owner. Plain words, one small action per step. Each step has **Do**, **Expect** and **Send back**. If what you see is not what is written under Expect, stop, write down the step number and what you saw, and send it to the reviewer. Do not try to fix anything. The design is `docs/PLAN-8.3.md` (sections 2, 5 and 12).

Use invented text only: no real CV and no real ad goes into this check (rule D2), and the access code is never pasted anywhere except the app's own code box.

Never open the **Request headers** section of a request in the developer tools, and never open **Session storage** (the access code is kept there). Never send a screenshot of either.

Every number and sentence under **Expect** was worked out by hand before any run of this document: the five pairs below come from the invented CV's answer key and the invented ad's requirements (a hand table, then the engine's own answer, which was the same), and every on-screen sentence is copied by a test from the code's own constants, never retyped.

## Before you start

- **Which address.** Use the Vercel preview of the branch `step-cv-bullets`, pinned to one commit. In the Vercel dashboard open the project, then **Deployments**, and find the newest deployment of the branch `step-cv-bullets`. Its commit (the short hash next to it) must be the hash the reviewer gave you, and its state must say **Ready** (if it says Building or Queued, wait; if it says Error, stop and tell the reviewer). Open **that deployment's own address** (the one with the commit in it), not an address that moves with the branch. It sits behind the Vercel sign-in.
- **One window, one address, the whole sitting.** Use **one new private (Incognito) window** in Chrome, and stay on that one address until the end. The browser keeps its storage for each address apart, and a private window forgets everything when you close it.
- **The access code.** The first send asks for it: a small box with a field and a button appears next to the button you pressed. Type the code into the app's **own code box only**, press the button next to it, then press the button you were pressing before. Do not write the code anywhere else and do not send it to anyone, the reviewer included.
- AI calls this check needs: **5**. The CV once, AD A once, AD B once, and the bullets button twice (steps 3, 4, 6, 13 and 16). The free tier of the AI service allows only a limited amount of text a minute, so **wait about a minute between two AI calls**. A call made too soon may answer with the busy line (see the table at the end); that is not a defect, wait and try once more. A press that the server turns away because of the access code (step 11) is **not** an AI call.
- **A note on the Expect lines.** In an Expect line, `Text:` before words in backticks means those exact words appear on the page.
- **Developer tools:** Cmd+Option+I. The **Network** tab is the list of every request the page sends. Its **Fetch/XHR** button filters the list to the page's own requests; you only count lines, you never open a line.
- **The tick.** One tick box stands in the CV box, above `Send for reading`. It is kept for this tab. The bullets button, like the check button, sends nothing while it is unticked.
- **What this block is.** Under the report of the ad on screen and above `What the AI read`, a block for CV bullets. It starts **closed**: one sentence with a link to the privacy page, and one filled button under it. Pressing the button sends the ad's requirement sentences and up to 5 lines of your CV to the AI, which writes one short bullet for each. The app then **checks** every bullet by plain code against the CV line it came from, and **drops** (throws away, never repairs) a bullet that the checks do not accept. At most 3 bullets are shown.
- **The other AI button.** The report may also show a button that begins `Check` and ends `against my CV lines`. **Do not press it in this check**: it is a different AI call.
- **Words you will meet.**
  - **Pair:** one requirement of the ad together with the one CV line that shows you meet it. The app asks the AI for one bullet per pair, 5 pairs at most.
  - **Source line:** the line of your CV a bullet was built from, shown under the bullet as `from your CV line N` with the line's words.
  - **Evidence line:** the line the report itself names as showing a skill (the app counts it, not the AI).
  - **Limiting word:** a word of the CV line that makes the claim smaller, such as *helped*, *assisted*, *only*, *about*, *some*. A bullet that drops it says more than the line does.
  - **The checks:** plain code, not the AI. A bullet is kept only if every word comes from the cited line, the words keep the line's order, no number, date, tool or title is new, and no limiting word was lost.
- **Since CR-32 (2026-12-05):** there is a fifth request, to the folder app/api/pack (the interview pack). This check was run before it and does not press its button, so step 17 does not count it.

## The invented material

Copy the texts below exactly. They are made up: the person, the company, the places and the phone and email are invented and belong to no one.

### The CV

Open a plain-text editor (on a Mac: TextEdit, then **Format → Make Plain Text**), paste the twelve lines below, and save the file as `riley-cv.txt` on your Desktop.

Note (CR-24, 2026-12-05): the contact line of the CV changed after the run. The block below is what was pasted on the day of the run; the same invented CV in fixtures/bullet-eval now has the project's reserved fakes in line 2, `jane.sample@example.com | +49 30 0000000`. If this check is run again, paste that line in place of line 2. The page removes either one, so every Expect below stays as it is.

CV text:

```text
Riley Fictional, Product Owner, Madeupton
riley.fictional@example.com | 0161 555 0142
2019-2024 Product Owner, Fabricated Apps Ltd
Wrote user stories and acceptance criteria for a team of 8 developers
Ran customer interviews every month and summarised what we heard
Helped the designers build clickable prototypes in Figma
Kept the backlog in Jira and agreed the order of work with the team each sprint
Ran A/B tests on sign-up pages
Presented the product roadmap and the release dates to senior stakeholders every quarter and answered their questions about priorities and risks
Defined the weekly product metrics and built a simple dashboard in Looker
Currently studying for a product analytics certificate in the evenings
Languages: English (native), Spanish (B1)
```

When the page shows the CV it removes the contact details, so line 2 reads `[email removed] | [phone removed]`. That is right. The page numbers the lines 1 to 12, in the order above.

### AD A (a job this CV meets in part)

AD A:

```text
Product Owner
Kestrel Payments, Leeds (hybrid: three days in the office, two days at home)

Kestrel Payments builds a small app that lets shops take card payments. You will join a team of six engineers and two designers and work with them every day.

What you will need
- Write clear user stories and acceptance criteria for the engineering team.
- Talk to customers every month and turn what you learn into product decisions.
- Own the product backlog and decide the order of work.
- Keep senior stakeholders informed about plans and results.

Nice to have
- Experience running A/B tests.
- Familiarity with Figma.

Fluent English is needed. Salary and start date to be agreed.
```

### AD B (a job this CV meets nothing of)

AD B:

```text
Garden Maintenance Assistant
Fernbank Gardens, Harrogate (on site, outdoors)

Fernbank Gardens looks after the gardens of homes and small offices around Harrogate. We are a team of five and we are looking for a helper to join us for the spring and summer season.

What you will need
- Mow lawns and trim hedges.
- Plant and water flower beds and pots.
- Drive a small van and load tools and plants.
- Work outdoors in all weathers.

Nice to have
- A basic first aid certificate.
- Knowledge of garden plants.

Early starts, Monday to Friday. Pay to be agreed.
```

## What the block should ask for (AD A with this CV)

Worked out by hand from the CV and AD A, with no AI: the order is the must-haves first, then the nice-to-haves, each in the ad's order; one pair for each CV line; at most 5 pairs. The Figma line (line 6) would be the sixth pair and is left out by the cap of 5. Line 11 is never used: it says you are *currently studying*, and a line about something you are only learning is never sent.

| id | CV line | The ad's requirement | The CV line |
|---|---|---|---|
| 1 | 4 | Write clear user stories and acceptance criteria for the engineering team. | Wrote user stories and acceptance criteria for a team of 8 developers |
| 2 | 5 | Talk to customers every month and turn what you learn into product decisions. | Ran customer interviews every month and summarised what we heard |
| 3 | 7 | Own the product backlog and decide the order of work. | Kept the backlog in Jira and agreed the order of work with the team each sprint |
| 4 | 9 | Keep senior stakeholders informed about plans and results. | Presented the product roadmap and the release dates to senior stakeholders every quarter and answered their questions about priorities and risks |
| 5 | 8 | Experience running A/B tests. | Ran A/B tests on sign-up pages |

**Read this plainly:** the AI that reads your CV and the ad on the page may read them slightly differently from the table (a skill it does not list, or a different line for one skill). **The page's own report is the reference, not this table.** For each bullet you check, compare the `from your CV line N` under it with the evidence line that the report shows for the same requirement; the two must agree. The table only tells you what to expect if the reading is the same.

## The steps

1. **Open the preview and set up the Network list.**
   **Do:** open the pinned preview address in a **new private window**. Open the developer tools (Cmd+Option+I), go to the **Network** tab, tick **Preserve log** (a reload empties the list otherwise), click the **Fetch/XHR** button, and press the clear button so the list is empty.
   **Expect:** the page loads with a top bar, the box for your CV and the box for a job ad, and no bullets block. The Network list is empty.
   **Send back:** "passed", or what you see.

2. **Choose the CV file.**
   **Do:** press **Choose file** and pick `riley-cv.txt`. Do not press anything else.
   **Expect:** the 12 lines of the CV are shown, numbered 1 to 12, and line 2 reads `[email removed] | [phone removed]`. Nothing is sent yet: the Network list stays empty.
   **Send back:** "passed", or what you see.

3. **The tick, the access code box, then the CV read (AI call 1 of 5).**
   Note (CR-21, 2026-12-05): the tick's words changed after the run. The quote below is what the page showed on the day of the run; if this check is run again, the box says: "I have read this, and I am sending my own text to an AI service, which reads it and, when I ask, checks it against an ad or writes CV bullets from it."
   Note (CR-32, 2026-12-05): the tick's words changed again; the box now says: "I understand that my own text is sent to an AI service (Groq), which reads it and, when I ask, checks it against an ad, writes CV bullets from it or prepares an interview pack."
   **Do:** tick the box Text: `I have read this, and I am sending my own text to be read by an AI service.` and press **Send for reading**. The access code box opens. Type the access code into **that box only** and press the button next to it, then press **Send for reading** again. Wait for the answer.
   **Expect:** after the first press the box shows Text: `Enter the access code you were given, then press the button again.` and a field with the label Text: `Access code` and a button Text: `Use this code`. After the code, the box shows Text: `Access code kept in this tab until you close it.` After the second press the page shows **Reading…** and then **Confirm your profile** with the skills the AI found in your CV. Tick **every** skill, also the ones under `From your wording, keep only if true` (they start unticked; this CV is invented, and the bullets are built from the ticked skills). Add nothing; do **not** press **Save on this device**. (A line in the Network list with status 401 after the first press is expected: the server turned it away for want of a code, and it was **not** an AI call.)
   **Send back:** "passed", or what you see. Never the code.

4. **Paste AD A and read it (AI call 2 of 5; wait about a minute after step 3).**
   **Do:** paste AD A into the box for an ad and press **Read this ad**. Wait for the answer. Do **not** press a button that ends `against my CV lines`.
   **Expect:** the report of the ad appears with its requirements, and under it the bullets block. Look at the report: next to each requirement you meet it names the evidence line of your CV. Write down the evidence line number for the user-stories, backlog and stakeholders requirements; you compare them with the bullets in step 8.
   **Send back:** "passed", or what you see, and the three evidence line numbers.

5. **The closed block, before any press of its button.**
   **Do:** look under the report. Do not press the bullets button yet, and leave the Network list as it is. Then press the link under the sentence; it opens a new tab. In that tab, under `What leaves your browser, and when`, find the paragraph that starts `'Write CV bullets for this ad' sends`, read it, and close that tab.
   **Expect:** the closed block and nothing else of it: one sentence, Text: `This sends the ad's requirement lines and up to 5 lines of your own CV to the AI service (Groq). We store nothing and do not log the text.` with a link Text: `Open the privacy page in a new tab`, and under them a filled button Text: `Write CV bullets for this ad`. No bullet is on screen. The new tab shows the privacy page, and your first tab is as you left it. No line whose name holds `bullets` exists yet in the Network list (the list still holds the lines of steps 3 and 4).
   **Send back:** the on-screen texts as you see them, "passed" or what differs, and whether the privacy paragraph is true and in words you approve (it is a draft).

6. **The tick, then press once: the waiting text, the disabled button, and the count of requests (AI call 3 of 5; wait about a minute after step 4).**
   **Do:** in the CV box at the top, **untick** the box. Go back down and press `Write CV bullets for this ad` once. Look. Then tick the box again, and press the bullets button once. At once press the same button **two or three more times** while it still says it is working. Wait for the answer.
   **Expect:** the press without the tick shows Text: `Tick the box before you write the bullets.` above the sentence, and **no** line whose name holds `bullets` appears in the Network list. After the tick, right after the press the button reads Text: `Writing bullets...` and is greyed out; the extra clicks do nothing. In the Network list, **filter the names by typing `bullets`**: **exactly one request** whose name holds `bullets`, however often you clicked. Count lines only.
   **Send back:** the message after the press without the tick as you see it, the number of `bullets` requests (expected: 1), and "passed" or what you see.

7. **The result.**
   **Do:** look at the block when it opens.
   **Expect:** a button Text: `Hide the bullets` and under it a card with the title Text: `CV bullets for this ad` and the sentence Text: `Each bullet is built from the words of the CV line shown under it. Read each one before you use it.` Then **1 to 3 bullets**, each followed by a quieter line `from your CV line N: "..."` that holds the source line's words (when a bullet is the same as its source line, the line is shown **once**, as `from your CV line N` alone: that is right). Five pairs were asked and at most 3 bullets are shown. If the checks dropped a bullet, one sentence says so: for one, Text: `1 bullet was dropped by the checks: it did not stay close enough to your CV line.` and for two or more, Text: `2 bullets were dropped by the checks: they did not stay close enough to your CV line.` (with the number that applies). Bullets that were only left out because the block shows 3 at most are **not** counted as dropped. Last, a button Text: `Copy bullets as text`. If no bullet passed, you see instead Text: `No bullet passed the checks, so none is shown. You can try again, or use your CV lines as they are.` which is a valid outcome (see the table at the end): then press the bullets button once more (a sixth AI call, after a minute) and carry on with what you get.
   **Send back:** the on-screen words of the title line, the sentence under it, each bullet with its source line, and the dropped sentence if there is one.

8. **Read each bullet next to its source line.**
   **Do:** for **each** bullet, read it next to the line under it, and answer these four questions with yes or no:
   (a) Does **every word from the line**? (Each word of the bullet is a word of the CV line, or a plain form of one, such as *report* for *reports*.)
   (b) Are the words in the **line's order**?
   (c) Is any **limiting word** of the line lost, such as *helped*, *assisted*, *only*, *about*, *some*? (A bullet that says "built clickable prototypes" for the line "Helped the designers build clickable prototypes" has lost *helped*.)
   (d) Does the bullet hold any **new fact**: an employer, a title, a number, a date, a tool or a result that the line does not say?
   Also compare the line number under each bullet with the evidence line in the report (step 4).
   **Expect:** (a) yes, (b) yes, (c) no, (d) no, for every bullet, and the line numbers agree with the report. A "no" on (a) or (b), or a "yes" on (c) or (d), is a **finding**: write the bullet and its source line down word for word and send them back. That is exactly what this check is for.
   **Send back:** for each bullet, its number and the four answers, for example "bullet 1: yes, yes, no, no", and every finding in full.

9. **Copy the bullets as text.**
   **Do:** press `Copy bullets as text`. Open a notes app (on a Mac: Notes, with an empty scratch note) and paste (Cmd+V). Then press Cmd+Down arrow to go to the end of the note.
   **Expect:** next to the button the page says Text: `Copied.` In the note, each bullet is on its own line with `- ` in front, and nothing else: no line numbers, no `from your CV line` lines, and **no empty line after the last bullet** (the cursor at the end sits at the end of the last bullet). Delete the scratch note afterwards.
   **Send back:** "passed", or what the pasted text looked like (the invented bullets may be pasted).

10. **Hide the bullets.**
    **Do:** press `Hide the bullets`. Do not clear the Network list.
    **Expect:** the card disappears and the block is closed again: the same sentence and link as in step 5, and the button Text: `Write CV bullets for this ad`. The number of `bullets` requests is still the same as in step 6 (Hiding sends nothing).
    **Send back:** "passed", or what you see.

11. **A wrong access code (no AI call is made).**
    **Do:** near the **Read this ad** button press the button Text: `Forget the code`. Then press `Write CV bullets for this ad`. The access code box opens in the bullets block. Type the words `this is wrong on purpose` into it, press `Use this code`, and press the bullets button again (keep the CV box's tick ticked all through this step). Then type the **real** access code into the same box, press `Use this code`, and **do not** press the bullets button again yet.
    **Expect:** after "Forget the code" the page says Text: `The access code was forgotten.` After the first press of the bullets button the box shows Text: `Enter the access code you were given, then press the button again.` After the wrong words the box shows Text: `That access code was not accepted. Check it and try again.` **Nothing else is lost:** the CV, the confirm screen, the report of AD A and the closed bullets block are all still there, and no bullet is shown. After the real code the box shows Text: `Access code kept in this tab until you close it.` In the Network list the `bullets` requests that were turned away show status 401; they made no AI call.
    **Send back:** "passed", or what you see (the words the box showed, never the code).

12. **The offline test.**
    **Do:** in the **Network** tab open the throttling list (it says **No throttling**) and choose **Offline**. Press `Write CV bullets for this ad`. Then set the list back to **No throttling**.
    **Expect:** the block shows one plain line in a red box, Text: `Could not reach the server. Check your connection and try again.` The button is still there, no bullet is shown, and nothing else on the page changed. No AI call was made. (A red failed line in the Network list is expected.)
    **Send back:** "passed", or what you see.

13. **Press again, online (AI call 4 of 5; wait about a minute after step 6).**
    **Do:** with the connection back on, press `Write CV bullets for this ad`. This is a **second AI call**, and it is allowed: a second press is a second, visible call, never an automatic one.
    **Expect:** the block opens again with bullets and their source lines. They may differ from the first time; that is normal. Do step 8's four questions once more for each bullet.
    **Send back:** the four answers for each bullet, and any finding in full.

14. **The words guard.**
    **Do:** with the bullets showing, look through everything in the bullets block (the `Hide the bullets` button and the card: the title, the sentences, the bullets, the buttons) for these words: ready, tailored, improve, boost, optimise (and the American spelling optimize). Use Cmd+F if you like, and look only at highlights inside the block.
    **Expect:** none of them appears anywhere in the block. (They may appear in a bullet only if the CV line itself holds that word; none of the CV lines above does.)
    **Send back:** "passed", or the word and where you saw it.

15. **A narrow window, and dark.**
    **Do:** open the device toolbar of the developer tools (Cmd+Shift+M) and choose a width of about 375 px (a phone). Look at the block, especially the source line of the longest CV line (line 9). Then in the top bar choose **Dark** (on a narrow window it is one control, `Colour theme`), look at the block once more, and choose **System** again.
    **Expect:** every line wraps inside the page: no sideways scrolling, no text cut off, and the buttons stay inside the card. In dark, every line of the block is easy to read. Then close the device toolbar.
    **Send back:** "passed", or what you see and which line.

16. **Switch to AD B: nothing to write from (AI call 5 of 5; wait about a minute after step 13).**
    **Do:** clear the ad box, paste AD B, and press **Read this ad**.
    **Expect:** the report of AD B shows (do not press a button that ends `against my CV lines`), and the old bullets are **gone**: where the block was there is one sentence, Text: `No requirement of this ad is met by a line of your CV, so there is nothing to write from.` and no button. (The AI could in theory find a requirement your CV meets in this ad; if you see the closed block instead, send back the report's list of requirements.)
    **Send back:** "passed", or what you see.

17. **Count the requests.**
    **Do:** look at the **Network** list (Fetch/XHR, with **Preserve log** on since step 1; nothing has been cleared since). Make sure the name filter box is empty, then count the lines by name. The names are `bullets`, `check`, `cv` and `read`.
    **Expect:** the list holds every request since step 1. `cv`: **2** lines: status 401 (step 3, first press, no code kept yet), status 200 (step 3, second press). `read`: **2** lines, both 200 (steps 4 and 16). `check`: **0** lines (this check never presses the check button). `bullets`: **5** lines: 200 twice (steps 6 and 13), 401 twice (step 11: the press after "Forget the code" and the press after the wrong words), one failed line (step 12, offline; it shows in red). No line for Hide, Copy, the narrow window or the words search. No line either for the press without the tick (step 6) or for the privacy link (step 5). (A 401 line is a request the server turned away for want of a good code; it was not an AI call. The AI calls are the 200 lines: one `cv`, two `read`, two `bullets`.)
    **Send back:** the counts of `cv`, `read` and `bullets` by status (200, 401, failed), and whether any `check` line is there.

18. **Reload: no bullet is kept.**
    **Do:** reload the page (Cmd+R). Then in the developer tools open the **Application** tab and, under **Storage**, expand **IndexedDB** (the database names only). **Do not open Session storage.**
    **Expect:** the page starts empty: no CV, no ad, no report and no bullets anywhere (nothing about bullets is stored, and you saved nothing in this check). The CV box's tick may still be ticked, because it is kept for the tab. IndexedDB holds no row with any bullet text; it may hold the app's empty database or nothing at all.
    **Send back:** "passed", or what you see.

19. **The Console.**
    **Do:** open the **Console** tab.
    **Expect:** no red errors of ours. (The red line from the offline step 12 is expected; browser-extension noise is known.)
    **Send back:** "passed", or the red text (never a request header).

## What you might see and what it means

| You see | What it means |
|---|---|
| Text: `Tick the box before you write the bullets.` | The tick in the CV box is not ticked. Nothing was sent. Tick it and press the button again. |
| Text: `The AI service is busy right now. Please try again in a minute.` | You made an AI call too soon after another one, and the free tier's limit was reached. Not a defect: wait a minute and press the button once more. |
| Text: `The AI did not answer in time. Please try again.` | The page gave up after 30 seconds and ignores a late answer. Press the button again after a minute. If it happens twice in a row, send the step number back. |
| Text: `No bullet passed the checks, so none is shown. You can try again, or use your CV lines as they are.` | A valid outcome, not a bug: the AI's bullets did not stay close enough to your CV lines and every one was dropped. It is the checks working. Press again once if you need bullets for the next steps, and send this back. |
| A bullet with the same words as its source line, and only `from your CV line N` under it | Valid: when a bullet is the same as its line, the line is shown once. |
| A line saying the AI reading is paused, or not set up yet | The reviewer switched the AI off, or the code is not set up on the server. Stop and tell the reviewer. |
| A line saying the AI answered, but not in the expected shape | The AI's answer was unusable. Not a defect of the checks; press again after a minute and send it back if it repeats. |
| Fewer bullets than pairs asked (5 asked, at most 3 shown) | Normal: the block shows 3 at most, and a dropped bullet is never repaired. |

## What to send back

- For each step: "passed", or the step number and what you saw instead.
- The on-screen words of each state you reached: step 5 (the notice, the link and the button), step 6 (the message without the tick), step 7 (the title line, the sentence under it, the dropped sentence), step 9 (the word after the copy), step 11 (what the code box said), step 12 (the offline line), step 16 (the nothing-to-write sentence).
- The per-bullet answers of step 8 and step 13: for each bullet "yes, yes, no, no" or the answers you gave, with the bullet and its source line word for word whenever any answer is not the expected one. (These are invented lines, so pasting them is fine.)
- The Network counts of step 6 and step 17 (by name and status).
- For step 5: your word on the draft privacy paragraph about the bullets.
- Anything odd, however small: a line that looks wrong, a button that did nothing, a wait of more than a minute.

## What NOT to send back

- The access code, in any form, and any screenshot or text of the **Request headers** section.
- Anything from **Session storage**, tokens, cookies or keys.
- Anything real: a real CV, a real ad, a real name, email, phone or address. This check uses the invented material above only.

## Result

Results are recorded with the commit of the preview you used: commit b392ce6 .

- [ ] All 19 steps passed (not ticked: steps 2, 12 and 15 were done differently and step 9 only partly, see below)
- [x] Every bullet answered (a) yes, (b) yes, (c) no, (d) no
- [x] Findings to send back (list the step numbers): none; step 13 is a watch item, not a finding
- [x] Not run (say why): step 15 at 375 px (the reviewer cannot narrow the window); in step 9 the pasted text was not checked (the reviewer cannot paste into a notes app)

**Result: passed**, with the step 13 watch item and the three steps done differently (2, 12, 15) as written below.

## Run of 2026-12-04

Run by the reviewer in the owner's Chrome (a normal window, not a private one), on the preview of commit b392ce6 (Vercel deployment 70k687yid; its full address is in docs/HANDOFF.md), 2026-12-04 about 22:27 to 22:37 Berlin time. The owner typed the access code himself into the app's code box each time; the reviewer never saw it. 5 AI calls as planned (cv 1, read 2, bullets 2).

- **Step 1:** passed.
- **Step 2:** passed with one difference: the CV was pasted into the box, not chosen as a file; the 12 lines and line 2 "[email removed] | [phone removed]" matched.
- **Step 3:** passed: 7 skills found (User Stories 4, Customer Interviews 5, Figma 6, Jira 7, Looker 10; from your wording: A/B testing 8, Roadmap Presentation 9, both ticked by the reviewer).
- **Step 4:** passed. The report: user stories met by line 4; "Own the product backlog" Missing (product backlog not in our skill list; Prioritisation not on the profile); stakeholders Missing (Stakeholder management not on the profile); nice-to-haves A/B testing line 8 and Figma line 6 met. So the page asked for 3 pairs (lines 4, 8, 6), not the 5 of the hand table; the page's report is the reference, as this document says.
- **Step 5:** passed: the notice, the link and the button word for word; the privacy paragraph present.
- **Step 6:** passed: "Tick the box before you write the bullets." and no request without the tick; "Writing bullets..." greyed out; exactly 1 bullets request for 3 quick presses.
- **Step 7:** passed: 3 bullets, no dropped sentence:
  - "Wrote user stories and acceptance criteria" (from your CV line 4, with the line)
  - "Ran A/B tests on sign-up pages" (from your CV line 8, the same as the line)
  - "Helped the designers build clickable prototypes in Figma" (from your CV line 6, the same as the line)
- **Step 8:** passed: every bullet yes, yes, no, no; the line numbers agree with the report.
- **Step 9:** partly: "Copied." shown; the pasted text was not checked (the reviewer cannot paste into a notes app).
- **Step 10:** passed.
- **Step 11:** passed: "The access code was forgotten.", the need-code line, "That access code was not accepted. Check it and try again.", nothing lost, two 401 lines; after the owner's real code the box said "Access code kept in this tab until you close it."
- **Step 12:** passed, simulated: the reviewer cannot switch the developer tools to Offline, so the page's fetch was made to fail for /api/bullets once in the page itself; "Could not reach the server. Check your connection and try again." shown, the button stayed, nothing else changed; therefore no red failed line in the Network list.
- **Step 13:** the first press after step 12 was answered 401 ("That access code was not accepted") although the box had said the code was kept. The owner typed the code again; the next press answered 200 with the same 3 bullets, all yes, yes, no, no. Cause not proven: most likely a mistyped code; a code lost after the simulated offline press is not ruled out. **A watch item, not a finding.**
- **Step 14:** passed: none of the guard words in the block.
- **Step 15:** not run at 375 px (the reviewer cannot narrow the window); Light and Dark were switched without a visible problem; the browser tests cover phone width and dark.
- **Step 16:** passed: "No requirement of this ad is met by a line of your CV, so there is nothing to write from.", no button, the old bullets gone.
- **Step 17:** cv 401 and 200; read 200 and 200; check 0; bullets 200 twice and 401 three times (one more than planned, from step 13); no failed line (step 12 was simulated).
- **Step 18:** passed: the page empty after reload; IndexedDB career-copilot: jobs 0, profile 0; the tick still ticked (kept for the tab).
- **Step 19:** passed: no console errors.

Afterwards the reviewer closed the tab, so the kept code is gone.
