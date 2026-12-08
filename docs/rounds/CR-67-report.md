# CR-67 report (2026-12-08): three sections below the tool on `/`, in the Ribbons look. No AI call. Not merged.

Branch cr-67-sections, cut from cr-66-depth (pushed first, with its last records commit).

## Decide before merging
- **CR-66 on its own is red on GitHub.** Its browser tests passed on this computer but failed on GitHub's, in both runs that finished the job. The fix is in this branch, so merge the two together: this branch holds all of CR-66.

1. **"Your CV stays yours" does not say that your name and address are not removed**, and has no link to `/privacy`. Both are said there (P2), and the notice at "Check my fit" links to it. Adding P2 or the link is small.
2. **The sections are dark in light and in dark**, as the mockup and recipe say. In light mode the page goes dark band, light tool, dark sections.
3. **They show on the first screen only.** Step 2 keeps one "Check my fit": the one that sends.
4. **The example row looks like a real result**, with its label "Your CV lines" over a made-up line. The sentence above it says both lines are made up.
5. **Old expectations changed:** `home-on.txt` and stored words 60 (the new words); V2L-18 and V2L-20 now name the top "Check my fit", since `/` has two.
6. `own-look/DESIGN.md` says to read "its table" in `DEPTH.md`. The restored recipe has no table. I committed the file as it was.

## What changed
- Below the tool: "Proof, not a score" with one example row, "Your CV stays yours" in one glass card, and a last "Check my fit" that scrolls to the CV box. Soft glows left, right, then middle; the page fades into the night, and the footer stays dark there.
- The example row is made by code from `fixtures/example-row.ts`, through the same check as a real answer: a "met" its line does not hold would show as "Couldn't confirm".
- The privacy card holds two approved sentences: the CV box's and the notice at "Check my fit". The first now stands twice on the page.
- **A CR-66 fault fixed:** on the result, a requirement's words now run to the row's edge, under the status word. With the wider font on GitHub's machines a reason wrapped and left the right of the card empty (V2L-2).
- On GitHub a failing browser test is now named on the check itself.

## New DRAFT words (docs/v2/DRAFT-SENTENCES.md, L17 to L20)
- "Example: the job line and the CV line are made up."
- "Your CV stays yours"
- "Check your fit before you apply"
- "Weekly reporting in SQL"
- "Wrote the weekly sales report for three shops in SQL"

"Proof, not a score" and "The CV lines shown with a match are your own, word for word." were already approved (L12, L13).

## 4D
- **Measured:** `npm run verify` exit 0: 336 test files, 4,441 passed, 2 skipped, build OK. `npm run e2e` exit 0: 12, 258 and 96 passed. No contrast finding on the new sections, light and dark; with reduced motion nothing in them runs. Break checks, each red, file restored equal: an unapproved privacy sentence (3 tests fail); the example mark removed (3 tests fail); and, for the row fix, the fix removed (V2L-24: rows end 56 to 81px short). Pictures in `screenshots/cr-67/`, on this computer only.
- **Cut and why:** the mockup's "Three steps" section (the real steps are on the page), its column titles (new privacy words), its two faded rows (the round asks for one), blur on the new cards (nothing behind them to blur).
- **Left for Deploy:** the owner's look at the live site, phone and computer.

## Closing
- **Out of scope:** what version 2 asks the AI; the switch; Vercel and OpenRouter settings.
- **A failure that would surprise a junior engineer:** the same tests passed here and failed on GitHub because its font is wider. Setting a wide font here reproduced it to the same percent. Also: every test passed while the new glows ended in straight lines; only the pictures showed it.
- **Did we solve the right problem?** The page now shows what "proof" means before anyone pastes a CV. Whether visitors scroll that far is not measured, and there are no analytics.

## CR-67b (2026-12-08): GitHub's browser tests and the wider Linux font. No AI call.

**What failed.** V2L-2 on `desktop` and `desktop-dark`: "83%: Your CV gives a lower level than the ad". On a wide screen a requirement's words sat in the row's middle column and stopped before the status word. With a wider font the reason wrapped, and the rule that no text column may be half empty caught it.

**The fix.** The words now run to the row's edge, under the status word, which only needs the first line. Chosen over `text-wrap: pretty` (it was already on and moves words, not the box's edge) and over a box as wide as its text (still short of the card).

**The test, before and after.** V2L-25 spaces the letters out at four steps and holds the same rule at 375, 700, 1280 and 1920px, on the first screen, step 2 and a result, in every card, number card and new glass card. V2L-24 checks that a row's words reach its edge.
- With the row fix undone: V2L-25 shows GitHub's message here, "83%: Your CV gives a lower level than the ad", and V2L-24 fails. Restored equal.
- With it: both pass.
- **It also found a fault of CR-67's own:** at 700px the "Your CV stays yours" sentences stopped at 88% of their card. Seen red, then fixed: in that card the card's width is now the limit.

The row fix was made inside CR-67, before this round's file arrived, so V2L-25 was seen red by undoing the fix, not before writing it. The rule's function in `e2e/support.ts` now takes extra boxes; the cards it already checked are checked the same way.

- **Measured:** `npm run verify` exit 0 (336 files, 4,441 passed, 2 skipped); `npm run e2e` exit 0: 12, 258 and 100 passed.
- **Cut and why:** nothing.
- **Left for Deploy:** the owner's look at a result and at `/` on the live site.
- **A failure that would surprise a junior engineer:** a card can be right on a phone and on a desktop and wrong in between. The sizes we had tested skipped it.
