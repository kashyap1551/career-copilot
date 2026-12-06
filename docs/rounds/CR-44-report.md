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
