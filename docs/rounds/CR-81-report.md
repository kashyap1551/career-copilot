# CR-81 report (2026-12-09): what the reviewer found walking the live site. No AI call. Not merged.

Branch cr-81-reviewer-walk, cut from cr-80-demo-titles (CR-80 was not merged yet when this started). GitHub: left to the reviewer. Network: none apart from git.

## Decide before merging

1. **Two new sentences, DRAFT** (docs/WORDS-TO-APPROVE.md, L45 and L46; both made from numbers and words already on the page):
   - L45, under the result's heading, only when a must-have could not be judged: "1 must-have could not be judged." ("3 must-haves could not be judged." for more).
   - L46, each line of the demo's list: "3 of 4 must-haves met" (approved) plus ", 1 partly", ", 1 missing", ", 1 could not be judged", each only when above 0.
2. **Finding 5: I chose to show no hints at all** (rule below). The alternative is a rule that code can check; it is a proposal, not done.
3. **The stored words were recorded again for two screens only** (e2e/text-baseline.json: `62-v2live-report` and `65-v2live-demo`, desktop and phone; every other entry is unchanged). The lines that changed are listed under each finding.
4. **Tests of mine or older ones that I changed, each because the round orders the change:** RV5 (resultView.test.ts: no longer looks for the removed sentence), LF7 (liveFindings.test.ts: the heading is there, the "Of 4 ..." sentence is not), wordsToApprove.test.ts (A2: examples for the two new made sentences, as the test itself requires), e2e V2L-2 (the sentence and the hint lines are gone) and the `shows` helper of V2L-34 (the page may have scrolled beside the list). No expectation was loosened beyond what the finding says.

## Findings

| # | Before | After | Test |
|---|---|---|---|
| 1 | Under every requirement the CV line and then the AI's reason said the same ("L3: Wrote SQL queries ..." and "You wrote SQL queries ...") | The reason is hidden when every word of it, but the little words (you, to, in, of, a, the, from, and, ...), is in the CV lines it cites; a plural counts as its singular; numbers count. A reason with a word of its own stays ("the CV does not say you presented them"). A reason that code wrote always stays; so does the cited line. The label "Written by AI" goes with the reason. In the demo's first result four reasons went and the "partly" reason stayed. | TR1 to TR5 (unit, by hand), break check |
| 2 | The result was said three times: heading, "Of 4 must-have requirements: 3 met, 1 partly, 0 missing; 0 could not be judged.", cards | The middle sentence is gone; "1 must-have could not be judged." shows only when above 0 (L45) | TR6, TR7, break check |
| 3 | Two ads said "3 of 4 must-haves met", one Strong and one Good | The list says "3 of 4 must-haves met, 1 partly" and "3 of 4 must-haves met, 1 missing" (L46); a not-judged part too ("3 of 4 must-haves met, 1 could not be judged") | TR8, break check |
| 4 | At 1280 by 800 the demo was a screen-high box: banner, title and steps took a third of the height and the list and the result scrolled by themselves | The page scrolls like any page; no pane has a scrollbar of its own. The list sticks only where the whole list fits the screen (height from 62rem, 992 px). A click on an ad scrolls the page back to the top of its result if it had scrolled past it. A phone is unchanged (a list, and a panel over it) | V2L-45 (no scroller; the wheel moves the page; a click brings the result up), seen red before and green after; V2L-34 and V2L-35 still pass |
| 5 | "A curious mind: Lines that may hint at it: Wrote SQL queries ..." | Not shown. **How the hints were chosen:** they are the lines the AI cited for a trait; code only checks that the line exists. Nothing checks the link between a line and a trait, so a weak guess looked like a finding. **The rule used: none are shown**; the data stays in the report (`q.hints`). A rule that code can check, such as a word the trait and the line share, would bring some back; it would be a small round | TR9, break check; V2L-2 |
| 6 | The first screen of "/" was 40% empty under the two buttons (the step strip began 216 px under them, the first card's heading below the fold) | The band ends 24 px under the buttons and the fade is 5 rem (4 on a phone): the strip is 112 px under them, and "Your CV" is on the first screen. No preview was added: the tool itself is right below | V2L-46 (the gap is at most 130 px; the card's heading is within 85% of the screen), seen red before and green after, four projects |

## The stored-words lines that changed (the lines of the text only, nothing else)

- `62-v2live-report` (the live result): removed "Of 4 must-have requirements: 2 met, 1 partly, 1 missing; 0 could not be judged." and "Lines that may hint at it L3: Built weekly sales reports in Excel and SQL".
- `65-v2live-demo` (the demo, ad 1 open): removed "Of 4 must-have requirements: 3 met, 1 partly, 0 missing; 0 could not be judged.", "Lines that may hint at it L3: Wrote SQL queries to reconcile order data" and four reasons ("You wrote SQL queries to reconcile order data.", "You built monthly dashboards in Tableau.", "You were a reporting analyst from 2022 to 2025.", "You kept the weekly sales sheet in Excel."); the ten list lines gained: ", 1 partly" (Insight Analyst), ", 1 missing" (Records Clerk), ", 1 could not be judged" (Revenue Analyst), ", 2 missing" (BI Engineer), ", 1 partly, 1 missing" (Budget Analyst), ", 3 missing" (Data Platform Engineer), ", 1 missing" (Dashboard Specialist), ", 2 missing" (Management Reporting Lead), ", 3 could not be judged" (Site Coordinator), ", 3 missing" (Campaign Analyst).

## Gates

- `npm run verify` green: 356 files, 4,599 passed, 2 skipped; build OK. `npm run e2e` green: 12, 258 and 271 passed (85 skipped: the sweep at light sizes only). GitHub: left to the reviewer.

## Closing

- **Out of scope:** the live check's own result view (V2Live) shares ResultView and LiveRowView, so findings 1, 2 and 5 apply to it too, as intended; a typed-in CV and ad were not tried with these (no AI call). A preview of a result on the home page (finding 6's other option). A check of how a model's real reasons fare against the rule: only the demo's prepared reasons were seen. Hints that code can check. The second view of the demo's CV box ("The invented CV, line by line") is unchanged.
- **A failure that would surprise a junior engineer:** my first version of the rule hid nothing in the demo. The demo clears the "Written by AI" label from its rows (no AI is used there), so the rule that said "hide an AI reason" never fired on the page the reviewer was looking at; the unit tests passed and the stored words showed it. The rule is now "hide it unless code wrote it" (TR4b).
- **Did we solve the right problem?** Mostly. The six findings make the demo read less like a machine. The deeper limit is that the "met" reasons were never evidence: the proof is the CV line, and the reason only linked it to the ad. If the reviewer wants that link visible, the right fix is a short, code-made line ("matches: SQL"), not the AI's sentence.
