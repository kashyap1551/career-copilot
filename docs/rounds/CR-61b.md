# CR-61b — CR-61 finished with the owner's new limits: CV 8,000, ad 8,000, cap 40,000

Written by the reviewer, 2026-12-08. Stay on `cr-44-v2-day0`. **No AI call and no network call.** Never read `.env*`, never set `V2_SET2_GO` or `V2_ENABLED`. Commit by named files, messages starting "CR-61b". Do not merge. Every sentence in this round file is approved; new sentences a user will see are DRAFT.

**Never open, print or copy the key files, the ads or the CVs into a committed file** (CLAUDE.md rule 8).

**Done when:** the parts CR-61 left (B.1, B.4 to B.7, C, D) are built with the limits below; a CV of 8,000 characters and an ad of 8,000 characters finish in the stand-in with no repair; the stand-in is committed as a script; both checks are green.

## A. Records (one dated line each in DECISIONS)
1. The reviewer accepts CR-61's stop at B.3, and its reading of the owner's CV as 3,554 characters, which gives `LIVE_OUT.cv` 6,500.
2. **A correction by the reviewer:** CR-61's round file assumed a CV limit of 8,000 would keep the cost of a check the same. The stand-in showed it does not: a longer CV is sent twice and its answer grows.
3. **The owner's decision (2026-12-08):** version 2 accepts CVs up to 8,000 characters and ads up to 8,000 characters, and the cap per check becomes 40,000 tokens. The most expensive check then costs about $0.20 at the prices of CR-61 (A.5). Version 1's limits do not change.
4. CR-61's estimate for `maxDuration` (240 seconds) is accepted, unless part C below changes it.

## B. The limits
1. `lib/v2/live/config.ts`: `V2_MAX_CV_CHARS = 8_000`, `V2_MAX_AD_CHARS = 8_000`, `LIVE_TOKEN_CAP = 40_000`.
2. **Room for the ad step.** By B.2's rule: SET-2's longest ad (6,664 characters) used 4,057 tokens in "ad"; scale to 8,000 characters, add 25%, round up to 500. Show the working. Keep `match` at 3,500 unless SET-2's answers show it is short.
3. **The stand-in** becomes a committed script (`scripts/v2/standIn.ts` or similar, made-up texts only, no network). It prints, for each case, the tokens after each step and whether the check finishes. Cases: CV 8,000 with ads of 8,000, 6,000 and 4,000; and CV 3,554 with an ad of 8,000. All must finish with no repair. If one does not, stop and report the numbers.
4. Then CR-61's B.4 to B.7 as written: the page and the server turn away a longer CV or ad before anything is sent; the stop message becomes "This check stopped before it finished, to keep its cost down. Trying again may work." (DRAFT); tests and a break check.

## C. Time
Recompute CR-61's estimate with the new ad room (one repair on the largest step). Set `maxDuration` to it with 50% to spare, rounded up to 30, at most 300.

## D. Privacy drafts (`docs/v2/DRAFT-SENTENCES.md`)
Bring "For /privacy at go-live" up to date: P10 says 40,000. Add nothing else.

## E. Finish
1. Run `npm run verify` and `npm run e2e`, and read each exit status directly.
2. Write `docs/rounds/CR-61b-report.md`: what changed, the stand-in's table, the working for B.2 and C, the new wording (DRAFT), the 4D lines, and the closing lines.
3. Update HANDOFF's START HERE: CR-60's three risks are closed; next, the owner approves the privacy words, then the go-live round.
4. Commit by named files, push `cr-44-v2-day0`. Do not merge.
