# CR-68 report (2026-12-08): the five findings of the live check. No AI call, no network call. Not merged.

Branch cr-68-live-findings, cut from cr-67-sections. Merge after CR-66 and CR-67.

## Decide before merging

1. **The vague-requirement fault was not a word match.** The AI had answered "can't tell" with no CV line, and our older rule (CR-47) turned that into "missing". That rule now does so only when the requirement names something to look for. The list of what counts is short, hand-written and not measured: a skill it does not know now stays "can't tell", so a verdict can have fewer judged rows.
2. **The empty result still shows number cards with zeros.** An older test pins them and this round did not ask to remove them. Say if they should go.
3. **The warning can be wrong both ways.** A very bare ad (a list of needs and nothing else) is warned about; an article about job hunting is not. The button works either way.
4. **Some long ads will stay too long.** A section we would cut is kept if it says what you will do or asks for experience. The page then says by how many characters.
5. **A slow job site now gets two requests**, and the visitor can wait about 20 seconds. One read still counts once against the daily limit.

## What changed

- **Not a job ad:** a warning above "Check my fit".
- **No must-haves:** one plain sentence replaces "Of 0 must-have requirements…", and the empty "Requirement by requirement" box is gone.
- **Long ad from a link (over 8,000 characters):** about the company, benefits, equal-opportunity and legal text, and scam warnings are left out, and the page says which. Requirements and tasks are never cut.
- **Slow page:** tried once more, each try with the same 10 seconds and the same safety checks.
- **General requirement:** "can't tell", not "missing". "Excel" is still "missing" when the CV has none.

## How the page decides "not a job ad"

At least 15 words, and 2 points. One point for each kind of phrase found: someone is wanted; what is asked of you; what the job does; how to apply; the terms (salary, hours, part-time). One more point for a job ad's heading on its own line, such as "Requirements". English and German.

## New DRAFT words (docs/v2/DRAFT-SENTENCES.md, L21 to L25)

- "This doesn't look like a job ad. Check the text in the box before you run the check."
- "No must-have requirements were found in this text, so there is nothing to count. Check that it is the job ad, with its requirements."
- "It is {n} characters over."
- "To fit the limit, we left out: about the company, benefits, equal-opportunity and legal text, scam warnings. The requirements and tasks are kept." (names only what was left out)
- "Too general to check against your CV: it names no skill, tool, language or document."

## 4D

- **Measured:** `npm run verify` exit 0: 339 test files, 4,470 passed, 2 skipped, build OK. `npm run e2e` exit 0: 12, 258 and 112 passed. No existing test was changed; the proof gate of CR-66 still runs over the whole suite. The new tests were seen red before the code, except the three new browser tests, written after it. Break checks, each red, file restored equal: the warning removed (V2L-26 fails on all four screens); the reader allowed to cut requirements (3 tests); the second try removed (3 tests); the old rule for general requirements put back (2 tests).
- **Cut and why:** nothing from the round. Equal-opportunity text with no heading of its own is not found: the round asks for headings.
- **Left for Deploy:** a live check of the same five cases: a long Greenhouse ad, a slow Lever page, a page that is not an ad, an ad with no must-haves, a general requirement.

## Closing

- **Out of scope:** what version 2 asks the AI (including a preference read as a must-have, DECISIONS CR-68 A3); any paid call; the switch; Vercel and OpenRouter settings.
- **A failure that would surprise a junior engineer:** the link reader already had a "is this a job ad?" check, and the help page passed it, because one word such as "requirements" was enough.
- **Did we solve the right problem?** Four of the five, yes: the page now says what it cannot do. The vague-requirement fix removes one wrong "missing", but how often the new rule is right needs real results to say.
