# CR-66 report (2026-12-08): every "met" shows its proof, and the new direction is built. No AI call. Not merged.

Branch cr-66-depth, cut from main 2e1353e (pull request #19 merged).

## Decide before merging
1. **"Try the demo" is now the second button at the top of `/`**, as the round asks. The demo still shows version 1, and says so.
2. **A new limit of the condition rule:** if the AI reads "remote within a country" as remote with no place, the requirement is listed as a condition and not counted. It can no longer become a false "met".
3. **The theme changes at once** and cards lift in 150ms (the recipe says 0.3s and 0.25s): older browser tests allow nothing slower than 150ms, and I kept them.
4. **Changed during the round, not by me, and left uncommitted:** `docs/design/new-direction/DEPTH.md` (16:07) and the new `docs/design/own-look/` (16:21). The committed recipe is the first version.
5. **Old expectations changed:** the logistics test L1a; version 2's first screen (`home-on.txt`); stored words 60 and 62; one more link in the data-flow guard.

## What changed
- A "met" or "partly" with no real CV line is now "Couldn't confirm". A condition that asks nothing ("Remote, from anywhere") is listed apart and is in no count.
- The top of `/`: a dark band with glow, two ribbons, a glass navigation, the headline in a gradient and two buttons, fading into the steps. One load sequence; all motion stops for visitors who ask for less.
- Steps and result: glass top bar and sidebar, the fit card in the accent gradient, layered cards, rows with a status rail, in light and dark. Version 1's pages take the new canvas, cards and shadows only.

## The paths to "met" or "partly", and their proof
| Path | Proof it shows |
|---|---|
| v2: the AI's answer, checked by code | CV lines that exist and hold its quote |
| v2: code's logistics rule (place, hours, start, contract, permit, licence) | the CV line the fact was read from. **Before: the line was never checked, so it could be missing or not exist** |
| v2: remote with no place | **before: nothing.** Now a condition, not counted |
| v2: language, quality and "can't tell" rules | never make "met" or "partly" |
| v1: skill match, same name, AI check, sentences | a CV line, or the line of the visitor's own typed list |
| v1: the engine's view of the AI check | a CV line; a "partly" with none was accepted there (the page stopped it). Now refused |

Version 2 takes no setting from the visitor, so no "your setting" sentence was needed.

**Before and after** (invented stand-ins): the main result is unchanged (4 must-haves, 2 met, 1 partly, 1 missing). With one remote-anywhere must-have: 5 and 3 met, now 4 and 2 met. With hours read with no line: 2 met, now 1 met and 1 not judged. Over 1,008 logistics shapes: 810 met or partly of which 542 showed no line, now 268 and 0. No other test result changed.

## New DRAFT words (docs/v2/DRAFT-SENTENCES.md, L15 and L16)
- "Conditions of the job"
- "These ask nothing of you, so they are not counted."

## Chosen to differ from the pictures
- The fit card is darker and the app's glass less see-through, so text stays readable. The band's grey text is slightly brighter.
- No product picture, "Version 2" pill, header button or "How it works"; the navigation keeps its own links. The top bar of a result shows the job, not "Checks /".
- The ribbons are kept away from the words; on a phone they hardly show.

## Website sections I would add (not built)
- **Not "Three steps":** the real three steps are already on the page.
- **"Proof, not a score"**, below the tool: one example row, marked as an example. Then **"Your CV stays yours"**, using only privacy sentences already approved. Then the last "Check my fit", before the footer. All three need your words.

## 4D
- **Measured:** `npm run verify` exit 0: 335 test files, 4,428 passed, 2 skipped, build OK. `npm run e2e` exit 0: 12, 258 and 80 passed. Break checks, each red, files restored equal: the proof gate removed (7 tests fail); the reduced-motion rule removed (V2L-19 fails 4 times); the band's grey text lightened (contrast 4.14, needs 4.5). Pictures in `screenshots/cr-66/`, on this computer only.
- **Cut and why:** the new website sections and the product picture (the round); the slow theme fade (older tests).
- **Left for Deploy:** the owner's look on the live site, phone and computer.

## Closing
- **Out of scope:** what version 2 asks the AI; the switch; Vercel and OpenRouter settings.
- **A failure that would surprise a junior engineer:** the stylesheet had the blur in both spellings, and the build kept only Safari's, so Chrome and Firefox would have shown no blur at all. Counting blur layers in a real browser found it.
- **Did we solve the right problem?** The false "met" is closed, and a test over the whole suite guards it. Whether the look is right is for the owner's eyes.
