# CR-44 report: STOPPED at part B (the set has 6 ads, the round needs 10)

Branch cr-44-v2-day0, cut from main fe6a3e3 (pull request #15 is in it). No AI call. Not merged.

## Why it stopped
The round says: fewer than 10 usable ads, stop, and the owner pastes the missing texts.
- Kept from disk: ad-01, ad-05, ad-08 (3).
- Fetched and saved (not committed): v2-02 (Bertelsmann, German), v2-07 (Databricks), v2-09 (FORTEA, German) (3).
- Could not be used (6 links):
  - v2-01, v2-04, v2-08 (stepstone.de): the site closes the connection on every try, also over HTTP/1.1. I did not change the user agent to look like a browser.
  - v2-03 (jobs.sap.com): 403, a browser check page.
  - v2-05 (cloover, personio): 404.
  - v2-06 (greenhouse): returned the company's list of openings, not the ad.
- That makes 6 ads. At least 10 are needed. German: 2 of the 6 (the bar is 2). PM, working student or founder's office type: 5 of the 6 only if ad-01 and ad-05 (senior PM roles) are counted; they are not working student roles, so say if they should count.

## The owner needs to paste at least 4 ad texts
Save each as fixtures/real-ads/v2-01.txt, v2-03.txt, v2-04.txt, v2-05.txt, v2-06.txt or v2-08.txt (these numbers are free), without recruiter names, emails and phone numbers. Best are the stepstone ones (Quantum Systems, Brainlab, baupal) and SAP, since they are working student, intern and founder's office roles.

## Done
- A (records): DECISIONS line; README and the case study now say "kept private by the owner's choice"; CLAUDE.md names scripts/v2/day0.ts in the retry exception.
- Plan, CR-43 note and CR-44 committed first (ed0fe14).
- .gitignore: /fixtures/private-cvs/ and /local-data/.
- The owner's test CV extracted with the app's own reader into fixtures/private-cvs/owner-test.txt (55 lines; not committed). Written to that ignored file as the round asks; it is real CV text, so it must never be committed.
- fixtures/real-ads/SOURCES.md: three rows and a note on the six that failed.
- verify green: tsc OK, lint 0 and 0, 3,395 tests passed, 2 skipped, build OK. e2e not run (no page changed).

## Not done (waiting for the set)
Part B pairs, C keys, D plan, E code, F run, G finish. Parts C and D depend on the final set of ads. Part E (lib/v2 pure functions, tests, scripts/v2/day0.ts) does not, and can start on the owner's go.

## Another thing the reviewer should know
The round has me run scripts/v2/day0.ts live (F.2). The project rules say a real AI call is typed by the owner, never by me. So when the code is built I will stop after `--dry` and give the owner the command to type; I will then write the results file and the report from the files it saves. Say if that is not what you want.

## Changed sentences
- README.md and docs/CASE-STUDY.md: "kept private until the owner approves it" is now "kept private by the owner's choice" (approved by the reviewer in CR-44).
- CLAUDE.md retry rule: "No further retry is added." is now "`scripts/v2/day0.ts` may also wait once after a 429 that names a wait, as `eval:pack` does (CR-44). Nothing else retries."
- docs/DECISIONS.md: one new dated line. fixtures/real-ads/SOURCES.md: three rows and one note.

## Questions for the reviewer
1. Should ad-01 and ad-05 (senior PM, US and India) count as "product" type for the bar of 5? Is a set of 10 with them in it still what you want for working student PM CVs?
2. Part E can start now; do you want it before the ads are pasted?
3. The live run: owner types it (my rule). OK?

---

# CR-44b: the set is complete, the run is ready

**STATUS: WAITING FOR THE OWNER'S RUN.** No AI call was made by me. Branch cr-44-v2-day0.

## The set (12 ads, 3 CVs, 12 pairs)
- Kept: ad-01 and ad-05 as senior contrast cases (they do not count toward the junior bar), ad-08 (sales).
- Nine new ads, v2-01 to v2-09, one company each. 5 of the 12 are German; 7 are junior product-type (v2-01, 02, 03, 04, 07, 08, 09). Each row is in fixtures/real-ads/SOURCES.md.
- How they were fetched: v2-01, 03, 05, 06 from the companies' public Greenhouse board API; v2-04, 08, 09 from berlinstartupjobs; v2-02 and 07 from freehire and mindtheproduct (the job data a page publishes for programs). No browser faking, nothing around a block. In v2-04 I removed an email and replaced five colleague names with job titles.
- Sources that could not be used (not worked around): stepstone (closes the connection), SAP (403), cloover (404), Project A's named ad (closed; I used their current founders-associate ad).
- Date rule: only v2-01 (20 Nov), v2-03 (27 Nov), v2-05 (1 Dec) and v2-06 (19 Nov) carry a posting date from their source (the note in SOURCES.md); the berlinstartupjobs ads and v2-02 and v2-07 give none, so the 60-day rule is unchecked for them. The date column in the table is the fetch date.
- CVs: the owner's (git-ignored), the demo analyst, and a new invented developer CV (fixtures/known-cases/sam-example-cv.txt).
- Pairs: P01 to P12; 8 use the owner's CV, including both senior ads (list in docs/v2/DAY0-PLAN.md).

## The answer keys (written by me, an AI, not a person)
- 12 ad keys: 101 must-haves, 11 nice-to-haves, 66 tasks. 12 pair keys: 177 rows: 34 met, 60 partly, 54 missing, 29 can't tell. All checked by code against the ads and CVs (quotes found, cited lines exist). Not in git.
- Key verdicts: 9 Long shot, 1 Stretch (P03), 1 Good (P07), 1 Strong (P12). Reviewer: please read three keys; this skew means "same level" is easy to meet by always saying Long shot.
- P12 (developer x v2-08) is Strong only because 7 qualities are "can't tell" and just 3 must-haves are judged. That looks like a weakness of the V2-PRD 4.4 rule.

## Built
lib/v2 (logical lines, quote check, verdict, schemas, prompts, checks, key format, scoring, budget, model call), scripts/v2 (prepare, report, main, day0.ts), docs/v2/DAY0-PLAN.md (committed before any call). Decision in code: an ad with no judged must-have gives "Not enough to judge", also when the ad has no must-haves.
- The command stops by itself before a call whose worst case would pass 320,000 in all or 170,000 for one model; saved answers are reused on a rerun; after a 429 with a wait it waits once and tries that call once more; nothing else retries.
- Tests: 9 files for v2 (the run itself is tested with a stand-in model, 9 cases). Break checks on the run logic: no token-cap check turned D7 red, an unlimited retry turned D8 red, an unchecked hash turned D2 red; each file restored and compared equal.
- verify green: tsc OK; lint 0 errors, 0 warnings; 260 files, 3,460 tests passed, 2 skipped; build OK. e2e not run (no page changed).

## Dry run (no AI call, no settings file read)
`npx tsx scripts/v2/day0.ts --dry` printed the set (12 ads, 3 CVs, 12 pairs), the table of ads with must/nice/task counts, the pair list, the budget and: instructions hash **fddb66ae19**. It saved the blind mapping to local-data/v2-day0/blind.json and did not print it.

## The owner's command (type it in the project folder)
```
V2_DAY0_GO=yes EXPECT_INSTRUCTIONS_HASH=fddb66ae19 npm run v2:day0
```
It makes 54 calls (27 per model). At 8,000 tokens a minute expect it to run about half an hour; it needs GROQ_API_KEY in .env.local (it loads the file itself; I did not read it). It writes docs/v2/DAY0-RESULTS.md with the models as A and B only. I do not read blind.json until that file is committed.

## Things to know
- One rule slip: I used `sed -i` once on a scratch copy of a helper script (not a repo file) to change a path; the rule says Python or the Edit tool. Nothing in the repo was changed that way.
- Known limit of the logical lines: "GitHub / Actions." and "Claude / Code" in the owner's CV still stay split.

## Changed sentences
None in the app. New in docs: docs/v2/DAY0-PLAN.md; SOURCES.md rows v2-01 to v2-09 and its fetch note.
