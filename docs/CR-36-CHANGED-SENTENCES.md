# CR-36: new and changed sentences

**APPROVED by the reviewer on 2026-12-05 (CR-37),** every sentence below, with one change to `CLAIM_C20`; the owner's final look follows after the merge. "Prompt" in the last column: the words the CR-36 or CR-37 prompt gave.

## 1. The applications board (lib/shell/boardWording.ts)

| Where | Sentence | Status |
|---|---|---|
| Link in the top bar (wide screens), the first screen's footer and the demo; the page's title | "Applications" | APPROVED (prompt) |
| The page's description (not visible on the page) | "Your saved ads with their status, next-step date and note, kept in this browser." | APPROVED |
| Under the title | "One row for each ad you saved. The status, date and note are kept in this browser only." | APPROVED |
| No saved ad | "No saved ads yet. Save an ad on the main page and it appears here." | APPROVED |
| Statuses | "To apply" · "Applied" · "Interview" · "Offer" · "Closed" | APPROVED (prompt) |
| Filters | "All (N)" and each status with its count; the group is named "Filter by status" | APPROVED |
| A filter with no row | "No ad has this status." | APPROVED |
| A row | "Fit: not shown" · "Saved on 2026-12-05" · "Status" · "Next step" · "Note" · "N of 280 characters" | APPROVED |
| Buttons | "Save" · "Delete" · "Yes, delete it" · "Cancel" | APPROVED |
| The question before a saved ad is deleted, on the board and now on the first screen's list too | "Delete this saved ad with its status, date and note?" | APPROVED (prompt) |
| No saved profile | "No profile is saved on this device, so no fit level is shown. Save your profile on the main page to see it here." | APPROVED |
| Saved profile in use | "The fit levels use your saved profile." | APPROVED |
| The file | "Download as CSV"; file name "applications.csv"; columns "title", "company", "fit", "saved on", "status", "next step date", "note" | APPROVED (prompt) |

Reused unchanged on the board: "Use this profile" · "A profile is saved on this device (date)" · "Saved on this device." · "The saved ad was deleted." · "That saved ad is no longer there." · the messages about saved data that cannot be read · "Back to the app".

## 2. The LinkedIn link (lib/shell/boardWording.ts)

| Sentence | Status |
|---|---|
| "People at <company> on LinkedIn" | APPROVED (prompt) |
| "Opens LinkedIn's people search in a new tab; LinkedIn sees the company name." | APPROVED (prompt) |
| Demo: "In the live app this opens LinkedIn's people search for the company. It is off in the demo, which sends nothing." | APPROVED (prompt) |

## 3. The demo's board (lib/demo/messages.ts, lib/demo/applications.ts)

| Sentence | Status |
|---|---|
| "Invented statuses, dates and notes for the demo's ten ads. Nothing here is saved or sent." | APPROVED |
| "Back to the demo" | APPROVED |
| Notes: "Sent the CV on the company's job page." · "First call with the team lead: bring a dashboard to talk about." · "Offer received; answer by this date." · "Decided not to apply: the shifts do not fit." | APPROVED |

## 4. Privacy (lib/privacy/messages.ts, on /privacy)

| Claim | Sentence | Status |
|---|---|---|
| `CLAIM_C20`, under "What is stored, and where" | "The applications board keeps statuses, dates and notes in this browser only; they are never sent." (CR-36 had "...; nothing on it is sent."; the board's LinkedIn links are `CLAIM_C21`'s) | APPROVED (prompt, CR-37) |
| `CLAIM_C21`, under "What leaves your browser, and when" | "A 'People at … on LinkedIn' link opens LinkedIn's people search in a new tab, only when you click it; LinkedIn sees the company name and, as with any visit to its site, what your browser sends with it." | APPROVED |

`WORDING_APPROVED_ON` is 2026-12-05, the day of this approval, and covers both.

## 5. Changed sentences

| Where | Old | New | Status |
|---|---|---|---|
| The question of "Delete everything saved on this device" | "Delete the saved profile and everything else saved on this device?" | "Delete the saved profile, the saved ads, the applications board and everything else saved on this device?" | APPROVED |
| The bundle button's note | "... and a mock interview. Career Co-pilot is a portfolio project: nothing is sold and no payment is taken." | "... and a mock interview. Hiring manager finder: likely hiring managers at the company, and a work email where a data provider has one. Application workflow: reminders, and follow-up emails drafted for you to send. Career Co-pilot is a portfolio project: nothing is sold and no payment is taken." | APPROVED (the two items: prompt) |
| /plans, under the complete bundle, after the four items | none | "Hiring manager finder: likely hiring managers at the company, and a work email where a data provider has one" · "Application workflow: reminders, and follow-up emails drafted for you to send" | APPROVED (prompt) |
| README.md, the first paragraph | "..., and write CV bullets for an ad from your own CV lines." | "..., write CV bullets for an ad from your own CV lines, and prepare an interview pack. Track your saved ads on an applications board (status, next step, note, CSV file) that stays in your browser, and open LinkedIn's people search for a company in one click." | APPROVED |
| README.md, new section "The business side" | none | "Nothing is for sale: this is a portfolio project. The plans page shows what is free and a planned €9 bundle per ad, and the business case sets out who might buy it, what competitors charge, what one ad's AI calls cost, the risks and what would show it works." | APPROVED |

## 6. Documents

Approved by the reviewer (CR-37): docs/BUSINESS-CASE.md, whose "DRAFT for the owner" line stays until the owner's final look, and the parts of docs/CASE-STUDY.md changed in CR-36 ("What it does", the pinned texts and the demo under "How the AI is used", the test counts, the tick's row, the new part "The board, the link and the business side").
