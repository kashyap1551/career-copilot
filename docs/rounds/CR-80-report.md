# CR-80 report (2026-12-09): the demo's tab and chat preview say what the demo is. No AI call. Not merged.

Branch cr-80-demo-titles, cut from main after CR-79 was merged (28579d0). GitHub: left to the reviewer.

## Decide before merging

1. **The words, all reused, none new** (so none is DRAFT; decision recorded in docs/DECISIONS.md):

| Page | Title | Description | Where each came from |
|---|---|---|---|
| /demo and /demo?ad=1 to 10 | Ten job ads, already checked · Career Co-pilot | These results were prepared in advance and are part of this page. | the page's heading (`DEMO2_TITLE`) and the first sentence under it (`DEMO2_PREPARED`, which has three; only the first is used) |
| /demo/applications | Applications · Career Co-pilot | Invented statuses, dates and notes for the demo's ten ads. | the board's heading (`BOARD_TITLE`) and the first sentence of its note (`DEMO_BOARD_NOTE`, which has two) |

2. **Only the switched-on pages changed** (the live site has the switch on): `app/demo/v2/page.tsx` and `app/demo/applications/v2/page.tsx`. Version 1's demo (shown only with the switch off) keeps its words. The sharing tags and the preview picture of CR-79 come with them.
3. **Stored words recorded again, those two screens only** (e2e/text-baseline.json: `65-v2live-demo` and `66-v2live-demo-board`, at desktop and phone, so 4 entries; the dark projects use the same sizes). In each, only `title` and `description` changed; the page text did not:
   - title "Career Co-pilot" became "Ten job ads, already checked · Career Co-pilot" (65) and "Applications · Career Co-pilot" (66);
   - description "Paste a job ad and see where you stand, requirement by requirement." became "These results were prepared in advance and are part of this page." (65) and "Invented statuses, dates and notes for the demo's ten ads." (66).
4. **One test of mine from CR-79 changed** (SH4 in tests/shareTags.test.ts): it said the demo page has no `metadata`, which this round makes untrue. I took out that one line and pointed the test's title at the new test file. No other existing expectation was touched.
5. **Smoke check on the live site, once:** see the last section.

## What was built

- `lib/shell/demoTitles.ts`: `demoPage()`, `demoBoardPage()` and `firstSentence()` (cuts a constant at its first full stop, so the sentence is the page's own). `SITE_NAME` in lib/shell/share.ts is now exported (the " · Career Co-pilot" part).
- Tests, written first and seen red: `tests/demoTitles.test.ts` (DT1 to DT4, expected strings worked out by hand), and browser test V2L-44 (three addresses, four projects: tab title, `og:title`, `twitter:title`, both descriptions, and no call to the site's API).
- **Break check:** both pages pointed back at the home metadata: V2L-44 went red on all three addresses ("Career Co-pilot" instead of the page's own); both files restored from copies; green again (32 passed with V2L-43).

## Gates

- `npm run verify` green: 355 files, 4,589 passed, 2 skipped; build OK. `npm run e2e` green: 12, 258 and 265 passed (83 skipped: the sweep at light sizes only).

## `npm run smoke:live` (once, after the push, 2026-12-09)

SHIP: all 62 checks passed at both sizes. CR-79 is already deployed (its sharing check passes, picture loads). The demo's title there is still "Career Co-pilot", which is expected: CR-80 is not merged, and the check only asks that a title exists and matches the page's own tags.

## Closing

- **Out of scope:** the home page's own title ("Career Co-pilot" with no suffix) and the privacy, plans and applications titles stay as they are; only the three demo pages in the order were changed. Version 1's demo keeps its home words (shown only with the switch off).
- **A failure that would surprise a junior engineer:** a test was red at first for the wrong reason. The stored-words file records the tab title and description of a page, so a change that only touches `<head>` fails the "words of the page changed" check in V2L-14, with no visible change on the page. It is the guard doing its work; it is why the owner's approval is needed to record it again.
- **Did we solve the right problem?** Yes, for the link most likely to be sent. The preview still shows one picture (the demo's first ad) for every page, which is right for the demo and a little odd for the privacy page; a picture per page would be new work and was not asked.
