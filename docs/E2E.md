# Browser tests (AU-4)

The whole page in a real browser (chromium), at desktop size (1280 x 800) and phone size (390 x 844, with touch). The production build runs on port 3100 with the AI switched off, and every `/api` call is answered by the test itself: no AI, no key, no real access code. Invented material only (`e2e/material.ts`).

```
npm run e2e:install     # once: downloads chromium
npm run e2e             # builds, starts the server, runs everything
```

A test fails on any console error, any page error, and any `/api` call it did not answer. Screenshots go to `e2e/screenshots/<desktop|phone>/` (not committed). The accessibility scan stores today's counts of serious and critical findings in `e2e/axe-baseline.json` and fails only when a count goes up; `UPDATE_AXE_BASELINE=1 npm run e2e` writes the file again (do that only when a count went down).

## Dark mode and the page shell (ST-8)

- `npm run e2e` runs four projects: `desktop`, `phone`, `desktop-dark` and `phone-dark` (a dark system). The dark ones use the same stored words and accessibility counts, and never write them. `e2e/look.e2e.ts` pins the light colours, so it runs in the light projects only.
- ST-8b: `app/layout.tsx` has one script in the head (`THEME_BEFORE_PAINT`, app/theme.ts). S10 and S12 answer every script file empty, so only that script can act.
- `e2e/shell.e2e.ts`: the top bar, Light / Dark / System (kept, removed, blocked storage, "Yes, delete everything"), no bar and no writing on the demo, the progress strip, the wide report.
- Dark pictures: `E2E_SCHEME=dark npm run e2e:crops` and `E2E_SCHEME=dark npm run e2e:sheets`.
- Colours: `npx tsx scripts/contrast.ts` prints every pair in both modes; the dark tokens are written twice in `app/globals.css` and must be the same (tests/contrastDark.test.ts).

- CR-10: CI's browser uses the Linux font DejaVu Sans, wider than the Mac and phone fonts. S13 measures 390, 360 and 320 px. Below 480px the name may end in "…"; the links and the theme control never are cut.

## The guards for the look (ST-0 to ST-5)

- **The words may not change.** At every screenshot the visible text, every aria-label, alt, title and placeholder, the text of closed "details", the document title and the description are compared with `e2e/text-baseline.json`, recorded on the unstyled page. `UPDATE_TEXT_BASELINE=1` rewrites it: only after the owner approved a change of words.
- **Layout:** no sideways scroll (measured against the real screen width), fields at least 16px (the CV box is 14px monospace), 44px tick areas on the phone, a visible ring on everything that takes the focus, no animation, colour transitions at most 150 ms.
- **Colours:** `npx tsx scripts/contrast.ts` prints every pair; the tokens are in `:root` of `app/globals.css` (tests/contrast.test.ts).
- **Pictures to look through:** `npm run e2e` and then `npm run e2e:sheets` make `e2e/screenshots/review-desktop.png` and `review-phone.png` (and `before-*.png` when `e2e/screenshots-before/` holds the unstyled pictures).
- If a run seems to show an old style, delete the `.next` folder and run again: one build was seen to keep old CSS.

- **Real-size pictures:** `npm run e2e:crops` writes `e2e/screenshots/review-crops/desktop/` (first screen, CV and confirm card, report) and `phone/` (first screen, report), and `send/` with exactly four pictures to pass on: `desktop-top.png`, `desktop-confirm.png`, `desktop-report.png` and `phone-all.png` (the three phone pictures side by side). `send/` is emptied first; the ST-6b crops are kept once as `st6b-*.png`. `e2e/look.e2e.ts` measures the sizes, the header band, the report rows and the quiet delete action.

## What the specs cover beyond the manual check

`e2e/flows.e2e.ts`: the page loads; paste, preview, read and confirm a CV; a long CV in parts, with progress, with a failing part, with the tick removed and with the first screen left during the read; read an ad and see the report; the AI switched off; the keyboard alone.

## The roadmap report, the timeline and the analytics (CR-9)

`e2e/roadmap.e2e.ts`, on the demo's ten invented ads, in all four projects: the report line by line, opened, copied and closed with the keyboard (R1); the analytics, with the bars hidden from screen readers and nothing sent or stored (R2); a skill in progress and its dated timeline (R3); a chosen theme against the system's (R4). Expected lines are worked out by hand. Review pictures: `e2e/screenshots/review-crops/cr9/` (not committed).

## The CV bullets (CR-12)

`e2e/bullets.e2e.ts`, in all four projects, with the answers of `/api/bullets` given by the test: closed, the press without the tick (nothing sent), the written bullet with its CV line, copy, hide, an error answer (BB1); "Yes, delete everything" takes the bullets and the tick away (BB2); the demo shows only prepared bullets, with no button that writes (BB3). Accessibility 0 serious and 0 critical in states 16 to 19. The stored words were recorded again only for 08-ad-report and 10-keyboard (the block's notice, link and button), 11-privacy (the new and changed privacy sentences) and the new states 16 to 19. Review pictures: `e2e/screenshots/review-crops/cr12/` (not committed).

`e2e/bulletsCheck.e2e.ts` (CR-17, BB4): an ad whose only met row comes from the AI check, all answers faked: nothing to write from before the check, the button after it, exactly that pair sent; a partly answer or reading the ad again takes it away. New states 20 and 21.

CR-21 (2026-12-05): the tick of the CV box has new words, so the stored words were recorded again; only that sentence changed (states 01 to 10 and 16 to 21, desktop and phone).

## The demo's prepared bullets (CR-22)

CR-63: in the switch-on run, V2L-12 to V2L-15 compare /plans, /applications, /demo and /demo/applications as whole pages (stored words 63 to 66, made by hand from version 1's 24, 33, 12 and 34 and the approved replacements), and V2L-8 waits for the page to listen before it picks a file.

`npm run e2e` runs three times (CR-54: the third is `playwright.v2live.config.ts`, port 3102, built and started with `V2_ENABLED=true`; it runs only `e2e/v2live.e2e.ts` (V2L-1 to V2L-3, all four projects): with the switch on the front page is the v2 flow, a pasted CV and ad give ONE request to `/api/v2/check` after the tick, and the page shows the verdict, each requirement with status, reason and cited CV lines, and the qualities apart with their hints; the report is made by the real pipeline from a stand-in for the AI service, so no network is reached; new stored words and counts for states 60 to 62; the main run ignores that file). Before it: first `playwright.demo-bullets.config.ts`, which builds the page with the small invented fixture e2e/fixtures/demoBullets.json in the place of lib/demo/preparedBullets.json (port 3101) and runs only `e2e/demoBullets.fixture.ts` (DP1, DP2, in all four projects: the block, its label and CV lines, copy, unticked skills, the two plain lines, a planted bad bullet never shown, nothing asked, accessibility 0 serious and 0 critical; no stored words or counts are written); then the normal run, which builds again, so no fixture build is left. Since CR-23 the real file holds the owner's run less three fragments, so the normal run's demo shows the block (BB3, accessibility 0 serious and 0 critical, pictures in `e2e/screenshots/review-crops/cr23/`, not committed). Review pictures: `e2e/screenshots/review-crops/cr22/` (not committed).

## The short report, the bundle button and the plans (CR-31)

The report is short first: a spec that needs the full one presses "See full report" (`openFullReport`, e2e/steps.ts). `e2e/shortReport.e2e.ts`, in all four projects: the card on the page and in the demo, worked out by hand; the bundle button (no request of any kind, nothing kept, no dialog); the full report opened and closed with the keyboard; /plans from the footer; "Details". Accessibility 0 serious and 0 critical; new stored words and counts for states 22 to 24 (counts written by hand as 0). The stored words were recorded again for the short notice lines, "Details", the short report and the footer's "Plans"; the /privacy page's visible words did not change. Review pictures: `e2e/screenshots/review-crops/cr31/` (not committed).

## The interview pack (CR-32)

`e2e/pack.e2e.ts`, in all four projects, with a stand-in answer for `/api/pack` (no AI): the tick is needed; one press, one send, with the request worked out by hand; the pack beside its CV lines; the dropped items and why; the download (name and words); hide and show without a send; nothing stored; the second button below the CV bullets; "Yes, delete everything"; a busy answer and nothing passed; the demo before any pack is prepared. Accessibility 0 serious and 0 critical; new stored words and counts for states 25 and 26. CR-33: the stand-in answer also holds a question about a missing requirement without points (kept, with its line), one with a point (dropped) and a German question (wrong language); state 25 recorded again. The demo-bullets fixture build also holds e2e/fixtures/demoPacks.json (DP3: the prepared pack in the demo). The stored words were recorded again for the new tick, the pack's notice and button, /privacy and the plans page. Review pictures: `e2e/screenshots/review-crops/cr32/` (not committed).

## The README pictures (CR-13)

`npm run readme:shots` (playwright.readme.config.ts, `e2e/readme.shots.ts`) takes the three pictures of the README into `docs/img/`, light: the first screen, a result and the result on a phone. CR-71: from the build with version 2 on, with an invented CV and ad and a stand-in for the AI. Not part of `npm run e2e`.

## The manual check of step 9.3, step by step (`docs/MANUAL-CHECK-9.3.md`)

Categories: **automated** (in `e2e/manual.e2e.ts`, on the local build with faked answers) · **needs the owner's eyes** · **needs real AI, not automatable** · **feature not on this branch yet** (none).

| Step | Category | What the script does not check |
|---|---|---|
| Before you start: preview and live site, Vercel sign-in | needs the owner's eyes | |
| A1 the footer link opens the privacy page, no server call | automated | |
| A2 the seven headings (no "Not confirmed yet" section or pointer while no fact is open, CR-16) and the three quotations | automated | how quotations and their sources look |
| A3 no Impressum, email or phone on the privacy page | automated | a postal address |
| A4 the notice link opens a new tab, the CV text stays | automated | |
| B1 the notice and the unticked box | automated | their order on screen (a unit test reads it from the code) |
| B2 the preview removes the email and the phone | automated | the phone format the app misses (only the reserved fakes are typed) |
| B3 no send without the tick | automated | |
| B4 one request, the access code box | automated | the server's own 401 (the answer is faked) |
| B5 to B8 the tick lasts for one tab | automated | |
| C1 what the CV request carries | automated | the missed phone format, as in B2 |
| C2 the ad goes as it is | automated | |
| C3 no tick in the ad box | automated | |
| C4 a chosen file stays on the device | automated | the system's file window |
| D1 to D6 the access code and "delete everything" | automated | a real access code against the real server |
| E1 save notice after a CV reading | automated | a real reading (needs real AI, not automatable) |
| E2 what the saved profile holds | automated | |
| E3 what the saved ad holds | automated | a real ad reading (needs real AI, not automatable) |
| E4 to E7 cancel, delete, reload, delete with nothing saved | automated | |
| F1, F2 no cookie | automated (local build) | the live site: needs the owner's eyes |
| F3 nothing from another host, no analytics | automated (local build) | the live site: needs the owner's eyes |
| G1 the demo makes no server call | automated | |
| G2 the demo offers no saving and no CV or ad box | automated | |
| G3 untick, open an ad, tick again | automated | that the levels change |
| Sign-off row "red text in the Console tab" | automated | |
| I the privacy gate | needs the owner's eyes | it passes since CR-16: no fact is open and the wording is approved |

Section H lists what cannot be checked by hand; it is covered by unit tests, not here.

**CR-36** adds `e2e/applications.e2e.ts` in all four projects: the report's LinkedIn link (AP1: the address, new tab, no referrer, no request before the click; LinkedIn is answered by the test), the board (AP2: status, date, note, filters, the CSV with a formula cell, kept after a reload, delete with its question, no request on any board action), an empty board (AP3) and the demo's read-only board with the LinkedIn button off (AP4). New stored words: 33-board-empty and 34-demo-board; new accessibility states 30 to 34, all 0 serious and 0 critical. The stored words of the earlier states were recorded again: they changed only by the new link, the LinkedIn line, the two bundle items and the two privacy claims. Review pictures: `e2e/screenshots/review-crops/cr36/` (not committed).


**CR-74: the dead-click sweep (`e2e/sweep.e2e.ts`, run by `playwright.v2live.config.ts` with the switch on, at 1280 by 800 and 390 by 844, light only).** Every state a visitor can reach (the front page and its steps, the access code box, the result and its menu, the delete question, the demo and each of its ten ads, privacy, plans, applications, the demo board) is opened; each visible, enabled control is clicked from a fresh browser, and the click passes only if the address changes, a new tab, the file chooser or a download opens, a dialog or labelled region appears in view, focus moves to a heading or region in view, the words in view change, or the control's own tick or pressed state changes. A change below the fold does not count. The same walk measures every hit area (at least 40 by 40 px) and prints one line a control (`sweep | state | label | size | what changed`). Skipped, each with its reason: links that leave the site (the feedback email link), downloads marked, and controls marked `data-qa-skip="{reason}"` (the theme choice already chosen, the board filter already chosen, the phone's colour theme list, which the browser opens outside the page). `SWEEP_WHY=1` prints which words came or went. CP-1 to CP-6 are the click-path audit's findings (docs/rounds/CR-74-report.md); TV-1 measures the clicks and seconds from the front page to the first result; SW-focus checks that Tab shows a visible ring on every control of six pages.

## CR-76: three jobs on GitHub, and the live smoke check

- On GitHub the browser tests are three jobs that run side by side: `e2e` (`npm run e2e:main`, the main run), `live` (`npm run e2e:live`, the demo-bullets run and `v2live.e2e.ts`) and `sweep` (`npm run e2e:sweep`, the dead-click sweep). `npm run e2e` is still all of it, one after the other, on one computer; `tests/ciSplit.test.ts` keeps the three equal to it.
- `npm run smoke:live` opens the real site read-only (the front page, the demo's ten ads at 1440 by 900 and 390 by 844, the privacy page) and prints a verdict: SHIP, SHIP WITH FIXES or DO NOT SHIP. It needs the network, builds the local app on port 3350 for the comparison of words, and refuses every request that is not a read. The evidence is kept in `screenshots/cr-76/verdict.txt` (git ignores it). Run it after a deploy, not in CI.

## CR-112: a quality sweep (flaky tests, a stale build, the accessibility scan)

- **A page answers before React has taken over.** A file chosen or a focus set in that moment is lost when React takes over. This made `e2e/ats.flow.ts` fail now and then (AT-2: the chosen file's change was never heard, 2 runs in 160; AT-3: the focus was gone, 1 run in 100). The three file-check tests now open the page with one helper that waits until React holds the file input. 960 runs after the fix, none failed. Use the same wait for any new test that chooses a file or sets a focus right after `goto`.
- **A CSS-only change that does not show.** Seen three times in CR-108 and CR-112: after a change to `app/globals.css` alone, a build served the old CSS. It could not be made to happen again in five tries (a manual build, a build by a Playwright web server, in either order), so the cause is not found. What is known: `next build` keeps a cache in `.next/cache/turbopack`, and when the old CSS showed, deleting that folder and building again gave the new CSS. If a style change does not show in a browser test, delete `.next/cache/turbopack` (it is only a cache) and build again before looking elsewhere.
- **`A11Y_LIST_MINOR=1 npm run e2e:a11y`** also prints one line for every state scanned and one for each finding of the lowest weight. The scan has 7 sets of switches, 4 sizes (phone and desktop, light and dark) and 488 scanned states; findings of any weight: 0.
