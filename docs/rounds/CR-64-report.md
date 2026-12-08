# CR-64 report (2026-12-08): ad blockers hid the job ad box. No AI call. Not merged.

Branch cr-64-job-box, cut from main 5a34a12.

## Decide before merging
1. **One close name is left: `job-ad`** (version 1's job section, `app/page.tsx`; its access code box is `access-code-ad`). Both only end in "-ad", so the rule allows them, and I could not test them with a real blocker. They show only with the switch off. Please try `job-ad` in the browser that hid the box, before anyone relies on going back to version 1.

## What changed
- The job ad box is `id="job-text"` (and its label's `htmlFor`); its section is `id="job"`. Nothing linked to `#ad`. No word on any page changed.
- Records: two DECISIONS lines; HANDOFF.

## Tests
- Written first, both seen red on the old page: `tests/adBlockerNames.test.ts` (AB1 hand-made sample, AB2 every `.tsx` under `app/`, naming file and line) and V2L-16 (a blocker's rules added to the page; four screens, computer and phone).
- Break checks, both red, page restored equal: `ad-text` back (AB2 and V2L-16 fail); `className="banner-note"` added (AB2 fails).
- Names the guard looked at that came close: `job-ad` only.
- The guard's limit: a name handed in from another file, or put together while the page runs (such as `access-code-ad`), is not seen.

## 4D
- **Measured:** `npm run verify` exit 0: tsc OK, lint 0 errors 0 warnings, 330 test files, 4,391 passed, 2 skipped, build OK. `npm run e2e` exit 0: 12, 258 and 64 passed.
- **Slow tests on a busy Mac:** two later `npm test` runs failed on time limits only (`closeSpelling` X5, then also a C3 test with a 5-second limit), at a load average of 17. A command of mine hid the first one's exit code, so the commits were pushed before I saw it. Once the Mac was calm `npm run verify` passed again; GitHub's `verify` and `e2e` passed on db660b4. No test was changed.
- **Cut and why:** no wording, no switch, no setting, nothing on version 1's pages (the round's rule).
- **Left for Deploy:** the reviewer's merge; then the link reads with the owner's access code, then one real check with the owner's go.

## Closing
- **Out of scope:** any wording, the switch, Vercel and OpenRouter settings, version 1's pages beyond the guard.
- **A failure that would surprise a junior engineer:** every test can pass while a visitor sees no box, because their own browser hides it by its name, and the page reports no error.
- **Did we solve the right problem?** Yes for the box that was hidden. Blockers have far more rules than our list of words, so the proof is a look at the live page in that same browser after the merge.
