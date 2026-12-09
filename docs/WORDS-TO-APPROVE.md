# Words to approve

Every sentence a visitor can see that is still DRAFT. To approve one, say its number; to change one, say its number and the new words. All other sentences of version 2 are approved ([v2/GO-LIVE-WORDING.md](v2/GO-LIVE-WORDING.md), [v2/DRAFT-SENTENCES.md](v2/DRAFT-SENTENCES.md)).

`{n}` stands for a number. A test (`tests/wordsToApprove.test.ts`) fails if a sentence of version 2 is neither approved on record nor listed here.

| No | Words, exactly | Where it shows |
|---|---|---|
| L17 | Example: the job line and the CV line are made up. | `/`, under "Proof, not a score", over the example row |
| L18 | Your CV stays yours | `/`, the heading of the privacy section |
| L19 | Check your fit before you apply | `/`, the heading over the last "Check my fit" |
| L20 | Weekly reporting in SQL | `/`, the example row: the made-up job line |
| L20 | Wrote the weekly sales report for three shops in SQL | `/`, the example row: the made-up CV line |
| L21 | This doesn't look like a job ad. Check the text in the box before you run the check. | step 2, above "Check my fit", when the text does not look like an ad |
| L22 | No must-have requirements were found in this text, so there is nothing to count. Check that it is the job ad, with its requirements. | the result, when there is no must-have |
| L23 | It is {n} characters over. | step 2, after "This ad is too long. The limit is 8,000 characters." |
| L24 | To fit the limit, we left out: about the company, benefits, equal-opportunity and legal text, scam warnings. The requirements and tasks are kept. | step 2, after reading a long ad from a link; it names only what was left out |
| L25 | Too general to check against your CV: it names no skill, tool, language or document. | the result, the reason on a "Can't tell" row, labelled "Checked by code" |
| L26 | Not available. | step 2, only if the site is switched back to version 1 while someone still has version 2 open and presses "Check my fit" |
