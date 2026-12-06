# CR-41 report: drafts for the owner stay off GitHub (2026-12-06)

Branch cr-41-private-drafts, cut from main 4d2be05 (holds f27995a). Not merged. No AI call. No page a visitor sees was changed.

## Gates
- `npm run verify` green: tsc OK; lint 0 errors, 0 warnings; tests: 249 files, 3,390 passed, 2 skipped (3,387 before: BL8, BL9 and BL10 are new); build OK.
- `npm run e2e` green: 234 passed, and 12 on the demo fixture build.
- On GitHub the file in `private/` is absent, so BL6 is skipped there (checked by hiding the file here: nothing red, one more test skipped).
- Break checks, each applied once, turned only the expected test red, and each file was restored equal: BL6 (the country back in the private copy), BL7 (the README link back), BL8 (a file back in `docs/`), BL9 (the `.gitignore` line gone), BL10 (the CLAUDE.md phrase gone).

## Every changed sentence outside private/
1. `.gitignore`, a comment and a line: "# documents waiting for the owner's approval: never on GitHub until he approves them (CR-41)" and `/private/`.
2. `CLAUDE.md`, a new rule: "A document written for the owner to approve (a business case, a plan, or any text marked 'DRAFT for the owner') lives in `private/`, which git ignores, until the owner approves it in chat. Only a later round may move it into `docs/` and commit it. Round files and round reports stay in `docs/rounds/` as before, and never quote a document from `private/`."
3. `README.md`: "and [the business case](docs/BUSINESS-CASE.md) sets out who might buy it" became "and a business case, kept private until the owner approves it, sets out who might buy it".
4. `docs/CASE-STUDY.md`, "The business side": "and [the business case](BUSINESS-CASE.md) works out" became "and a business case, kept private until the owner approves it, works out".
5. `docs/DECISIONS.md`, one new dated line, in the owner's words of the round (the business case moved to private/, the two mentions of a country removed at his request, older copies stay in the git history and in pull request #12, the access code closed).
6. `docs/HANDOFF.md`: the date line and "What is live" (main is now 4d2be05); a new CR-41 section; "CR-39 and CR-40" says merged by the reviewer on 2026-12-06 (pull request #13); "The business layer" and "Wording" say the business case is in private/ and keeps its draft line; open step 1 is "The access code: the owner does this himself (his words in chat, 2026-12-06); closed here."; "Read first" item 3 names private/BUSINESS-CASE.md on the owner's computer only; the gates line.
7. Tests (`tests/businessLayer.test.ts`): BL3 no longer lists the moved file; BL6 reads the private copy, is skipped when it is absent, and checks that it names no country; BL7 checks that the README mentions a business case without a link to the moved file; new BL8, BL9, BL10 as the round lists them. The titles of BL6 and BL7 were changed to say so.

## Also
- `docs/BUSINESS-CASE.md` was removed with `git rm`; `private/BUSINESS-CASE.md` is ignored by git (`git check-ignore` prints the path, and `git status` does not list `private/`).
- The two changes in the private copy were the only ones; its draft line is kept.
- Left as records, as the round says: older lines of DECISIONS.md, the PLAN-*.md files and CR-36-CHANGED-SENTENCES.md still name the old path.
- The business case is not quoted in this report.
