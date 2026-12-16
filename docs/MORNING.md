# Morning, 2026-12-17: what happened overnight, and what you do

Branch overnight-1216, one pull request into main. Nothing merged. No paid call was made, no go word set.

**Done (all checks green; browser suites run three times)**
- CR-105b: the 16 refused calls were my runner's fault, not the app's. Fixed. Cheap rerun ready.
- CR-108: a walk through the app. Five fixes.
- CR-109: the file check on five more kinds of PDF. One real miss and one unclear message fixed.
- CR-110: six new interview pairs and their paid run, prepared.
- CR-111: every number in the README and PRD traced. The README no longer calls the new interview text approved.
- CR-112: one flaky test fixed by its cause. 488 accessibility states: nothing found.

**Not done or not solved**
- A real Word, Canva and LaTeX file could not be made here (not installed; Pages hung).
- The stale CSS seen twice is explained only as far as its cache folder (docs/E2E.md).

**You do, in this order**
1. `npm run hard:prep -- --dry`, then `CR105B_HARD_GO=yes npm run hard:prep` (cap $0.25). Rate private/cr105b-rating-sheet.md blind.
2. `npm run interview:cr110 -- --dry`, then `CR110_GO=yes npm run interview:cr110` (cap $0.60, expected about $0.40). Rate private/cr110-rating-sheet.md blind.
3. Decide: run the eight fit checks again on the page's own lines (about $0.39)?
4. Export one invented CV from Canva, one from Word, one from LaTeX; run `npm run ats:check -- file.pdf` on each.
5. Words: L47 to L52, A64 (S133), H18 and I21 to I24 were approved on 16 Dec by the reviewer (an AI), at your request (CR-113). Only I25 (the new interview instruction) is DRAFT: it waits for the ratings of steps 1 and 2 (0 hints that claim more than the CV). The case study (private/CASE-STUDY-SITE.md) waits for them too.
6. Open the pull request (no `gh` here): link and text in docs/PR-overnight-1216.md. Then say go to merge.
