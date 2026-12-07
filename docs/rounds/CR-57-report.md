# CR-57 report (2026-12-07): close for the day. No AI call.

Branch cr-44-v2-day0, not merged.

## What changed
- **DECISIONS:** five dated lines, the reviewer's answers to CR-56's questions: (1) /privacy and the link reader wait for the go-live round and are a merge blocker, with c549003 recorded as an accepted exception; (2) the two adapters skip robots.txt but keep the guard and the refused list; (3) the other sites' terms are not read, and the refusals are a choice of caution; (4) the test-file edits outside the list are accepted; (5) Lever's title field `text` is open, checked on the first real Lever link.
- **HANDOFF:** heading is now "state on 2026-12-07, CR-57"; a "Start here" block (7 lines) sits right under it: what is live, what is on the branch, the next three steps, the merge blockers, the go-live checks, nothing to install. Nothing else in HANDOFF changed.
- No page, code or test changed.

## Check
`npm run verify` exit 0: tsc OK, lint 0 errors 0 warnings, 317 test files, 4,264 passed, 2 skipped, build OK. `npm run e2e` not run (no page changed).

## AI calls: none

## git status at the end
Only git-ignored files remain (see the final line of the chat report).
