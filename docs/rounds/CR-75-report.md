# CR-75 report (2026-12-09): a misspelled skill in the CV still counts, and the visitor is told. No AI call. Not merged.

Branch cr-75-typos, cut from cr-74-qa-kit (after merging origin/main). GitHub: left to the reviewer.

## Decide before merging

1. **The log line gets a short ending when the tolerant match fires:** ", typo matches: tool 1" (kind and count, no text). The /privacy sentence V2_P7B says the line holds "the number of steps, the tokens and an estimated cost, or what went wrong". The count is not on that list. I did not touch `lib/privacy/*`: your call whether to widen the sentence or drop the count.
2. **A one-word quote may differ in its one word** ("Pyhton" for "Python"), as the round's own accepted case needs. With more words, at most half (rounded down, at least one) may differ.
3. **"At least 3 words or one word of 6 letters" is read on the whole quote**, all ellipsis parts together.
4. **One existing test edited, because it forced it:** `tests/wordsToApprove.test.ts` (A2 needs an example for each new sentence made from a number or a name): two lines added, nothing changed. No expectation moved.
5. **The two new sentences are DRAFT** (L42, L43, in docs/WORDS-TO-APPROVE.md and docs/v2/DRAFT-SENTENCES.md). L43 has a singular form too ("1 possible typo in your CV.").

## What changed

- `lib/v2/quoteInText.ts`: new `quoteNearText(quote, line)`. Used only when the word-for-word check fails. It returns the CV line's own words, or nothing.
- `lib/v2/check.ts`: on a miss, tries `quoteNearText` on each cited line; the zero-tolerance check then runs on the CV's own words. A result gets a `typo` field only then (otherwise the result is exactly as before).
- `lib/v2/cantTellRule.ts`, `lib/v2/live/pipeline.ts`: carry the field to the row (met or partly, no code rule); the report counts by kind.
- `app/v2/LiveRowView.tsx`: the note (L42). `app/v2/ResultView.tsx`: the count under the list (L43).
- `lib/v2/live/handler.ts`: the log ending. No CV text.
- `lib/v2/demo/results.ts`: the demo's gate also refuses any row with a typo, so the prepared results stay word for word.

## Cases (made-up lines; hand-worked before the code)

| Quote → line | Result |
|---|---|
| Mircosoft Excel → Microsoft Excel; Pyhton → Python; managment → management; two ellipsis parts, one typo | accepted, CV's words returned |
| Excel and SQL → "Exel and SQL" (in a pipeline run) | met, note shown, counted |
| Java → JavaScript; C# → C++; 2018 → 2019; Excel → Exce | refused (too different or too short) |
| Microsoft Word → Microsoft Excel; reordered; a word added or dropped; SQL → SQLite | refused |
| two edits in a 7-letter word; first letter changed; two short words | refused |
| a typo in a line that is not cited | refused (as before) |
| a prepared demo quote with one letter wrong | stops the build |

29 unit cases (tests/v2/quoteNearText.test.ts), 8 on the checked result (tests/v2/typoCheck.test.ts), 7 on the pipeline, log, row and count (tests/v2live/typoPipeline.test.ts), 2 on the demo gate (tests/demoTypoGate.test.ts), 1 browser test in 4 projects (V2L-42).

## Break checks (each seen red, restored, `cmp` equal)

1. Distance 2 allowed on short words: QN19 red.
2. The AI's quote shown instead of the CV's words: 5 tests red (TC1, TC2, TC7, TC8, TP1).
3. First-letter rule dropped: QN20 and QN21 red.
One more, found on the way: the demo-gate test DT1 was red before the demo gate refused typo rows, green after.

## New DRAFT words, word for word

- **L42**, on a row: Your CV spells this “Mircosoft Excel”. Check the spelling before you send it. (the quoted words are the CV's own)
- **L43**, under the list: 2 possible typos in your CV. (one: 1 possible typo in your CV.)

## 4D

- **Measured:** the stored invented test rows (every earlier test) that moved from "Couldn't confirm" to met or partly: **0**; no earlier expectation changed (`npm run verify`: 349 files, 4,561 passed, 2 skipped; `npm run e2e`: 12, 258, 233 passed, exit 0). New rows that moved: 3 on purpose (typoCheck TC1, TC2; pipeline R1).
- **Cut and why:** no typo hint for rows that code decides (language, hours, qualities): the AI's quote is not used there. No "did you mean" guess of the right spelling: we only show what the CV says. Nothing about typos in the demo.
- **Left for Deploy:** one paid check with a CV that holds a planted typo (for example "Exel"), to see the note on the real site. On the owner's go only; I made no AI call.

## Closing

- **Out of scope:** typos in the AD's words, in a name, or in a number; a CV read wrongly from a PDF in other ways (broken letters); the counted-by-kind log in the dashboard.
- **A failure that would surprise a junior engineer:** the quote is forgiven only after it is replaced. If someone shows the AI's quote instead (break 2), the check still passes, but the page then shows words the CV does not contain; five tests guard it.
- **The right problem?** Yes for the owner's case: the visitor was losing a real match and never learned why. The note turns a silent loss into something they can fix. Risk to watch: a word that is a real, different word one letter away ("form"/"from" is refused only because a lone word under 6 letters is too short a quote; "manager"/"managed" would pass). That is the cost of forgiving typos; the note shows the CV's own words, so nothing is invented.
