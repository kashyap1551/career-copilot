# CR-78 report (2026-12-09): only `main` deploys on Vercel. No AI call, no network. Not merged.

Branch cr-78-deploy-main-only, cut from main (886fef8, after the reviewer merged CR-77). GitHub: left to the reviewer.

## Decide before merging

1. **The file only protects branches that contain it.** Vercel reads `vercel.json` from the commit that was pushed. A branch cut before this is merged has no such file, so it still makes a preview on its next push, until it merges or takes in main. Merge this one first.
2. **I could not test the minimatch rule** (no network): that `**` is false and `main` true leaves `main` deploying and nothing else is the reviewer's statement from Vercel's rules. The first push to a branch after the merge shows it: no preview should appear.
3. **Old manual-check files are left as they are** (see below). Say if you want a note added at the top of each.
4. **A slip, put right:** I first cut the branch from the CR-77 head, because `git switch main` was refused while my copy of NEXT.md had a local change. I renamed that local branch to `cr-78-misstart-unused` (never pushed, no branch deleted), put the round files aside, switched to main, and cut the right branch. The unused branch can be ignored.

## The file

`vercel.json` at the repo root, exactly the round's content (`$schema`, and `git.deploymentEnabled` with `"**": false` and `"main": true`). No other file of the kind existed. No build, rewrite or header setting.

## Anything that used preview links

- **Code, CI, tests:** nothing. No `VERCEL_URL`, no `VERCEL_ENV`; `.github/workflows/ci.yml` and `npm run smoke:live` use no preview address (the smoke check reads the production address only).
- **Round files of the last week:** nothing.
- **Docs that say "open the preview", left on purpose:** `docs/MANUAL-CHECK-7.3.md`, `8.1.md`, `9.1.md`, `CR17.md`, `PLAN-8.1.md`, `PLAN-9.1.md`, `docs/E2E.md` (one table row), `docs/HANDOFF-HISTORY.md`, the `STATE-*.md` files and `docs/CR-24-CHANGED-SENTENCES.md`. They are version 1's plans and records of checks that were run on the previews of old branches (`step-7.3`, `step-8.1` and so on). Rewriting them would change what happened, and `tests/manualCheck83.test.ts` M8a pins one of them. Nobody is told to open a pull request's preview in anything current.
- **Changed:** only `docs/HANDOFF.md` (one bullet: no branch has a preview now; use `npm run dev` or the live site after the merge) and `docs/DECISIONS.md` (one line).
- `docs/PLAN-ACCESS-CODE.md` mentions Vercel's "Preview" scope for the access-code variable. That is a dashboard setting, not a link; it stays.

## The test and its break check

`tests/vercelConfig.test.ts`, 2 cases, written first (red with no file: it could not open `vercel.json`): VC1 `git.deploymentEnabled["**"]` is `false` and `main` is `true`; VC2 those are the only two entries, and the file holds only `$schema` and `git`. Break check: `main` set to `false`: VC1 and VC2 red; restored, `cmp` equal, green.

## Checks

`npm run verify` exit 0: 353 files, 4,581 passed, 2 skipped; build OK. `npm run e2e` not run: `vercel.json` is read by Vercel, not by the app or the browser tests.

## Closing

- **Out of scope:** the dashboard's own settings (the Ignored Build Step, the number of deployments, the project's Git settings); main's own deployment count; changing the old manual-check files.
- **A failure that would surprise a junior engineer:** a branch that was cut before this merge keeps deploying previews and keeps eating the limit; the file does nothing for it. And a Vercel project setting "Ignored Build Step" in the dashboard could still override or double this.
- **Right problem?** Yes. The cause of the stopped deployments is the number of deployments, and the file removes the biggest source (every branch push) without taking GitHub's checks away. The cost: no clickable preview for a pull request any more, so a visual check needs `npm run dev` or waits for the merge.
