# CR-100 report: skills grouped by AI across all ads (2026-12-15)

**Phase A is done. Phase B (the paid run) is prepared and NOT run: it is yours to type.** No paid call was made. No merge. Switches stay off.

## Why Phase B is not run

The project rules say a real AI run is typed by the owner, never by the builder (CLAUDE.md). Your message says the reviewer's go is given and the cap is $1; that is recorded, and the cap is built in, but the rule is about who types the command. So I stopped here.

**The command (about 1 to 9 cents; it stops before $1):**

- First, free: `npm run market:group-run -- --dry` (shows the 11 ads, 61 requirements, the instructions' hash 7b1263bd95 and the most it can cost).
- Then: `CR100_GROUP_GO=yes npm run market:group-run`

It makes one request, saves the answer under local-data/cr100/, prints the score (counts, row keys and skill names only) and writes every miss, with the requirement's words, to private/cr100-result.md for judging "really wrong". It reports s2-08:R15 separately (with it and without it). Bars are in [CR-100.md](CR-100.md) and are not changed.

## What was built (Phase A)

- **One pass:** [lib/v2/market/group.ts](../../lib/v2/market/group.ts). The AI gets the skill requirements of all saved ads (numbered across ads, no CV, no fixed list of skills) and answers with groups: a name and the numbers of its requirements. Instructions P3 are DRAFT ([market/WORDS-TO-APPROVE.md](../market/WORDS-TO-APPROVE.md)).
- **Code checks, and says so when one fails:** each number is a real requirement; each requirement is in exactly one group. A requirement in two groups or none shows no skill and is counted; a name that cannot be shown (a link, an email address, a sentence) is counted. The page tells the person what was left out (G6, G7). Nothing is repaired by guessing.
- **Code counts:** the names are the AI's own (spaces tidied; two groups whose names differ only by capitals or spaces are one). CR-96's rules no longer name anything; `rulesDisagree` uses them only as a check in the scoring script.
- **The app:** "Add to Market view" now sends nothing. A button, "Group the skills", sends all saved ads in one request and shows "N ads are not grouped yet" when ads were added since.
- **Model:** Sonnet 5.5 for the pass (new step `skillGroup`, 8,000 output tokens). No cheaper model was shown to be enough: that needs a paid comparison.
- **Cost ([market/CR-100-COST.md](../market/CR-100-COST.md)):** one pass, Sonnet 5.5, likely / most it can cost: 10 ads $0.015 to $0.021 / about $0.09; 25 ads $0.030 to $0.045 / about $0.10; 50 ads $0.055 to $0.085 / about $0.12. Every press sends all ads again. The app keeps at most 30 ads today, so 50 is what it would cost if that limit were raised.
- **Not tuned on the labels:** the instructions were written before any label or miss was looked at, and are fixed by hash in the run script.

## Checks

- `npm run verify` green in one run (exit 0): 389 files, 5,153 passed, 2 skipped; build OK. (Two earlier runs failed only on 5-second timeouts while other projects' tests loaded the Mac; the same suite passed with 4 workers.)
- Browser tests green: `npm run e2e` 12, 258 and 273 passed (87 skipped); `e2e:market` 32 (one new test, MK-8); `e2e:ats` 12; `e2e:interview` 20; `e2e:a11y` (market, interview and all settings) clean after a scan of the new card and button.
- Breaks (save, break once, see red, restore): 5 on group.ts, 5 on the run, score, cost and request code. One turned nothing red (a left-out requirement with a "no skill" label counted as agreeing); a test case was added and the break then went red.
- Note on the test set: Set 2 has 12 ad files; one has no skill requirement, so the run sends 11 ads and 61 requirements (the round file says 12).

## Tests changed, and why

The per-line request is gone, so these existing tests changed with it (listed in DECISIONS): handler R4, R7, R8; provider P2 (one step added at the end); the words test's "Add to Market view" sentence; the privacy test's copy of PM2; three browser flows (adding sends nothing; skills come from the new button). No expectation was loosened.

## You must decide

1. Type the paid run (above) and read private/cr100-result.md for "really wrong". If the bars are met, the next round is the approval of the words and the switch-on; if not, a new instruction is a new round.
2. The Market privacy sentence PM2 was changed as **DRAFT** because the data flow changed. **Market view must not be switched on before you approve it.** G1 to G8, P3, M49 and the README boxes are DRAFT too.
3. Confirm "adding sends nothing; a button groups" (DECISIONS).
