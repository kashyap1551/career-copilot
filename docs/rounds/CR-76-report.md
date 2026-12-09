# CR-76 report (2026-12-09): the browser job split in three, and a read-only check of the live site. No AI call. Not merged.

Branch cr-76-ci-live, cut from cr-75-typos. GitHub: left to the reviewer.

## Decide before merging

1. **The cause of the cancelled job is not confirmed from its log.** `gh` is not installed on this computer, so I could not read pull request #27's log (skipped, as the round allows). By the numbers it is the time limit: the whole browser run is about 13 minutes of test time here (1.2 + 5.7 + 6.3) plus two builds, and a GitHub runner is slower than this Mac. If the log shows something else, tell me and I will look again.
2. **One existing test edited, because the split forces it:** `tests/ciConfig.test.ts`, CI7 and CI8, now look for `npm run e2e:main` in the `e2e` job (was `npm run e2e`). Nothing else in them changed.
3. **The limit stays 15 minutes in each job.** I split rather than raised it; if a job still runs long on GitHub, the next step is the 30-minute ceiling the round allows.
4. **`npm run e2e` is unchanged:** all of it, in the same order, on one computer. It is still the gate before a push.
5. **A new log of the live site's state:** `screenshots/cr-76/verdict.txt` (git ignores the folder).

## The CI cause and its fix

- **Before:** one job `e2e` ran `npm run e2e` (demo-bullets run, main run, then the live-switch run with the sweep): about 13.2 minutes of test time here, three builds, one 15-minute limit.
- **After:** three jobs that start together once `verify` has passed. Test time here, from the last full run:

| Job | Runs | Test time here |
|---|---|---|
| `e2e` | `npm run e2e:main` (main run, 258 tests) | about 5.7 min |
| `live` | `npm run e2e:live` (demo-bullets run, 12, then `v2live.e2e.ts`) | about 3.6 min |
| `sweep` | `npm run e2e:sweep` (`sweep.e2e.ts`, the dead-click sweep) | about 3.6 min |

  The longest job is now under half of the old one. Each job installs chromium and builds once or twice, which adds a few minutes on a runner. **GitHub's real job times are not recorded:** I may not poll GitHub; the reviewer reads them from the next run.
- Nothing is skipped: `tests/ciSplit.test.ts` checks that the three scripts together are exactly the whole run (the main run, the demo-bullets run, and the two files of the live-switch config), that each job needs only `verify`, has a limit of at most 30 minutes, keeps its own report for 7 days (also on failure), and that the sweep filter cannot match the other file.
- Break checks (each seen red, restored, `cmp` equal): (A) the sweep script pointed at a wrong file name: CS4 red; (B) the sweep job's report given the `e2e` name: CS3 red.

## The live verdict: SHIP

`npm run smoke:live` on 2026-12-09, read only (every request that is not a read, and every /api call, is refused in the browser; none was needed). Pages: front page, `/demo`, `/privacy`; at 1440 by 900 and 390 by 844; **56 checks, 56 passed.**

| Check | Result |
|---|---|
| Status 200 | all three pages, both sizes (0.9 to 2.4 s) |
| Console errors, failed requests of the site's own | none; no other host opened |
| Each of the ten ads: heading in view after its click, and naming the ad | 10 of 10, at both sizes (e.g. "You meet 3 of 4 must-have requirements" for Insight Analyst) |
| axe, serious or critical | 0 findings on the front page, the demo, a demo result and privacy, at both sizes |
| Visible words against the local build (this branch) | identical: front page 38 lines (phone 37), demo 108 (phone 50), privacy 62 (phone 61) |
| Time to the first result | 0.4 s on a computer (nothing to click); 0.7 s on a phone with one tap |

Break check: the expected ad names shifted by one: 22 checks red, verdict DO NOT SHIP, exit 1; restored, `cmp` equal.

What this does not show: the real check (the access-code page, an AI call) was never opened, by the round's rule. The words are identical to this branch's build, so the live site is at least as new as the demo and the words of CR-74; the typo note of CR-75 only shows after a check.

Gates: `npm run verify` exit 0 (351 files, 4,570 passed, 2 skipped; build OK); `npm run e2e` exit 0 (12, 258 and 233 passed).

## 4D

- **Measured:** test time per job (table above); the live site's 56 checks and its times. GitHub's own times: not measured (left to the reviewer).
- **Cut and why:** no screenshot comparison of the live pages against stored pictures (words and axe are enough for a smoke check, and pictures differ by font rendering); no check of the access-code page or of a real check (paid, and the round forbids it); no run of `smoke:live` in GitHub's checks (needs the network and the live site, and a deploy in progress would turn a pull request red).
- **Left for Deploy:** read the three job times from the next GitHub run; the one paid check on the live site (CR-75's planted typo) on the owner's go.

## Closing

- **Out of scope:** the engines job (webkit, firefox) was not touched; the demo-bullets run is not split further.
- **A failure that would surprise a junior engineer:** `smoke:live` builds the app into `.next` and serves it on port 3350; running it while another build or browser run uses the same `.next` folder makes both fail with odd 500s (it happened to me once in CR-75, when I cleared `.next` under a running server). Run it alone.
- **Right problem?** Yes. The reviewer asked for a job that fits with room to spare and a way to see the live site. A split fits better than a longer limit: each job gets shorter, and a failure now names its part (main, live switch, sweep). The cause itself is a strong guess, not a proven one (no log).
