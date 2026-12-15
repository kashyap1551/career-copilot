# Overnight report (night of 2026-12-14 to 2026-12-15)

Branch: cr-90-interview-prep, pushed, nothing merged. Switches off. No paid AI call. No .env file read. The access code was never typed.

## Rounds

| Round | Done? | Commit | In one line |
|---|---|---|---|
| CR-95 case study, SWITCH-ON | Done | 63e2b6e | Private case study (about 595 words) in private/CASE-STUDY-NEW-VERSION.md; docs/SWITCH-ON.md. CR-94's browser tests finished green. |
| CR-95b reviewer's rating | Done | c7d5425 | CR-94-B rating recorded as the reviewer's (an AI): I2, I3 met. CR-93 instruction approved by the reviewer. The "Say <CV phrase>" hint now reads "Mention the line: ...". |
| CR-96 skill names | Done, bar not met | 8e6d6c4 | 32 of 50 as the app counts (29 before). The bar is 45. 18 misses are listed in docs/rounds/CR-96-report.md. |
| CR-97 words that read well | Done | c8b6e83, cd316ab, bd86746 | 18 Market sentences and I22 rewritten, old and new side by side in docs/market/WORDS-TO-APPROVE.md. Never "0 of 0". |
| CR-98 every page checked | Done | cfc732a | New scan `npm run e2e:a11y`; only moderate findings, all fixed; clean in all six switch settings. |
| CR-99 how it works, drawn | Done | 8466161 | Mermaid picture in the README, rendered and looked at. |

Last full check (CR-99): verify green in one run (383 files, 5,119 passed, 2 skipped; build OK). Browser tests at CR-98: e2e 12, 258 and 273 passed (87 skipped); market 28; ats 12; interview 20.

## A mistake of mine, to know

At bd86746 (CR-97) I pushed after a check whose failure was hidden by how I chained the commands. Two tests were red. They were timeouts: other projects' tests were loading the Mac, and the tests that start programs ran too slowly. Each passed alone; the whole suite was green in one run only later, at CR-98 and CR-99. From then on I read the check's own exit code before every commit. Nothing was merged, so nothing reached the live site.

## What you must decide

1. CR-96: the bar of 45 was not met (32). Keep going on skill names, lower the bar, or leave Market view off? Also look at the label of s2-08:R15 (private/cr96-misses.md).
2. CR-97: approve or change the 18 new Market sentences and I22 (old and new side by side in docs/market/WORDS-TO-APPROVE.md). They are DRAFT until you do.
3. CR-97: I changed one line of an existing browser test (e2e/market.flow.ts, MK-1) so it quotes the new sentence. Same skill, same number. Confirm (DECISIONS).
4. CR-98: our own "not found" page, with Next's two sentences unchanged (404 and "This page could not be found."). It now follows Light/Dark and has "404" above the sentence. Confirm. The scan runs by hand, not on GitHub.
5. CR-99: the README words (intro line and box texts) are DRAFT (last section of docs/WORDS-TO-APPROVE.md).
6. Still open from before: the demo hints and I21 are DRAFT; the Market and interview privacy lines on /privacy and the ATS lines are not there yet or not approved (see docs/SWITCH-ON.md before any switch); the private case study waits for your reading.
7. Next step in the plan: the pull request for this branch, when you say go.

## To know

- Four decisions are marked "builder's overnight choice, for Chinmay to confirm" in docs/DECISIONS.md (CR-97 twice, CR-98, CR-99).
- The Mac went to sleep at about 03:15 in the middle of CR-98's last browser run; I redid the run and everything is green.
- An accessibility scan finds only what a program can find; nobody has tried the pages with a screen reader.
