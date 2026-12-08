# CR-62b report (2026-12-08): the job-link reader behind the switch, and the wording list. No AI call. Not merged.

Branch cr-44-v2-day0.

## Decide before merging
1. **Nothing visible differs from `main` with the switch off.** One small thing behaves differently: the address `/privacy/v2` leads to `/privacy` (`main` says "not found"). It shows no new word; I left it as CR-62 built it.
2. **Removed:** the five browser tests of the old CV step. Nothing leads to that step now, in either state. `app/v2/V2Flow.tsx` stays; a later round can delete it.

## Before the switch goes on (not before the merge)
- `/applications`, `/demo` and `/plans` stay reachable with the switch on and describe things version 2 does not do (saving ads, CV bullets, interview pack). Proposals are at the top of `docs/v2/GO-LIVE-WORDING.md`.
- The browser tab of `/` would read "Career Co-pilot, version 2: your CV".

## What changed
- **B.1:** `app/page.tsx` is `main`'s file again. `/api/link`, `/api/v2/cv` and `/v2` answer 404 when off.
- **B.2:** with the switch on, nothing changes from CR-62.
- **B.3:** `tests/v2live/home-off.txt` and `check-off.txt`, taken from a copy of `main`, hold the home page and the check box word for word. The browser's stored words for version 1 are `main`'s again.
- **A:** four DECISIONS lines. **HANDOFF:** the go-live steps wait for the wording approval; step 2 has "ZDR only".

## B.4: what this branch has that `main` does not
| Feature | Switch off before | Now |
|---|---|---|
| Job link in the ad box, with its new placeholder | showed | hidden |
| `/api/link` | answered to the access code | 404 |
| `/v2`, the old CV step | showed (nothing links to it) | 404 |
| `/api/v2/cv` | answered to the access code | 404 |
| `/api/v2/check`, version 2 on `/`, its `/privacy`, its file limit | hidden | hidden |
| `/privacy/v2` | leads to `/privacy` | the same (point 1) |
| New styles, `proxy.ts`, one new package, scripts | nothing to see | the same |

## The wording list
**57 DRAFT rows** (the three step names share one). Three groups were on no DRAFT list until now and are added: the sentence under the CV file button, the two "too long" sentences, and "Not enough to judge".
**One gap:** sentences that appear only after a visitor changes the demo's ticks or settings are not listed. They are version 1's report, live today.

## Tests
- Written first: OFF1 to OFF7 (six red before the change; OFF2, the check box, was already the same).
- 5 break checks, all red, files restored equal (asked: the button, OFF1; the link route, OFF4).
- Existing tests edited: `joblink/route` and `v2/cvRoute` turn the switch on; SW3 and SW4 follow the two new gates. The link reader's browser cases moved to the switch-on run (V2L-9 to V2L-11).

## 4D
- **Measured:** `npm run verify` exit 0: tsc OK, lint 0 errors 0 warnings, 328 test files, 4,376 passed, 2 skipped, build OK. `npm run e2e` exit 0: 12, 258 and 44 passed. The first browser run failed one test (V2L-8, desktop); it then passed 60 of 60 and the full rerun was green.
- **Cut and why:** no change to any visitor sentence (the round's rule); the old CV step's code is not deleted (not asked).
- **Left for Deploy:** the owner's approval of the wording list, then the go-live steps in HANDOFF.

## Closing
- **Out of scope:** any change to visitor wording, the merge, any setting in Vercel or OpenRouter.
- **A failure that would surprise a junior engineer:** V2L-8 can pick its file before the page is ready to hear it. Nothing happens and the test fails, though the page is fine. Worth fixing in a later round.
- **Did we solve the right problem?** Yes for the merge. The switch-on side still has version 1 pages that say more than version 2 does.
