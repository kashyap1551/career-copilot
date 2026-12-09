# CR-74 findings (2026-12-09): the click-path audit, the silent-failure hunt, the polish check

Every CV, ad and word in the tests is invented. Fixed means: fixed in CR-74, with the test named.

## Click-path audit: home page to the first real result (docs/qa-kit/click-path-audit.md)

State map of `app/v2/V2Live.tsx`, by action: `goTo(n)` sets the step; `leaveResult(n)` sets no report, no ad text, the step; `check()` sets checking, error (none), report, step 2; `readTheLink()` sets link loading, error, link note, ad text; `onTick` sets the tick; the delete sets no report and step 1. Reads before the fix: `leaveResult` did not reset the link note, the error or the tick message.

```text
CLICK-PATH-1 [HIGH] fixed, test CP-1
  Touchpoint: "Check my fit" (step 2) in app/v2/V2Live.tsx
  Pattern: 7, out of view
  Trace: 1. click, the button is at the bottom of the screen. 2. the answer is refused (daily limit). 3. the message is drawn under the button row, below the screen; focus goes back to the button without scrolling.
  Expected: the refusal in view. Actual: below the fold, nothing visible happens.
  Fix: the answer area is brought into view (nearest) after every check and every link read.

CLICK-PATH-2 [HIGH] fixed, test CP-2: the same for being asked for the access code (the box and its message).

CLICK-PATH-3 [HIGH] fixed, test CP-3
  Touchpoint: "Read this link"
  Pattern: 7, out of view
  Trace: a link that cannot be read puts its sentence at the very bottom of the card, below the privacy note, the tick and the "Check my fit" row; focus goes to the ad box.
  Fix: as CLICK-PATH-1.

CLICK-PATH-4 [HIGH] fixed, test CP-4
  Touchpoint: "Read this link" (answer arriving late)
  Pattern: 2, async race
  Trace: link asked; the visitor pastes the ad text themselves; the link's answer arrives and writes its text over theirs.
  Fix: the answer is dropped when the ad box no longer holds what was asked.

CLICK-PATH-5 [HIGH] fixed, test CP-6
  Touchpoint: "Next: the job ad" (and "Back", "New check": the same code)
  Pattern: 7 and 8, out of view and a jump
  Trace: with a CV of 60 lines the first step ends far down the page; the second step is drawn, the page keeps its scroll position, and the heading "The job ad" is above the screen.
  Fix: a new step starts where it can be read: the CV box for the first step, the top of the page for the others.

CLICK-PATH-6 [MEDIUM] fixed, test CP-5
  Touchpoint: "Check another ad"
  Pattern: 6, a state the click does not reset
  Trace: a link was read ("This is the text we read from the link..."), the check made; "Check another ad" empties the ad box but the note stays beside it.
  Fix: the note, the error and the tick message are cleared with the box.

CLICK-PATH-7 [MEDIUM] not fixed
  Touchpoint: "Check my fit", then "Back" while it works
  Pattern: 2, async race
  Trace: the visitor goes back and edits the CV while the check runs; the answer arrives and the result of the earlier CV and ad is shown.
  Why not: it is the answer they asked for, and the page says what it checked; a better rule (drop it, or say it is for the earlier text) is a product decision.

CLICK-PATH-8 [LOW] not fixed
  Touchpoint: "Check my fit" in the hero and at the foot of the page
  Pattern: 4, the label promises more than it does
  Trace: it takes the visitor to the CV box; the check itself is the button of the second step. Approved design (CR-65 to CR-67).
```

The rest of the main flow passed: the file chooser, "Choose file", the tick, "Back", "New check" (it now lands on the CV box), "Check another ad", the menu on a phone, "Privacy" (new tab), "Delete everything" and its confirmation.

## Silent-failure hunt (docs/qa-kit/silent-failure-hunter.md, read-only)

Read: `app/api/**/route.ts` (8), `lib/v2/live/*.ts`, `lib/v2/callModel.ts`, `lib/joblink/handler.ts`, `readLink.ts`, `guardedGet.ts`, `app/useSaved.ts`, `lib/saved/*.ts`, and every `catch` and `.catch` in `app/` and `lib/`. I ran it myself, inline (no sub-agent).

```text
SILENT-1 [HIGH] fixed, tests SF1 to SF5
  Where: lib/v2/live/handler.ts (the catch), lib/v2/live/errors.ts
  What happens: every failure with no status (the AI service not reached, a timeout, a mistake in our own code) was logged as "the answer was not in the expected shape".
  What the visitor sees: "The AI answered, but not in the expected shape." whatever had gone wrong.
  Fix: three causes told apart. Not reached: 502 and its own words (L40). A mistake in the app: 500 and its own words (L41), the log names the kind of error and the file, never its message. A wrong shape: as before.

SILENT-2 [HIGH] fixed, tests SL1 to SL4
  Where: app/useSaved.ts
  What happens: a list of saved ads that could not be read became an empty list.
  What the visitor sees: the applications board says there are no saved ads, about ads that may be there.
  Fix: a failed list read is "not available", with the page's existing sentence.

SILENT-3 [MEDIUM] fixed, test SF7
  Where: lib/v2/live/pipeline.ts, the call helper
  What happens: the answer's shape was left to the package; one that got past it would be read by code that trusts it, and fail later as a mistake of ours.
  Fix: the check validates each answer itself.

SILENT-4 [LOW] not fixed: app/v2/V2Live.tsx, a 200 answer with no report says "Could not reach the server".
SILENT-5 [LOW] not fixed: lib/joblink/handler.ts has no catch around the read; an unexpected error is the platform's 500 and the page says "The server returned an error (500)."
SILENT-6 [LOW] not fixed: the page's request has no timeout of its own; the server stops at 240 seconds and the visitor then reads the 504 sentence.
SILENT-7 [LOW] not fixed, by design: the daily cap counts in the memory of each server instance (documented in dailyCap.ts, a brake, not a meter).
```

Count: 0 critical, 2 high, 1 medium (all fixed), 4 low (listed).

## Polish check (docs/qa-kit/ui-polish-check.md)

| Check | File and property | Before | After |
|---|---|---|---|
| Hit areas | app/globals.css `.segmented button` | 36 px high | 40 by 40 px at least |
| Hit areas | app/privacy/v2/page.tsx, two links | 38 px high | 42 px (`py-2.5`) |
| Hit areas | app/v2/V2Live.tsx, the privacy link of step 2 | 22 px high | 42 px (`py-2.5`, inline-block) |
| `transition: all` | the style sheet and every file of app/ | none | none; tests/polish.test.ts fails on it, on `transition-property: all`, `will-change: all` and `transition-all` |
| Numbers | app/globals.css `.fit-ring span`, `.demo-row .small`, `.btn`; the "What will be sent" line | only `.figure` | all of these `tabular-nums` |
| Headings | app/globals.css `.title`, `.section-title`, `.demo-title` | the two hero titles balanced | these balanced too |
| Press states | `.demo-row`, `.topbar-link`, `.icon-button`, `.side-item`, the theme buttons | only `.btn` | a small scale under the finger (not for reduced motion) |
| Focus | every control of six pages | not tested | tested: Tab shows a ring on each (SW-focus), nothing to change |
| Motion | the 150 ms fades | tested in CR-66 and CR-73 | unchanged |
| Nested corners, image edges | | not looked at again | no pictures in the pages; corners not re-measured |

## Dead clicks (the sweep, e2e/sweep.e2e.ts)

Found before any fix, on both screen sizes (11 clicks, 4 controls): the theme button that is already the chosen one (6), "Privacy" on the privacy page (2), "Applications" on the applications page (1), the board filter "All" already chosen (2). All four fixed: what is chosen no longer looks clickable and the sweep skips it with its reason; the link to the page you are on is not a link. Hit areas under 40 by 40 px before: 6 controls (the three theme buttons, two links of the privacy page, one link of step 2); after: none.
