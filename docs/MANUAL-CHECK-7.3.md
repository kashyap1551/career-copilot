# Manual check for step 7.3 (the timeline in the "What to learn" box)

For the owner. Plain words, one small action per step. Each step has **Do**, **Expect** and **Report**. If what you see is not what is written under Expect, stop, write down the step number and what you saw, and send it to the reviewer. Do not try to fix anything. The design is `docs/PLAN-7.3.md` (sections 1, 6 and 9).

Every text and number under **Expect** was worked out by hand from the invented CV and the ten invented ads, before any run. Nothing was copied from a run.

## Before you start

- Use **only the invented text**: the CV of `docs/MANUAL-CHECK-7.1.md` and the ten ads of `docs/MANUAL-CHECK-TEN-ADS.md` (their texts are not copied here). No real CV, name, email or phone.
- Where: the Vercel preview of the branch `step-7.3` (find its address in the Vercel dashboard, under Deployments, the row for the commit `cc94645` or a later one; the newest commit of the branch is the best choice; it sits behind the Vercel sign-in). Use a **new private (Incognito) window** and Chrome. The first read asks for the access code: type it into the app's **code box only**, press **Use this code**, then press the button again. Do not write the code anywhere else and do not send it to anyone, including the reviewer. Never send a screenshot of Request headers.
- **AI reads this check needs: 11.** The CV once and the ten ads once each (a preview address has its own empty storage, so the 11 reads are needed on this address. This step 1 also covers everything that step 10 of `docs/MANUAL-CHECK-7.1.md` expects (the roadmap with ten usable ads), so do that batch once, here). Every later step changes only the profile on the confirm screen and needs **no** AI read. The free tier allows about one large read a minute: wait about a minute between reads.
- Developer tools: Cmd+Option+I, the **Network** tab (the list of every request the page sends). It is used in step 7.
- The box is called **What to learn** and sits under the "Saved ads" list. In this check the profile has the city Berlin. The ten ads are all in Berlin and hybrid, so no ad is held back by anything but skills.
- The timeline is the **last list of the box**, after "Blocked jobs". It appears only when ten saved ads we could judge are there, like the roadmap.

## The steps

1. **Do:** open the preview in a **new private window**. Paste the invented CV of `docs/MANUAL-CHECK-7.1.md`, press **Send for reading**, keep the three skills ticked (SQL, Tableau, Excel), type **Berlin** in "Cities you can work in", and press **Save on this device**. Then read and save the ten ads of `docs/MANUAL-CHECK-TEN-ADS.md`, one at a time (**Read this ad**, then **Save this ad**).
   **Expect:** ten rows in "Saved ads". In the box: the line `Already Strong: 10 jobs (...)` with the ten names of the list at the top of `docs/MANUAL-CHECK-TEN-ADS.md`, **ten different titles with ten different companies, each once**; then `Skills to build, in order: none. No other saved job can become a Strong match by skills alone.`; then `Blocked jobs: none`; and last the one line `Timeline from skills in progress: none.` (no skill is in progress). The sentence "These counts assume you learn each skill by its expected date." is NOT shown. If one name appears twice, stop: that is the P0 defect.
   **Report:** "passed", or the exact lines the box shows.

2. **Do:** first set up the Network tab: open it (Cmd+Option+I), tick **Preserve log** at its top (step 6 reloads the page, and a reload empties the list otherwise), type `api` in its filter box, and press the clear button so the list is empty. Then, on the confirm screen (still showing), **untick SQL**. Under "Skills you are learning" type `SQL` in "Skill name", pick the date **1 March 2027** (2027-03-01) in "Expected date", and press **Add** (the button next to "Expected date"). Do NOT press "Save on this device".
   **Expect:** the box shows, in this order:
   - `Already Strong: none`
   - `Skills to build, in order:`
   - `1. SQL (in progress, expected 2027-03-01): unlocks 10 jobs (` the ten names `). Total so far: 10 jobs.`
   - `Blocked jobs: none`
   - `Timeline from skills in progress:`
   - `These counts assume you learn each skill by its expected date.`
   - `By 2027-03-01 (SQL): 10 more Strong matches (` the ten names, ten different titles with ten different companies, each once `).`

   (Hand count: with SQL not on the CV, every ad misses its one must-have, SQL; none is Strong; all ten are reachable. SQL is in progress for 2027-03-01, and at that date all ten are covered.)
   **Report:** "passed", or the exact lines the box shows (the ten names may be left out if they are right).

3. **Do (change the date):** in the list under "Skills you are learning", press **remove** next to `SQL`, then add `SQL` again with the date **1 June 2027** (2027-06-01) and press **Add** (next to "Expected date").
   **Expect:** the same ten names, under the new date: the timeline line is `By 2027-06-01 (SQL): 10 more Strong matches (...)`, and the ranking line says `(in progress, expected 2027-06-01)`. The count stays 10.
   **Report:** "passed", or the exact lines.

4. **Do:** add a second skill the same way: `Docker`, date **10 January 2027** (2027-01-10), press **Add** (next to "Expected date"). No ad asks for Docker.
   **Expect:** the timeline has two lines after the framing sentence, **in date order**:
   - `By 2027-01-10 (Docker): 0 more Strong matches. Docker doesn't unlock a job yet.`
   - `By 2027-06-01 (SQL): 10 more Strong matches (...)` with the ten names.

   (Hand count: at 2027-01-10 only Docker is learned; no ad needs it, so 0. At 2027-06-01 SQL joins it and all ten are covered. The line with 0 stays in the list.)
   **Report:** "passed", or the exact lines.

5. **Do:** press **remove** next to both `Docker` and `SQL`.
   **Expect:** the timeline is the one line `Timeline from skills in progress: none.` and the sentence "These counts assume ..." is gone.
   **Report:** "passed", or what you see.

5b. **Do (optional, a product question):** on the confirm screen, in **Skill name** type `Python`, leave the date empty, press **Add** (next to "Expected date").
   **Expect:** a red line on the confirm screen: `Add a valid expected date for Python.` Python does not count as a skill you are learning (the page ignores it until it has a date). The box still shows the one line `Timeline from skills in progress: none.` Then press **remove** next to `Python` if it is listed.
   **Report:** the red line's words, and ONE sentence: does "none" read as wrong or confusing to you as a product manager, when you have just added a skill and the page ignored it? (The reviewer needs your opinion, not a test result.)

6. **Do:** add `SQL` in progress again with the date **1 June 2027**. Press **Save on this device** (this replaces the profile saved in step 1: the app keeps only one saved profile). Reload the page (Cmd+R). **Do NOT press "Use this profile" yet**; look at the box; then press **Use this profile**.
   **Expect:** after the reload, before "Use this profile", the box holds the one line `What to learn needs a profile in use. Read and confirm a CV, or press "Use this profile" if one is saved on this device.` After pressing it, the timeline shows `By 2027-06-01 (SQL): 10 more Strong matches (...)` with the ten names (the date is stored, not worked out again).
   **Report:** "passed", or what you see.

7. **Do:** look at the **Network** tab (filter `api`).
   **Expect, answer yes or no:** after the clear in step 2, did any `/api/` request appear for steps 2 to 6? (The list covers steps 2 to 6 only if **Preserve log** was ticked in step 2.) **Expected: no.** (The box only reads. The only `/api/` requests of the whole check are the 11 reads of step 1.) Does the box contain a button, a link or an input of its own? **Expected: no.**
   **Report:** the two answers.

8. **Do:** press **Delete** (the button next to **Open**, in the row of the saved ad) on any one saved ad (nine are left).
   **Expect:** the whole roadmap and the timeline disappear, and the box shows the line `The roadmap shows from 10 saved ads we could judge. You have 9. Save 1 more to see it.` No timeline lines at all.
   **Report:** "passed", or the exact lines.

9. **Do:** open the **Console** tab.
   **Expect:** no red errors of ours (browser-extension noise is known).
   **Report:** "passed", or the red text.

## What to send back

For each step: "passed", or the step number and what you saw instead. For steps 1 to 6 and 8 also write down the exact lines of the timeline (the ten names may be left out if they are right), even if they passed. For step 5b write down the red line's words and your one sentence. Never send the access code, and never send a screenshot of request headers.

## Manual check log

| Step | Result | What was seen |
|---|---|---|
| 1 | passed | Ten rows. Already Strong: 10 jobs with the ten names each once; `Skills to build, in order: none. No other saved job can become a Strong match by skills alone.`; `Blocked jobs: none`; `Timeline from skills in progress: none.`; the framing sentence not shown. |
| 2 | passed | The lines exactly as written. Note, not a difference (the list under Expect starts at `Already Strong`): above `Already Strong: none` the box also shows the gap list of step 7.1: `Skills you are missing across your 10 saved ads`, `(Counted against the profile in use. Must-haves and nice-to-haves are counted apart.)`, `SQL (you are learning it, expected 2027-03-01): must-have in 10 ads`. |
| 3 | passed; passed again as "repeat" | As expected both times. |
| 4 | passed | `By 2027-01-10 (Docker): 0 more Strong matches. Docker doesn't unlock a job yet.` then the 2027-06-01 SQL line. |
| 5 | passed | As expected. |
| 5b | run (optional) | The red line `Add a valid expected date for Python.`; the list showed `Python, expected (no date yet)`; the timeline stayed `none.` The owner's opinion: "none" is fine as it is (the red line explains it). |
| 6 | passed | Before "Use this profile": `What to learn needs a profile in use. Read and confirm a CV, or press "Use this profile" if one is saved on this device.`; after it the 2027-06-01 line. |
| 7 | passed (see (1)) | No and no. |
| 8 | passed | `The roadmap shows from 10 saved ads we could judge. You have 9. Save 1 more to see it.`, no timeline. |
| 9 | passed (see (2)) | No errors in what was captured. |

## Run of 2026-12-04

- Run by the reviewer in the owner's Chrome (a normal window, not a private one), on the LIVE site (career-copilot-theta-seven.vercel.app, production of main 789d42b), 2026-12-04 about 23:17 to 23:45 Berlin time. Run as ONE sitting for 7.3, 8.1 and 8.2, in the order of `docs/MANUAL-CHECK-8.1.md` ("One sitting", with the 8.2 insertions).
- The owner typed the access code once into the app's code box; the reviewer never saw it.
- 11 AI reads as planned (CV 1, ads 10, one at a time, about a minute apart): all answered, no error line.
- Afterwards the reviewer deleted the test data with the app's own "Delete everything saved on this device" (IndexedDB career-copilot: jobs 0, profile 0) and closed the tab, so the kept code is gone.

Done differently (the numbers are the same in the three documents; only those that touch this one are listed):

- (1) Network: Claude in Chrome's network log of the tab instead of the developer tools' Network tab; it was started at the Network setup (item 3 of the sitting) and kept through the reloads (it listed the reload's own requests, so it was running): no `/api/` request from item 3 to the end.
- (2) Console: Claude in Chrome's console log, read from the deletion step on and after one more fresh reload: no errors. Errors in the earlier steps would not have been captured.

**Result of this document: passed, with the steps done differently as written above.**
