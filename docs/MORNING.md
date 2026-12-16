# Morning, 2026-12-17: what happened, and what you do

Branch overnight-1216, one pull request into main. Nothing merged. I made no paid call and set no go word.

**Done (all checks green; browser suites run three times)**
- CR-105b: the 16 refused calls were my runner's fault. Fixed. Your rerun and rating are done (0 of 53 claim more than the CV).
- CR-108: a walk through the app. Five fixes.
- CR-109: the file check on five more kinds of PDF. One miss and one unclear message fixed.
- CR-110: six new interview pairs. Your run and rating are done (0 of 38).
- CR-111: every number in the README and PRD traced.
- CR-112: one flaky test fixed by its cause. 488 accessibility states: nothing found.
- CR-113, CR-114, CR-116: words approved by the reviewer (an AI), at your request, 16 Dec: L47 to L52, A64, H18, I21 to I24, and the new interview instruction I25. Live switches recorded.
- CR-115, CR-116: two CV-reader and hint fixes; one question wrongly dropped on German CVs is fixed.

**Not done or not solved**
- No real Word, Canva or LaTeX file could be made here.
- The stale CSS seen twice is explained only as far as its cache folder (docs/E2E.md).

**You do**
1. Decide on German CVs (docs/rounds/CR-116.md): when only a hint is refused, show the CV line without a hint? I recommend yes.
2. Decide: run the eight fit checks again on the page's own lines (about $0.39)?
3. Export one invented CV from Canva, Word and LaTeX; run `npm run ats:check -- file.pdf` on each.
4. Read private/CASE-STUDY-SITE.md (changed).
5. Open the pull request (no `gh` here): link and text in docs/PR-overnight-1216.md. Then say go to merge.
