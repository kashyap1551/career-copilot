# CR-123 report: final polish before applications (free, no AI call)

## Every place changed
| What | Where |
|---|---|
| "Still being built: ..." in the footer of every page | lib/shell/footer.ts (FOOTER_BUILDING), app/SiteFooter.tsx (its own line, no link) |
| The same line once on the front page, under the two buttons | app/v2/Hero.tsx (a small block after the buttons), app/globals.css (.v2-hero-notes) |
| "Try the demo needs no code. Check my fit reads ... needs the access code." under the buttons | lib/v2/live/wording.ts (LIVE_HERO_CODES), app/v2/Hero.tsx |
| "The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com." under every access-code field | lib/ai/accessMessages.ts (ACCESS_NOTE), app/AccessBox.tsx. That one component draws every field (CV, ad, check, bullets, pack; also the advice, interview and Market buttons), so one change covers all of them |
| A link "Back to the app" (the approved words of the privacy page) where there was none | new app/BackLink.tsx, used by app/not-found.tsx, app/v2/interview/demo/page.tsx, app/v2/market/demo/page.tsx, app/v2/market/MarketView.tsx |
| The first screen made room for the two notes (the first card stays on the first screen) | app/globals.css: the band's bottom fade 5rem to 4rem, its top padding 7rem to 6.25rem, bottom 1.5rem to 1.25rem (wide screens) |
| Approved words on record | docs/v2/DRAFT-SENTENCES.md L59, L60, L61 (the reviewer (an AI), at the owner's request, 17 Dec 2026) |

Not changed on purpose: the demo's own access sentence under "Check your own CV" (L54; it is not a field).

## What the page crawl found (12 routes, 1280 and 390 wide, before and after)
- Footer on every page; no sideways scroll anywhere.
- Fixed: the 404 page, the interview prep demo, the Market demo and the Market page had no way back.
- Kept as designed: /demo and /demo/applications have no top menu, only their own banner with "Leave the demo" (step 9.1, so the demo never looks like the app that saves things). Their footer is there.
- Seen, not changed: a switched-off page (for example /v2/market with the Market view off) answers with the 404 page but with status 200 (how Next streams a not-found inside a waiting page); the brand name in the top bar is not a link; /demo has no Privacy link (the top menu is where it is on every other page).

## Tests and baselines
- New: tests/cr123 (7 tests), 4 browser tests (CR123-E1, E2, E2b, E3) at the end of e2e/v2live.e2e.ts.
- Existing tests edited, only where the new words or link forced it (in DECISIONS): tests/feedbackLink.test.ts FB2, tests/privacyInventory.test.ts I3, e2e V2L-46 (it now measures the gap from the notes under the buttons, same 130 px limit; the "first card on the first screen" limit is unchanged).
- Baselines: tests/v2live/home-on.txt; e2e/text-baseline.json (70 states changed, only by the three sentences, checked by script; 4 new states).
