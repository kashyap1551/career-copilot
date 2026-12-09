# CR-79 report (2026-12-09): the live site walked like a recruiter, and what a pasted link shows. No AI call. Not merged.

Branch cr-79-live-check, cut from main (4f5760e, after CR-78 was merged). GitHub: left to the reviewer.

## Decide before merging

1. **One finding, fixed here: nothing showed well when the link is pasted into a chat.** No page had an Open Graph or Twitter tag or a preview picture, and the demo's tab and chat preview say the home page's words ("Paste a job ad ..."; a better title is a proposal below). Everything else on the live site was clean (below).
2. **New words: one sentence, DRAFT (L44):** the description of the preview picture, "The demo: ten invented job ads, already checked, and the first one's result: you meet 3 of 4 must-have requirements." Everything else reuses sentences already on the pages (below).
3. **The privacy, plans and applications pages are not edited.** Older tests pin their `metadata` to exactly a title and a description (PV9, SP5, SP9, and SP7 for the front page), and a first version that added the tags there failed them. So each of the three has a small `layout.tsx` beside it that adds only the sharing tags (`app/privacy/v2/layout.tsx` and the two others); the front page takes the root layout's. No existing test was edited, and no word on the privacy page or anywhere changed.
3b. **The tags' web address is Next's own, not typed in the code:** on Vercel it is the production address (Vercel's own setting `VERCEL_PROJECT_PRODUCTION_URL`), here it is localhost. A privacy-inventory test forbids a typed address in `app/` and `lib/` (I3), which is why. A local build prints a warning about `metadataBase` for the same reason. I could not test the Vercel side from here: if that setting is off, the picture's address would be localhost and the live `smoke:live` check "sharing tags and picture" would fail on it. That is the check to read after the deploy.
4. **`npm run smoke:live` now says SHIP WITH FIXES until this is deployed** (its new check, "sharing tags and picture", fails on the live site today: 6 of 62 checks, the other 56 pass). After the merge and the deploy it should say SHIP. Please run it once after the deploy.
5. **Two GitHub pages answered 429** (rate limit): the README and the case study. I did not retry. The repository page, the new demo picture and `docs/HOW-IT-WORKS.md` answered 200.
6. **One existing file is not covered by my edit:** `/demo/applications` keeps the home title ("Career Co-pilot"). A better title would be new words; I left it.

## Is live the latest? Yes

`npm run smoke:live` (twice, 2026-12-09): 56 of 56 checks passed on the first run. The visible words of the front page (38 lines, 37 on a phone), the demo (108 and 50) and the privacy page (62 and 61) are identical to the local build of main, and all ten demo ads show their results, so the live site shows this week's work (the demo as README's picture shows it, the CR-77 words, the CR-74 polish).

## The first minute (a cold browser, no stored data, 2026-12-09, from the walk)

| | First paint | Page loaded | Clicks from the front page to a result on demo data | Time to that result |
|---|---|---|---|---|
| 1280 by 800 | 0.3 to 0.5 s | 0.5 to 1.2 s | 1 ("Try the demo" in the top bar) | 1.5 to 2.1 s |
| 390 by 844 | 0.2 s | 0.4 to 0.5 s | 2 (the same link, then the first ad) | 1.1 to 1.4 s |

(Three runs: the ranges are their lowest and highest.)

## The walk

`scripts/liveWalk.ts` (`npm run live:walk`, not part of `verify`): read only (a browser that refuses every request that is not a GET and every call to the site's own /api; no control that sends text, reads a link or takes an access code was pressed; none was needed), 16 pages (the front page, the demo, its ten ads by their own address, the demo's board, the applications board, plans, privacy) at both sizes. Screenshots: `private/live-check/` (git ignores it).

- **Click-path audit:** the dead-click check of CR-74 (pattern 4, "says Open, nothing opens", pattern 7, "out of view", and pattern 9, "looks clickable, isn't") on 8 of the pages at both sizes: **112 controls pressed, 0 dead; 30 skipped** (links away from the site, the send-feedback link, and controls that send or read). Patterns 1, 2, 3, 5 and 6 are about code, not about the page; they were audited in CR-74 on this same code and I did not repeat them.
- **Polish list (what a visitor can measure):** no control under 40 by 40 px, no sideways scroll, one h1 on every page, `lang` set, no image without alt, no loading state left showing, no empty main area.
- **Console:** 0 errors, 0 warnings, 0 failed requests, 0 page errors, on every page at both sizes. No other host was opened.
- **Links:** the 4 different links of the site open (200). The README's links: see decision 5.
- **Silent failures** (what could differ live): the demo's ten ads and their results are there, the favicon answers 200, an unknown address shows a styled 404 with the top bar and "This page could not be found". `robots.txt` and `sitemap.xml` answer 404: listed, not fixed (a portfolio needs neither; adding them is about 15 minutes if you want them).

## Findings, each one

| Page | Size | What a visitor sees | Result |
|---|---|---|---|
| every page | both | pasted into a chat: no picture, and only the plain title (no Open Graph or Twitter tag) | **fixed**: tags from the page's own title and description, and one 1200 by 630 picture of the demo (`public/share.jpg`, 79 KB, invented data) |
| /demo, /demo?ad=1 to 10 | both | the tab and the chat preview say "Career Co-pilot" and "Paste a job ad and see where you stand ...", which is not what the demo does | **listed, for your approval**: the title and description are part of the stored words of the demo screen (e2e/text-baseline.json), so changing them needs your approval. Proposal: its heading ("Ten job ads, already checked") as the title and its first sentence as the description; about 10 minutes, and the stored words get recorded again. The chat preview of the demo does have the new picture and tags, with the home words |
| /demo/applications | both | the same home title | listed (decision 6) |
| robots.txt, sitemap.xml | n/a | 404 | listed |
| README and case study on GitHub | n/a | the check got 429 | listed (decision 5) |

## The fix and its tests (written first, seen red)

- `lib/shell/share.ts` (`withShare`, `sharing`, the picture and its description). Used by the root layout (the front page, the demo and every page without its own tags) and by a layout beside each of `/privacy`, `/plans` and `/applications` (decision 3).
- `tests/shareTags.test.ts` (4 cases, red before the helper existed): the helper's exact output, `sharing` is the same without title and description and the helper holds no typed web address, the picture is a 1200 by 630 JPEG under 300 KB, who uses the helper.
- Browser tests V2L-43 (five pages, four projects: the tags are the page's own, the picture is named and loads). The first version failed for all five: Next drops the picture of its file convention (`opengraph-image`) from a page that sets its own `openGraph`. So the picture is a plain file in `public/` named in the tags (decision recorded). The final version passes 20 of 20 (five pages, four projects).
- `smoke/live.smoke.ts`: a new check, "sharing tags and picture" (fix level), on home, demo and privacy at both sizes.
- **Break checks (red, restored, `cmp` equal):** the picture left out of the helper: SH1 red. The same fault is found on the real site by the smoke check: it failed 6 of 6 on the live site, which does not have the fix yet.

## Checks

`npm run verify`, `npm run e2e`: see Gates below.

## 4D

- **Measured:** the first minute (table); 112 clicks, 0 dead; 0 console messages; the preview picture's size (79 KB); the sharing check's 6 failures on live today.
- **Cut and why:** no `robots.txt` or sitemap (not needed); no title for `/demo/applications` (new words); no screenshot comparison of live and local (the words match).
- **Left for Deploy:** after the merge, run `npm run smoke:live` (should be SHIP) and paste the link in a chat once to see the card. Cached previews: some chats keep an old preview for a while.

## Closing

- **Out of scope:** a custom domain (the tags use the vercel.app address), a different picture per page, the AI check itself (never pressed, by the round's rule), the access-code page.
- **A failure that would surprise a junior engineer:** the picture's tags vanished from every page that had its own `openGraph`, with no warning. The first version of the tests wanted Next's file convention and looked right in the code; only the built page showed it. And the tags' web address cannot be typed in this repo (a privacy test forbids it), so on the live site it depends on a Vercel setting that cannot be tested from a laptop.
- **Right problem?** Mostly. The site itself was clean. What a recruiter meets first is the link in a message, and that showed a bare title. The cost of the walk was mostly in building the tool (`liveWalk`), which now also lets the reviewer repeat it.

## Gates

- `npm run verify` green: 354 files, 4,585 passed, 2 skipped; build OK. `npm run e2e` green: 12, 258 and 253 passed (83 skipped: the sweep at light sizes only). GitHub: left to the reviewer.
