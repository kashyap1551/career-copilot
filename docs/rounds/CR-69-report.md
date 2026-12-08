# CR-69 report (2026-12-08): CR-67's answers, Safari and Firefox engines, keyboard and screen readers. No AI call. Not merged.

Branch cr-69-browsers, cut from cr-68-live-findings. Merge in order: CR-66 with CR-67, then CR-68, then this.

## Decide before merging

1. **Text typed before the page has loaded is wiped.** On a slow connection, a CV pasted in the first seconds disappears when the page takes over. The same in the Chrome and Safari engines, and older than this round. Not fixed: the round did not ask. It is small, if you want it next.
2. **The privacy card is now long:** three sentences and a link. The words are all approved.
3. **The focus now moves by itself:** to the new step's heading, to the result's headline, to the ad box after a link is read, to "Cancel" on the delete question. With a mouse nothing visible changes.
4. **Changed expectations in existing tests**, because the page gained words: `sections.test.ts` S9, `home-on.txt`, the stored words of the first screen and the result, and one link line in the privacy inventory.
5. **GitHub now runs three jobs**, not two.

## What each engine showed

- **Safari's engine (WebKit):** `/`, the steps to a result, `/privacy` and `/demo` pass on a computer and a phone size. No difference from Chrome in layout or errors.
- **Firefox:** the same pages pass, on GitHub only (it is not installed on this Mac).
- On GitHub's first run one WebKit phone test needed a second try: the test typed before the page had loaded (point 1). The test now waits, and ran 5 times in a row here.

## What was fixed

- After "Next", "Back", "New check", a read link, a failed check and the delete question, the keyboard focus was dropped to the top of the page.
- A screen reader was not told the result had arrived. It now hears, for example, "You meet 2 of 4 must-have requirements. Long shot."
- The top bar was not marked as the page's banner, and `/privacy` had two navigation areas with no names. Its two links at the foot are now plain links.
- "Your CV stays yours" has the approved P2 sentence and a link to `/privacy`. `own-look/DESIGN.md` has the new line.

## Listed, not changed

- In the phone's menu, Tab can reach the browser's own bar, as with any standard dialog; it never reaches the page behind.
- Safari's engine was not tested with the keyboard: on a Mac, Safari skips links with Tab unless a setting is on.

## New DRAFT words

None.

## 4D

- **Measured:** `npm run verify` exit 0: 339 test files, 4,471 passed, 2 skipped, build OK. `npm run e2e` exit 0: 12, 258 and 128 passed. GitHub: verify, e2e and engines (12 tests) green. Every page passes the accessibility scan, with one `h1`, one main area and one footer. Break checks, each red, file restored equal: no focus ring (the keyboard test, all four screens); a second `h1` (2 tests); P2 taken out (2 tests).
- **Cut and why:** nothing from the round.
- **Left for Deploy:** a real iPhone, and VoiceOver.

## Closing

- **Out of scope:** what version 2 asks the AI; any paid call; the switch; Vercel and OpenRouter settings.
- **A failure that would surprise a junior engineer:** the focus-ring break first turned nothing red. The test was fine: this Mac's build cache kept serving the old style sheet, even after the file was put back. Clearing `.next` fixed it; every gate was run again from clean. GitHub builds from nothing.
- **Did we solve the right problem?** The flow now works without a mouse, and the tests hold it. Whether it is pleasant with VoiceOver, only a person can say.
