# Words to approve

Every sentence a visitor can see that is still DRAFT, and new words of the repository's documents. To approve one, say its number; to change one, say its number and the new words. `npm run approve-sheet` writes the owner's sheet for them. All other sentences of version 2 are approved ([v2/GO-LIVE-WORDING.md](v2/GO-LIVE-WORDING.md), [v2/DRAFT-SENTENCES.md](v2/DRAFT-SENTENCES.md)).

`{n}` and `{m}` stand for numbers. A test (`tests/wordsToApprove.test.ts`) fails if a sentence of version 2 is neither approved on record nor listed here.

| No | Words, exactly | Where it shows |
|---|---|---|
| L55 | By the count this is Stretch. A missing must-have language makes it Long shot. | a result, under the label "Long shot", and a row of the demo's list, when a missing must-have language or logistics requirement sets the label (CR-120; other levels and kinds are made by code in the same form) |
| L56 | CV file check on the invented CV | /demo, the heading of the section under the ten ads (CR-120) |
| L57 | The invented CV as a PDF, read in advance by the same check as the CV file check. No AI is used. | /demo, under that heading (CR-120) |
| L58 | The advice and the questions below were written in advance by an AI from the invented CV and the ad, and checked by code. Nothing is asked of an AI here. | /demo, above the advice and the interview prep of an ad that has them; none shows until the owner's run is read and its file committed (CR-120) |

L47 to L52 (CR-106, CR-107, CR-108) were approved by the reviewer (an AI), at the owner's request, 16 Dec 2026 (CR-113); they are on record as approved in [v2/DRAFT-SENTENCES.md](v2/DRAFT-SENTENCES.md). So were the tags and the button of CR-107 on the interview and Market view lists (docs/interview/WORDS-TO-APPROVE.md I21 to I24, docs/market/WORDS-TO-APPROVE.md H18). Not approved: I25, the new interview instruction. Nothing is deployed from this branch: only `main` deploys.

Before CR-120, no sentence of this table was waiting: the owner approved L29 to L46 and the four longer texts (L27, L28, L39, L44) on 2026-12-09, from the approval sheet (CR-84). The record is [v2/DRAFT-SENTENCES.md](v2/DRAFT-SENTENCES.md). A new or changed sentence goes into the table above, DRAFT, until he approves it again.

## Words of a document (CR-99, approved by the reviewer (an AI), at the owner's request, 16 Dec 2026, CR-113)

Not a sentence a visitor meets in the app, so it has no L number. It is the picture "The same, drawn" in the README, under "How it works": one intro sentence ("Blue boxes are the AI's steps. Green boxes are checks and counts by plain code. The Market view is switched off.", the sentence of CR-113: the reviewer changed the intro, because advice and interview prep are live) and the words in the boxes of the diagram. CR-100 changed the two Market view boxes and the Market view bullet under "What is new in this version" (the skills are now grouped by one AI pass over all saved ads). No box and no bullet says that advice or interview prep is switched off.
