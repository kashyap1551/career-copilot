# CR-120 report: the demo, the label rule, the footer (2026-12-16)

**Result: three of the four parts are done and checked. Advice and interview prep on the demo are prepared (script, check, page) but need your one paid run; today the demo shows the CV file check only.** The builder made no AI call.

## 1. The label rule: a real rule, not a bug
A must-have of type language or logistics that is missing makes the label Long shot, whatever the count (lib/v2/verdict.ts, unchanged). BI Engineer is 2 of 4 with no such must-have: 50% = Stretch. Management Reporting Lead is 2 of 4 too, but German at C1 is a must-have language the CV does not reach (B2): Long shot. Now said under the label, in the result and in the demo's list: "By the count this is Stretch. A missing must-have language makes it Long shot." (DRAFT, L55). It shows in live results too.

## 2. The demo
- CV file check: on /demo, run in advance by the app's own check on an invented PDF of the demo CV. 5 passed, 1 look (the demo CV has no Education or Skills heading), 0 problems. No AI.
- Advice and interview prep for BI Engineer and Management Reporting Lead: `npm run demo:after -- --dry` (free, done: most it can cost US$0.230, cap US$0.30), then you type `DEMO_AFTER_GO=yes npm run demo:after`. It asks no fit check: it uses the demo's own prepared results. Read private/demo-after-rating-sheet.md, run `npm run demo:after-build` (free), commit lib/v2/demo/preparedAfter.json. The page code is tested with a fixture; the file is empty until then.

## 3. Footer and access sentence
Both as you gave them (approved by the reviewer (an AI), at the owner's request). Finding: /privacy does not mention the new footer link; not changed, it needs approval.

## Checks
tsc and lint clean; unit tests all green (new: tests/cr120, 46); build green. Browser: main 258, v2live 293 (87 skipped), market 40, ats 12, interview 20, after 36 and 4, demo-bullets 12, a11y sets 48 to 60 each: all passed. Break checks: 7 breaks, each turned a test red, each restored equal. The browser run found two real faults of mine, both fixed: the new link was 17 px tall (rule: 40) and the CV file check's advice line ran 179 characters wide on the demo.
Existing tests edited (3, each only where the prompt forced it, in DECISIONS): feedbackLink FB2, privacyInventory I3 and href count, wordsToApprove (one example). Pictures before and after: private/cr120-screens/ (git-ignored).
