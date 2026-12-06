# CR-44b — CR-44 continued: the reviewer's answers, and the set filled without the owner pasting

The reviewer's answers to CR-44-report.md, 2026-12-06. Same branch: `cr-44-v2-day0`. Everything in CR-44 still applies, except where this file changes it.

## Before you start
- `git switch cr-44-v2-day0`, then `git pull --ff-only`. The branch must hold e369579.
- Never read `.env*`. Commit by named files, with the noreply address, and start each message with "CR-44".

## A. Answers
1. **ad-01 and ad-05 (senior PM roles):** keep both in the set, as senior contrast cases. They do not count toward the junior bar. The verdict for the owner's CV against them should honestly be low.
2. **Part E:** yes. Build it first, now: `lib/v2`, the tests and `scripts/v2/day0.ts` with `--dry`.
3. **The live run:** you are right. The owner types every real AI run. Stop after `--dry` and print the exact command for the owner. Write the results and the report from the files the run saves.

## B. Fill the set yourself, from sources that answer
Fill the 6 free numbers (v2-01, v2-03, v2-04, v2-05, v2-06, v2-08). Do not fake a browser, and do not get round a block.

**Use sources that serve job ads to programs:**
- Greenhouse's public board API: `https://boards-api.greenhouse.io/v1/boards/{board}/jobs/{id}?content=true`, or the `boards-api.eu.greenhouse.io` form. Project A's ad 8008776002 (board `projectaservicesgmbhcokg`) belongs here.
- Lever: `https://api.lever.co/v0/postings/{company}?mode=json`
- Ashby: `https://api.ashbyhq.com/posting-api/job-board/{org}`
- Personio: `https://{company}.jobs.personio.de/xml`
- The listing pages that already answered: berlinstartupjobs.com (product management and internships), freehire.me, and mindtheproduct.com/jobs.

**Choosing ads:**
- titles with intern, internship, working student, Werkstudent, Praktikum, founder's associate or founders office
- in product, product operations, product marketing, strategy or founder's office
- posted in the last 60 days where the source gives a date
- each from a different company

**The set's rules, now:**
- 12 ads: the 3 kept plus 9 new
- at least 3 in German
- at least 7 junior roles of product, working student or founder's office type
- at most one ad from a company already in the set

Record each in SOURCES.md, with the source URL, the date and how it was fetched. If you cannot reach 12 after an honest search, go on with what you have, if it is at least 10 with at least 6 junior product-type roles. Below that, stop and report.

## C. Then CR-44 parts B3, C, D and F as written
- **The pairs:** at least 8 of the 12 use the owner's test CV, and include both senior contrast ads.
- **Answer keys before any call;** the plan committed before any call.
- **Part F:**
  - run `--dry`
  - print the command for the owner
  - stop with STATUS "WAITING FOR THE OWNER'S RUN"
  - push
  - Make sure the command stops by itself before either token cap.

## D. Finish
1. Run `npm run verify`; it must be green.
2. Push.
3. Add to `docs/rounds/CR-44-report.md`:
   - the new ads
   - how each was fetched
   - the pairs
   - the key counts
   - the dry-run output (no AI)
   - the exact command for the owner
4. Print the hash.
