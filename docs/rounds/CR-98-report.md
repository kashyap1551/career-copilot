# CR-98 report: every page checked (2026-12-15)

No paid call. No merge. Switches stay off.

## What was done

- A new scan, `npm run e2e:a11y`, opens every page with each of six switch settings (all off; version 2; plus the Market view; plus interview prep; version 2 with the CV file check; all on), on a computer and a phone, light and dark.
- It also reaches the states a visitor makes: the job ad step, the refusal without the tick, the result, the Market view with advice, interview questions and an open note, the question before clearing, and the CV file check with a good file and a bad one.
- It fails on any finding rated critical, serious or moderate. All /api calls are answered by the test with invented data.

## Found (all moderate, nothing critical or serious)

| Where | Finding | Fix |
|---|---|---|
| The "not found" page (also every switched-off page) | No main part for a screen reader to jump to | A page of our own, app/not-found.tsx, with the same words |
| Market view and its example: the advice | Heading jumped from level 2 to level 4 | Level 3 |
| Interview prep example page | Heading jumped from level 1 to level 4 | Level 2 there; level 4 stays inside the Market view |

After the fixes all six settings are clean.

## To know

- The "not found" page now follows the Light/Dark choice and stands under the top bar like other pages. "404" is above the sentence instead of beside it. No word changed.
- The scan is not part of the check on GitHub; run it by hand with `npm run e2e:a11y` (about 10 minutes).
- A scan finds only what a program can find. Nobody has tried the pages with a screen reader in this round.
