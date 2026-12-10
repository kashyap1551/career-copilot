# CR-86 report (10 Dec): launch-day check of the live site. One fault found and fixed. No AI call, no paid call, no access code typed. Pushed, not merged.

**Merge this branch before 13:00 if the fix should be live at launch.** Everything else is ready as it is. Branch `cr-86-final-check`, from main (4ca208a). GitHub: left to the reviewer.

## Checked (read only: anything but a GET, and every /api call, is refused in the browser)
| What | Result |
|---|---|
| Pages: 16 (home, applications, demo, its ten ads, demo board, plans, privacy), at 1280×800 and 390×844, light and dark = 64 views | all 200; 0 console errors; 0 failed requests |
| Phone and desktop layout, same 64 views | no sideways scroll, no overlapping text, nothing off screen |
| axe, same 64 views | 0 serious or critical |
| Buttons and links pressed (`live:walk`, light and dark, 112 each) | 1 did nothing (below) |
| The controls the walk skips: theme switch, "Check my fit" (empty page), "Delete everything" | each does something visible (scrolls to the tool; asks to confirm) |
| Links: on the site, and in the README, the case study and HOW-IT-WORKS (18 files on main, 6 web addresses, 8 GitHub pages) | all open. GitHub answered 429 (too many requests) once for the demo picture during a walk; it answered 200 on the other tries |
| `npm run smoke:live` | SHIP, 62 of 62 (the first start failed because its local port was briefly busy) |
| Live equals main | yes: the visible words of home, demo and privacy are identical to a local build of main, and CR-81's count lines ("..., 1 partly") are on the live demo. CR-84 and CR-85 changed nothing a visitor sees |

## Broken, and fixed
**On a computer, clicking the demo ad that is already open did nothing, once you had scrolled down the list.** Seen with the tenth ad. Its result stayed above the screen. Now the click brings it back to the top, as a click on any other ad does.
- Test first: V2L-47 (`e2e/v2live.e2e.ts`), red on the old code at desktop light and dark, green after the fix.
- The change: a few lines in `app/v2/DemoSplit.tsx`. No new words, no change of design.

## Listed, not fixed
- `/robots.txt` and `/sitemap.xml` answer 404. Known since CR-79; neither is needed for the launch.

## Not checked
- A real check of a CV (it costs money and needs the access code), and reading a job link.
- A real iPhone or Safari: only Chromium at phone size.

## Pictures (the live site, before the fix; the fix changes no look)
`docs/pictures/cr-86/`: `home-` and `demo-result-`, each `desktop` and `phone`, each `light` and `dark` (8).

## Gates
`npm run verify` green (357 files, 4,613 passed, 2 skipped; build OK). `npm run e2e` green (12, 258 and 273 passed; 87 skipped). `scripts/liveWalk.ts` also got a dark mode: `LIVE_SCHEME=dark npm run live:walk`.
I branched from `origin/main` after a fetch, so local main was not moved.
