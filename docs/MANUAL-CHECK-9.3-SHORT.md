# Manual check for step 9.3, short version (about 15 minutes)

STATUS: NOT RUN. Written 2026-12-04 from docs/MANUAL-CHECK-9.3.md and the current code. The 15 minutes is an aim and has not been timed. If a result differs: stop, note the number and what you saw, send it to the reviewer. Do not fix anything.

## Before you start

- Where: the Vercel preview of the latest `step-every-cv` push. After a merge, repeat "The privacy page", "The tick" and "Cookies, other hosts, demo, console" on the live site.
- Chrome, one fresh private window, all other private windows closed.
- Invented data only: copy the CV and the ad from "The invented material" in docs/MANUAL-CHECK-9.3.md.
- Developer tools: Cmd+Option+I. In Network, tick "Preserve log" and choose Fetch/XHR. **Never open Session storage.**
- Type your access code only into the page. Never write it anywhere.
- The AI is used twice (steps 52 and 59), three times with the extra section.
- If a send answers 503 "This site is not set up to read yet.", write that down and do the server steps on the live address after the merge.

## The privacy page

| # | Do | You should see | ✓ |
|---|---|---|---|
| 1 | Clear the Network list | An empty list | [ ] |
| 2 | Click "Privacy" at the very bottom of the first screen | The page "Privacy" in the same tab | [ ] |
| 3 | Look at the Network list | No row with `api` in its name | [ ] |
| 4 | Read the headings | In order: What leaves your browser, and when / What is stored, and where / What is logged / Who processes your text / Cookies and analytics / Your controls / The demo / Not confirmed yet | [ ] |
| 5 | Read "Who processes your text" | Groq's own sentence in quotation marks, with "Source" and "Checked on" | [ ] |
| 6 | Read "Not confirmed yet" | Two sentences: "Not confirmed yet: which of these data centers handles your text." and "Not confirmed yet: how long the hosting service keeps the records of its firewall view." (since CR-14) | [ ] |
| 7 | Look for a contact line, email, postal address or phone number | None | [ ] |
| 8 | Read every sentence on the page once | Each is true as far as you know | [ ] |
| 9 | Click "Back to the app" | The first screen | [ ] |
| 10 | Paste the invented CV into the CV box | A "What will be sent" list | [ ] |
| 11 | Click "Open the privacy page in a new tab" | The privacy page in a new tab | [ ] |
| 12 | Return to the first tab | The CV text still in the box | [ ] |

## The tick

| # | Do | You should see | ✓ |
|---|---|---|---|
| 13 | Look above "Send for reading" | A notice and an unticked box "I have read this, and I am sending my own text to be read by an AI service." | [ ] |
| 14 | Look at lines 2 and 3 of "What will be sent" | "[email removed]" and "[phone removed]" | [ ] |
| 15 | Look at line 4 (Mobile) | Its number is still there (a format the check misses) | [ ] |
| 16 | Clear the Network list | An empty list | [ ] |
| 17 | Press "Send for reading" without ticking | Red text "Tick the box before you send your CV." | [ ] |
| 18 | Look at the Network list | No `/api/cv` row | [ ] |
| 19 | Tick the box | The red text goes away | [ ] |
| 20 | Press "Send for reading", with no code typed | One `/api/cv` row with status 401, and an "Access code" box | [ ] |
| 21 | Open that row's Payload | The invented email and the first phone number appear nowhere | [ ] |
| 22 | Look further in the Payload | The Mobile number and the name are still there | [ ] |
| 23 | Reload the page | An empty CV box and a box that is still ticked | [ ] |
| 24 | Paste the invented CV again | "What will be sent" returns | [ ] |
| 25 | Press "Send for reading" | A new `/api/cv` row (401) and no red tick message | [ ] |
| 26 | Open the site in a new tab by typing the address | The box is not ticked | [ ] |
| 27 | Close all tabs of the site but one new one you open by typing the address | The box is not ticked | [ ] |

## The ad and a chosen file

| # | Do | You should see | ✓ |
|---|---|---|---|
| 28 | Look at the job ad box | A notice about what leaves the device, a privacy link, and no checkbox | [ ] |
| 29 | Clear the Network list | An empty list | [ ] |
| 30 | Paste the invented ad | The text in the ad box | [ ] |
| 31 | Press "Read this ad" | One `/api/read` row with status 401 | [ ] |
| 32 | Open its Payload | The whole ad, including recruiter@example.org | [ ] |
| 33 | Save the invented CV as a .txt file, then clear the Network list | An empty list | [ ] |
| 34 | Pick that file with "Choose file" | Its text fills the CV box | [ ] |
| 35 | Look at the Network list | Still empty | [ ] |

## Access code and delete everything

| # | Do | You should see | ✓ |
|---|---|---|---|
| 36 | Tick the box | A ticked box | [ ] |
| 37 | Press "Send for reading" | An "Access code" box | [ ] |
| 38 | Type your code | The code is in the box | [ ] |
| 39 | Press "Use this code" | "Access code kept in this tab until you close it." | [ ] |
| 40 | Choose "Dark" in the theme control | A dark page | [ ] |
| 41 | Open Application, Local storage | One entry for the theme choice, holding none of your text | [ ] |
| 42 | Press "Delete everything saved on this device" | A question followed by "A saved Light or Dark choice is removed too." | [ ] |
| 43 | Press "Yes, delete everything" | "Deleted: the saved profile and ads on this device, and the access code and the tick kept for this tab. Text still on the screen goes away when you reload the page." and the theme sentence | [ ] |
| 44 | Look at the CV tick | Not ticked | [ ] |
| 45 | Look at the whole page for the access code | No code box, no "kept in this tab" message, no "Forget the code" | [ ] |
| 46 | Refresh Local storage | The theme entry is gone | [ ] |
| 47 | Press "Send for reading" without ticking | The red tick message, and no new request | [ ] |
| 48 | Tick the box | The red message goes away | [ ] |
| 49 | Press "Send for reading" | A 401 row, and the code is asked for again | [ ] |

## Save and delete (the AI calls)

| # | Do | You should see | ✓ |
|---|---|---|---|
| 50 | Type your code | The code is in the box | [ ] |
| 51 | Press "Use this code" | The "kept in this tab" message | [ ] |
| 52 | Press "Send for reading" (**AI call 1**) | "N skills found. Confirm them below." | [ ] |
| 53 | Press "Save on this device" | "Saved on this device." | [ ] |
| 54 | Read the line under that button | It says saved in this browser only, and that saving does not send it anywhere | [ ] |
| 55 | Open Application, IndexedDB, career-copilot, profile | Exactly one record | [ ] |
| 56 | Open that record's skills | Each carries one cited CV line | [ ] |
| 57 | Search the record for the Email, Phone, Mobile and name lines | None of them, and not the whole CV | [ ] |
| 58 | Check the invented ad is still in the ad box | The ad text | [ ] |
| 59 | Press "Read this ad" (**AI call 2**) | A report | [ ] |
| 60 | Press "Save this ad" | The ad appears under "Saved ads" | [ ] |
| 61 | Open IndexedDB, jobs | One record holding the whole ad, the invented recruiter address included | [ ] |
| 62 | Press "Delete everything saved on this device" | The question | [ ] |
| 63 | Press "Cancel" | Tick still on, code still kept | [ ] |
| 64 | Refresh IndexedDB | Still 1 profile and 1 ad | [ ] |
| 65 | Press "Delete everything saved on this device" | The question | [ ] |
| 66 | Press "Yes, delete everything" | The "Deleted:" line, no "Saved ads" box, tick off | [ ] |
| 67 | Reload the page | The tick is off | [ ] |
| 68 | Refresh IndexedDB | profile and jobs have no entries | [ ] |
| 69 | With nothing saved, press "Delete everything saved on this device" | The question still appears | [ ] |
| 70 | Press "Yes, delete everything" | The same "Deleted:" line | [ ] |

## Cookies, other hosts, demo, console

| # | Do | You should see | ✓ |
|---|---|---|---|
| 71 | In a normal window open the site, then Application, Cookies | No cookie for the site (on a preview, do not count Vercel sign-in cookies; note their names) | [ ] |
| 72 | Look at Cookies in the private window | No cookie for the site | [ ] |
| 73 | In Network choose All, then reload the first screen | Every row from the site's own address, none named insights, analytics or gtag | [ ] |
| 74 | Choose Fetch/XHR and clear the list | An empty list | [ ] |
| 75 | Press "Try a demo with invented data" | The demo, and no row with `api` | [ ] |
| 76 | Look over the demo | No send tick, no save or delete buttons, no CV or ad text box | [ ] |
| 77 | Untick a skill | The levels follow | [ ] |
| 78 | Open one ad | Its report | [ ] |
| 79 | Look at the Network list | No row with `api` | [ ] |
| 80 | Open the Console tab | No red text apart from the expected 401 lines | [ ] |

## Extra, not part of the 15 minutes: the check button (new since the long check, one more AI call)

Before step 58, add this invented line to the ad: `You can mend fishing nets.` Do these rows between steps 61 and 62.

| # | Do | You should see | ✓ |
|---|---|---|---|
| X1 | Read the notice above the "Check ... against my CV lines" button | It says the ad's requirement lines and your CV lines leave the device | [ ] |
| X2 | Clear the Network list | An empty list | [ ] |
| X3 | Press the check button (**AI call 3**) | One `/api/check` row and a "Check finished" line | [ ] |
| X4 | Open its Payload | Requirement lines and CV lines only; the invented email and first phone number appear nowhere | [ ] |
| X5 | After step 66, look at the report | The check's answers are gone | [ ] |

## What only you can check

The browser tests already walk most of these steps with faked AI answers on a local build (docs/E2E.md). Only you can check:

- The real preview or live address, and its Vercel sign-in (steps 2, 71 to 73).
- The real server's refusal and your real access code (steps 20, 31, 39, 52).
- Real AI readings (steps 52, 59 and X3).
- The phone number format the app misses (steps 15 and 22).
- Whether the privacy sentences are true and say what you mean, and that no postal address appears (steps 7 and 8).
- How it looks and reads to you.

**Cannot be checked by hand** (unit tests, or not at all): saving unavailable in a blocked browser; the privacy page staying static; what the tab's storage holds; what the AI and hosting services do with text.

**Not yours to run:** ask Claude Code for `PRIVACY_GATE=1 npx vitest run tests/privacyFacts.test.ts`. Expected since CR-14 (2026-12-04): F3 fails naming U3b (which data centre handles the text) and U4c (how long the firewall records are kept), and F4 passes. Pasted output and date: ______________

**Still waiting for you:** approving the whole privacy page. Note that its "delete everything" sentence (CLAIM_C9) does not name the Light or Dark choice.

## Sign-off

Date: ________  Who: ________  Address (preview or live): ________  Minutes taken: ________

Steps that differed (write "none"): ________________________________
