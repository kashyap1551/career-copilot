# Words to approve

Every sentence a visitor can see that is still DRAFT, and new words of the repository's documents. To approve one, say its number; to change one, say its number and the new words. `npm run approve-sheet` writes the owner's sheet for them. All other sentences of version 2 are approved ([v2/GO-LIVE-WORDING.md](v2/GO-LIVE-WORDING.md), [v2/DRAFT-SENTENCES.md](v2/DRAFT-SENTENCES.md)).

`{n}` and `{m}` stand for numbers. A test (`tests/wordsToApprove.test.ts`) fails if a sentence of version 2 is neither approved on record nor listed here.

| No | Words, exactly | Where it shows |
|---|---|---|
| L47 | A must-have language requirement is missing. | Under the counts of a result, when only a language must-have is missing (CR-106; replaces the CR-54 sentence "A must-have language or logistics requirement is missing.", L-number of the old one in GO-LIVE-WORDING.md) |
| L48 | A must-have logistics requirement is missing. | Under the counts of a result, when only a logistics must-have (place, hours, start, contract) is missing (CR-106) |
| L49 | A must-have language requirement and a must-have logistics requirement are missing. | Under the counts of a result, when both are missing (CR-106) |
| L50 | Show the full line | Under a CV line cut at about 120 characters in a result: the button that opens the whole line (CR-107) |
| L51 | (opens in a new tab) | Under a result, after the link "CV file check": the grey words that say the link opens a new tab (CR-108) |
| L52 | Each button below sends your CV lines to the AI. This tick covers them. | Under a result, above the agreement box that the advice and the interview prep share: what the box covers (CR-108) |

CR-106's three sentences and CR-107's one button label above are DRAFT (CR-107's tags and its other button label are on the interview and Market view lists, docs/interview/WORDS-TO-APPROVE.md I21 to I24 and docs/market/WORDS-TO-APPROVE.md H18): the reviewer approves them, or the owner. Until then they are shown on the site only after that approval (nothing is deployed: only `main` deploys).

No sentence is waiting for the owner except those: the owner approved L29 to L46 and the four longer texts (L27, L28, L39, L44) on 2026-12-09, from the approval sheet (CR-84). The record is [v2/DRAFT-SENTENCES.md](v2/DRAFT-SENTENCES.md). A new or changed sentence goes into the table above, DRAFT, until he approves it again.

## Words of a document (DRAFT, CR-99)

Not a sentence a visitor meets in the app, so it has no L number. It is the picture "The same, drawn" in the README, under "How it works": one intro sentence ("Blue boxes are the AI's steps. Green boxes are checks and counts by plain code. The Market view and interview prep are switched off.") and the words in the boxes of the diagram. CR-100 changed the two Market view boxes and the Market view bullet under "What is new in this version" (the skills are now grouped by one AI pass over all saved ads). Say yes, or tell me what to change.
