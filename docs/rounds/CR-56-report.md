# CR-56 report (2026-12-07): the security updates saved, "Checked by code", and a job link instead of the ad text. No AI call.

Branch cr-44-v2-day0, not merged. Gates: `npm run verify` exit 0 (tsc OK, lint 0 errors 0 warnings, 317 test files, 4,263 passed, 2 skipped, build OK). `npm run e2e` exit 0 (12 + 280 + 16 passed). Nothing was fetched from a real site: every test uses a stand-in.

## A. Records
- Your two npm updates are saved (verify green; commit 2d2e394). The label is now "Checked by code" (test, e2e check and words baseline changed; a6fff8e).

## B. A job link instead of the ad text
- **How it works:** a single line starting `http://` or `https://` in the ad box is a link. "Read this link" (a separate button) makes one request, `/api/link`, behind the access code. The TEXT comes back into the same box with a note ("Nothing has gone to the AI yet"). The AI buttons are off while a link is in the box and refuse it in their own code too.
- **Wired in:** v1 `app/page.tsx` and v2 `app/v2/V2Live.tsx`, both through `app/linkRead.ts`. No tick is asked for a link read.
- **Adapters (quotes and dates in DECISIONS, CR-56 B1):** Greenhouse and Lever only (single-job read, no key for the GET). Generic page: Ashby (board list only), SmartRecruiters (key), Recruitee (token), Workable (account list only), Personio (docs page gave 404).
- **Refused at once, no request:** LinkedIn, Indeed, Glassdoor, StepStone, XING, Monster, and any page whose robots.txt disallows our token "CareerCopilot". LinkedIn's terms are quoted. Indeed's quoted line is only about Indeed Apply; I did not read its crawling part word for word. I did not read Glassdoor's, StepStone's, XING's or Monster's terms.
- **The guard (`lib/joblink/guardedGet.ts`, the only file that connects; test I13):** http/https on 80 and 443 only, no user name, no address written in the link, every resolved address must be public, connection to the checked address (one lookup a hop), 3 redirects each re-checked, 10 s and 2 MB in all, HTML only, no cookie, our own user agent. Tests: guard, link, address, robots, reader, handler, route (all in `tests/joblink/`), and the real transport is tested against a server on this computer's loopback.
- **Break checks:** 90 breaks (every address range, every link rule, each refused site, every guard step), all red, files restored byte for byte (docs/rounds/CR-56-breaks.txt). Two were real gaps in my tests (192.88.99/24, and the order of two equal robots rules): fixed. Five stayed green alone because a second layer refuses the same input; they turn red when both layers go.
- **Limits and privacy:** `LINK_READS_DAILY_CAP` (default 100, in memory, a brake not a meter; one read counts once, a refused link counts nothing). Nothing stored or logged. Not a job ad: 300 to 20,000 characters and a requirements cue or three list lines.

## DRAFT sentences (all in docs/v2/DRAFT-SENTENCES.md)
The two you gave, seven for the other ways a read stops, the ad box words, the button and note words, and the privacy sentence: "If you paste a link, our server opens that page to read the ad. It does not store the link or the page. The job site sees our server's request, not your address." Install for you: none.

## Questions
1. The rule says a data-flow change updates `/privacy` and `lib/privacy/*` in the same commit, but those words need your approval, so I did NOT touch them (as in CR-54). The link feature is live in v1 as soon as this branch is merged. Do you want the privacy sentence added to `/privacy` before the merge?
2. Edits outside the list: `tests/manualCheck83.test.ts` M7a (the new `link` folder, as for pack and v2), `e2e/steps.ts` and 50 placeholder lines of the words baseline (the new placeholder). OK?
3. Is it right that the two adapters skip robots.txt (their documented API, not a page)?
4. Lever's title field `text` is my reading, not a quoted line. Please check it on the first real Lever link.
5. Should I read the Glassdoor, StepStone, XING and Monster terms and add their quotes?
