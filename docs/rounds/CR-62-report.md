# CR-62 report (2026-12-08): `/privacy` follows the switch. No AI call. Not merged.

Branch cr-44-v2-day0. Done-when is met. **Do not merge before reading the first point.**

## Read first
1. **The switch-off site is not "version 1 as before".** The job-link reader (CR-56) has no switch. After the merge, version 1's ad box takes a link, our server opens that page, and `/privacy` does not mention it (it is today's page, as B.1 asks). The one sentence under the box is shown. My advice: put the link reader behind `V2_ENABLED`; it needs no new words. The other way is job-link sentences on the switch-off page; J2 names "Check my fit", so it cannot be used there. (The unlinked `/v2` CV step also goes live with the merge.)
2. **P4 needs an account setting.** OpenRouter's documentation, read today: the `zdr` option also allows endpoints that may keep text to prevent abuse, unless the account is set to "ZDR only"; own-account users start with those allowed. P4 stays true (we "ask"). The owner should choose "ZDR only" at step 2.
3. **Words still DRAFT at go-live:** the version 2 page (CR-45, CR-54, CR-55), the job link (CR-56), and the three below.

## What changed
- **B:** `proxy.ts` serves `app/privacy/v2/page.tsx` under `/privacy` when the switch is on. `app/privacy/page.tsx` is untouched. `/privacy/v2` always leads back to `/privacy`.
- **B.5:** `lib/privacy/facts.ts` has each sentence's source and date, with OpenRouter's words quoted. Reading its two documentation pages was the only outside connection. P7d rests on fact U4b (read 2026-12-04).
- **C:** with the switch on, a CV file is counted as the page counts it: "Too long: N of 8,000 characters." The file is not put in the box, as version 1 does.
- **A, D:** two DECISIONS lines, the approvals marked, the six go-live steps in HANDOFF.

## `/privacy`, switch off
Word for word today's page (a test compares the whole text, taken before any change).

## `/privacy`, switch on, top to bottom
| Heading | Sentences |
|---|---|
| What leaves your browser, and when | P1, P2, P3, P4, P5, C21, C22 |
| Who processes your text | P9, facts U4a, U4b, U4c, U5, U9 |
| What is stored, and where | P6, C4, C20, C5, C18, C10 |
| **The limits of a check** (DRAFT) | P8, P10 |
| What is logged | P7, P7b, P7c, P7d |
| **Reading a job link** (DRAFT) | J1 to J7 |
| Cookies and analytics | C7, U6 |
| Your controls | C9 |
| The demo | C8 |

## B.3: version 1's pages
- Version 1's check lives only on `/`, and the switch replaces it. I tried `/` and `/index` on a local server, and the page's own links. So every listed sentence is gone, and no "version 1" heading is needed.
- The board, the demo and saved data can still be reached, so C4, C20, C21 and the rest stay.
- Version 1's server routes still answer to the access code, but no page calls them.

## True, but now unsaid
- No sentence says the tick is forgotten when the tab closes (C16 had to go; C9 only names the tick).
- Nothing says what OpenRouter or the model's company keeps, or where.

## Also
- **Third DRAFT:** "This CV is too long. The limit is 20 pages or 8,000 characters." For a PDF over 20 pages or a text over 48,000 characters, which are not counted.
- Tests first. Expected values changed because the round adds a page: SW3, SW4, I3. New: PV1 to PV10, SR1, SR2, CF1 to CF8, and in the browser PS1, V2L-7, V2L-8.
- 9 break checks, all red, every file restored equal (the asked one: P7c removed, PV5 and PV6 red).

## Checks
- `npm run verify` exit 0: tsc OK, lint 0 errors 0 warnings, 327 test files, 4,369 passed, 2 skipped, build OK.
- `npm run e2e` exit 0: 12, 284 (2 skipped) and 32 passed.
- 4D, Develop: both states are held by a test of the whole page text.
- 4D, Deploy: nothing went to the live site; the switch stays off.

## Closing
- **Out of scope:** the merge, any setting in Vercel or OpenRouter, the link reader's switch, the version 2 tab title (still "version 2: your CV").
- **A failure that would surprise a junior engineer:** a switch hides only what was built behind it; the link reader was added to the old page too.
- **Predicted against actual:** the round expected version 1 unchanged after the merge. Actual: its privacy page is, its ad box is not.
- **Did we solve the right problem?** Yes for the switch-on page. The switch-off state still needs the decision in point 1.
