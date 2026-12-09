# Words to approve

Every sentence a visitor can see that is still DRAFT, and new words of the repository's documents. To approve one, say its number; to change one, say its number and the new words. All other sentences of version 2 are approved ([v2/GO-LIVE-WORDING.md](v2/GO-LIVE-WORDING.md), [v2/DRAFT-SENTENCES.md](v2/DRAFT-SENTENCES.md)).

`{n}` and `{m}` stand for numbers. A test (`tests/wordsToApprove.test.ts`) fails if a sentence of version 2 is neither approved on record nor listed here.

| No | Words, exactly | Where it shows |
|---|---|---|
| L29 | Ten job ads, already checked | `/demo`, its heading |
| L30 | These results were prepared in advance and are part of this page. No AI is used here. Code checked every proof line and counted each verdict. | `/demo`, under the heading |
| L31 | How to use the demo | read aloud only: the name of the three steps |
| L32 | Pick a job ad. | `/demo`, the three steps |
| L32 | See where you stand. | `/demo`, the three steps |
| L32 | Read the proof under each requirement. | `/demo`, the three steps |
| L33 | The invented CV, line by line | `/demo`, the line that opens the CV |
| L34 | The ten ads | read aloud only: the heading of the list |
| L35 | {n} of {m} must-haves met | `/demo`, on each ad in the list |
| L36 | Back to the ads | `/demo` on a phone, at the top of a result |
| L37 | Check your own CV | `/demo`, the button at the end of a result |
| L38 | Reading your own text needs an access code, given on request. | `/demo`, under that button |
| L40 | The AI service could not be reached. Please try again. | step 2, when a check fails because the AI service was not reached (before, it said the AI answered in the wrong shape) |
| L41 | Something went wrong on our side. Please try again. | step 2, when a check fails because of a mistake in the app itself |
| L42 | Your CV spells this “Mircosoft Excel”. Check the spelling before you send it. | CR-75, a small note on a requirement row that was matched to a CV line with a misspelling; the words in the quotes are the CV's own (this one is a made-up example) |
| L43 | 2 possible typos in your CV. | CR-75, under the list of requirements; “1 possible typo in your CV.” for one; not shown with none |
| L45 | 1 must-have could not be judged. | CR-81, under the result's heading, only when a must-have could not be judged; “3 must-haves could not be judged.” for more; the old sentence “Of 4 must-have requirements: 3 met, 1 partly, 0 missing; 0 could not be judged.” is no longer shown |
| L46 | 3 of 4 must-haves met, 1 partly | CR-81, each line of the demo's list: after “3 of 4 must-haves met” come “, 1 partly”, “, 1 missing” and “, 1 could not be judged”, each only when above 0 |

The owner approved L17 to L26 as written on 2026-12-09.

## Also waiting: longer texts

L27 and L28 were added in CR-71 and show on GitHub, not on the site.

- **L27**, at the top of [CASE-STUDY.md](CASE-STUDY.md): "This tells the story of version 1; the story of version 2, which is live now, is coming."
- **L28**, the new words of [README.md](../README.md), with its picture description. Rewritten in CR-77: the new sentences are word for word in [rounds/CR-77-report.md](rounds/CR-77-report.md). Not part of it, because already approved: the Live line, the demo line, "The business side" and the first three paragraphs under "Privacy".
- **L39**, the invented words of the demo's ten results: [v2/DEMO-WORDS.md](v2/DEMO-WORDS.md). Added in CR-73.
- **L44**, added in CR-79: the description of the picture that shows when a link to the site is pasted into a chat (lib/shell/share.ts): "The demo: ten invented job ads, already checked, and the first one's result: you meet 3 of 4 must-have requirements." The demo's own tab title and description were done in CR-80 from words already on the page (no new sentence, so not on this list).
