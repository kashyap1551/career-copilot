# CR-54 report: two prompt fixes, and v2 built into the app behind a switch (no AI call)

**State.** Branch `cr-44-v2-day0`, three commits (A and B, C and D, this report); pushed; not merged. `npm run verify` exit 0 (tsc, lint 0 errors 0 warnings, 308 files, 3,970 passed, 2 skipped, build). `npm run e2e` exit 0 (12, then 264 passed and 2 skipped, then 12). No AI call, no GO switch, no `.env` read. I read OpenRouter's public list of endpoints for the model (no key, no text of anyone's). Pins unchanged: ad 85357f8fac, CV 193e02ee3f, vocabulary e96370fe4c, READING_VERSION "3", check d8d0785f78.

**A. Records.** DECISIONS has your answers to Q1 to Q6, the line that you write the keys, and the CR-54 C decisions. The 8 DRAFT sentences of CR-53's appendix are marked approved on the DRAFT list.

**B. Prompt.** The skills-line rule is gone; the example now shows a team of three against a team of ten as "partly". **New hash 8e039e2f62** (was 003c32d556; the dry run of SET-2 prints it). 2 new tests; break check red, restored.

**C. v2 in the app, off.** Files: `app/api/v2/check/route.ts`, `lib/v2/live/` (config, pipeline, handler, openrouterModel, dailyCap, errors, wording), `app/v2/V2Live.tsx`, `app/v2/page.tsx`, `proxy.ts`, `playwright.v2live.config.ts`, `e2e/v2live.e2e.ts`. One request does: CV, ad, match, code decides languages, logistics and qualities, verdict; the page shows each requirement with status, reason, cited CV lines, and the qualities apart with their hints. Off (V2_ENABLED unset): the route says 404, "/" is not touched, /v2 is the old CV step; a test reads every v1 file to prove none knows the live code.
- **Model and money.** `V2_MODEL` (default anthropic/claude-sonnet-5.5), OpenRouter's official package in exactly ONE file; every request has zdr, data_collection deny, require_parameters. Endpoints read 2026-12-07: five, two with Zero Data Retention (Google, Amazon Bedrock); the two parameters all list are max_tokens and response_format; none lists temperature, seed or top_p, so none is sent. Pinned in `config.ts` and tested; a recorder test checks the real request body.
- **Guards.** Daily cap `V2_DAILY_CHECK_CAP` (20); one log line a check (calls, tokens, dollars; a test feeds CV and ad words through every failure and finds none in any log line); 402 and 403 say your sentence; an error inside a 200 is a failed call (tested through the real package); a bad body does not use the cap.
- **Privacy inventory.** I1, I2, I3, I4, I6 updated for the route, the page, the one console line and the package; new I12 pins the package to one file with no hand-written fetch; evalBulletsGuard S3 (the dependency list) updated for your install.

**Tests.** 57 new in `tests/v2live/` (pipeline end to end on invented data, each code rule beats the model, cap, 402, 403, 200-with-error, provider options on every request including the repair, no text in logs, switch) plus I12; e2e V2L-1 to V2L-3 in four projects. **Break checks (13 + 4, each saved, broken once, red, restored equal):** zdr, require_parameters, cap off by one, 403, quality rule, language rule, logistics rule, text in the log, switch ignored, proxy always on, error-in-200 read as answer, cap before body, verdict, a fetch in the OpenRouter file, a second import, no checkAccess in the route. One break turned nothing red (counting a quality as met): the verdict already ignores qualities, so it was an equal mutant; replaced by one that goes red.

**D. SET-2.** The dry run prints 8e039e2f62 and says what is missing (all ad keys empty, no pair keys). Your commands, one at a time, are in SET-2-PLAN section 5.

**DRAFT sentences** (13 rows, docs/v2/DRAFT-SENTENCES.md; `lib/v2/live/wording.ts`): the cap, missing key, off, no-line and no-answer reasons, the page words, the counts line, status words, and the two privacy sentences (notice and tick), shown only with the switch on. Your credits sentence is used as written.

**Your steps now: none to run.** Before any go-live: the keys and SET-2; then a round that sets `V2_ENABLED=true` and changes /privacy, `lib/privacy/messages.ts` and `facts.ts` in the same commit.

**Questions.**
1. "Instead of v1": I made `proxy.ts` show v2 on "/" when the switch is on. Right reading?
2. The /privacy page is static and pinned by tests, so I did NOT change it; the new privacy words live only on the live page. OK to leave it for the go-live round?
3. The daily cap is counted per server instance (Vercel can run several), so it is a brake; the OpenRouter key's own limit is the hard stop. Enough for the MVP?
4. The live page shows the model's one-sentence reason for each row (AI-written). Fine, or code-only reasons?
5. `set.json` still lists 14 ads and 28 pairs; you drop s2-05 and one more when you write the keys.

**Slips.** I forgot that the dark e2e projects have their own ignore list, so the live spec ran in the main run (fixed); I changed the /v2 page title once and put it back after the words baseline caught it; one background e2e started twice and hit a port clash (harmless). No `sed -i` on project files.
