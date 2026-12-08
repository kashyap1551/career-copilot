# CR-67b: GitHub's browser tests failed on CR-66 (Linux fonts)

Written by the reviewer, 2026-12-08. A short fix, on the CR-67 branch.

**Before you start**
- Run `git switch cr-67-sections && git pull --ff-only`.
- **No AI call and no network call.** No package installed. Never read `.env*`.
- Commit by named files, with messages starting "CR-67b". Push.

**Done when:**
- Both e2e jobs on GitHub pass for `cr-67-sections`, with no test made looser.
- A section "CR-67b" is added to `docs/rounds/CR-67-report.md`.

## What failed

Pull request #20 (CR-66), job `CI / e2e (push)`, run 48099152744:

- **Failing test:** V2L-2 failed on `desktop` and `desktop-dark`, at `e2e/support.ts:159` (`halfEmptyText`). The message was "text that does not fill its box in 62-v2live-report".
- **The text:** `"83%: Your CV gives a lower level than the ad "`.
- **Why:** on the runner's Linux fonts, that reason line wraps differently and leaves its box only 83% full. On your Mac it passes.

## The fix (test first)

1. **A test that does not depend on fonts, first.**
   - It checks every reason line, at the narrowest and the widest width the result uses.
   - With a font a little wider than the Mac's, for example a forced `letter-spacing` or a fallback font in the test, it reproduces the failure on your Mac.
   - See it fail before the fix.
2. **Fix the layout, not the test.** For example, a reason box that takes its text's width, or `text-wrap: pretty`. Choose one and say why.
3. Check the other new boxes from CR-66 and CR-67 the same way.

## Checks

- **Break check** (seen red, then restored): undo the fix. The new test fails on your Mac.
- `npm run verify` and `npm run e2e` exit 0.
- Push, then wait until both e2e jobs on GitHub pass for `cr-67-sections`.

## Report

- Add a section "CR-67b" to the end of `docs/rounds/CR-67-report.md`:
  - what failed, and the fix you chose
  - the test, before and after
  - **the 4D lines:** Measured; Cut and why; Left for Deploy
  - **closing:** a failure that would surprise a junior engineer
- Then go on to `docs/rounds/NEXT.md` as before.
