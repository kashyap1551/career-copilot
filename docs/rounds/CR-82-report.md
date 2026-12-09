# CR-82 report (2026-12-09): the case study, short enough for the site. No network, no AI call. Not merged.

Branch cr-82-case-study-site, cut from cr-81-reviewer-walk (CR-81 was pushed, not merged). GitHub: left to the reviewer.

The case study is `private/CASE-STUDY-SITE.md` (git ignores `private/`). Nothing of it is committed and this report does not quote it; it lists the numbers with their records.

## Decide before merging

1. **Nothing to merge but this report and the round file.** The case study waits in `private/` for the owner's approval. After he approves, a later round moves it where the site needs it.
2. **Five questions are in the file's top block (owner only, never shown by the site).** Each can be answered with yes, no or a few words, and each names the sentence it changes:
   1. Has anyone outside tried it? Changes the "no outside tester" sentence and the feedback line of "What I would do next".
   2. May the case study say his own CV was in the test set and the first test? Changes the problem paragraph, the first decision and the test-set line. If no, they say "a CV".
   3. Has he run the live site on his own CV? Changes one sentence that I left out because no record shows it.
   4. Is "I decided" fair for the three decisions, or should it say "I approved"? Changes the verbs of the three decisions.
   5. Does he want a total spent so far with his testing key? Changes the cost line; with no answer it keeps the one figure the records show.
3. **Left out of the long draft's list of seven, on purpose:** the reason for the look changes (the look is not in the short version), the access code mix-up (not in the three decisions or the cuts) and the tester question became question 1. If he wants those stories back, they cost words from the 850.

## The word count

- **841 words** by `wc -w` on everything below the top block (tables, picture line and links included). About 780 to 795 by a plain count of words. The limit is 650 to 850.
- The long draft had 1,519 words and a seven-point list.
- Checks done: no em dashes, no dates (not even a year), no emoji, none of the hype words the round names, first person throughout, the build said once and plainly (an AI coding assistant wrote most of the code, another AI chat reviewed its reports, the owner set direction, approved every sentence a visitor reads and decided what to build and cut).

## Every number and claim, and its record

| In the case study | Record |
|---|---|
| First version: 0 of 0 must-haves and "Fit: Strong", 24 real skills dropped, tested with his CV on a real working student ad | docs/V2-PRD.md section 2, items 1 and 3 |
| "Quality before time" | docs/V2-PRD.md, the line under the title (the owner's mandate of 2026-12-06) |
| First version had skill matching, bullets, interview pack, roadmap | docs/CASE-STUDY.md (the version 1 story), items 4 and 6 of its list |
| A "met" with no CV line for a remote-work requirement; the reviewer called it a broken promise; now a condition and "Couldn't confirm" | docs/DECISIONS.md, CR-65 B and CR-66 A1; docs/rounds/CR-66-report.md, "What changed" |
| 94 of 110 disagreements were our reading of the requirement numbers; the model still missed the bar | docs/DECISIONS.md, CR-48 (the parser fix) and CR-49 (73.3% against the 75% bar, 118 of 161) |
| The best free model missed the bar, so version 2 uses a paid one | docs/v2/MATCH-1-RESULTS.md and docs/v2/DAY0C-DECISION.md (Qwen through Groq, $0.00 in the table) |
| 12 ads, three CVs (his and two invented), 24 pairs, keys written before any model answer | docs/v2/SET-2-PLAN.md sections 2 and 3; the header of docs/v2/SET-2-RESULTS.md |
| 98.8% (160 of 162), 0 of 215, 84.4% (270 of 320), 92.5% (296 of 320), 22 of 24, and the bars | docs/v2/SET-2-RESULTS.md, "The bars" table |
| Most tokens in one check 21,750 against 15,000: failed; the bar not moved | the same table; the bars of docs/v2/SET-2-PLAN.md section 4 are "Day 0C's, unchanged" |
| Always answering "Long shot" scores 83.3% | the same table. **"20 of the 24 pairs" is my own arithmetic** (83.3% of 24); the record gives the percentage |
| A check stops before 40,000 tokens; 4 to 15 US cents | docs/HOW-IT-WORKS.md, "Checked on the live site, and what it costs"; README, "Status and limits" |
| A daily limit and a spending limit on the key ("two limits") | docs/DECISIONS.md, CR-55 (the daily cap is a brake, the key's limit is the hard stop) |
| The whole test run cost $0.96 | the header of docs/v2/SET-2-RESULTS.md |
| Over 4,500 automated tests (4,599) and over 500 browser runs (12 + 258 + 271 = 541) | docs/rounds/CR-81-report.md, Gates. Written as "over" so the page does not go out of date |
| None of the tests calls an AI | docs/HOW-IT-WORKS.md, "Tests" |
| The live check passes 62 of 62 | docs/rounds/CR-80-report.md, the smoke check section |
| One click, about two seconds to a result on demo data on a laptop | docs/rounds/CR-79-report.md, "The first minute" (1.5 to 2.1 s at 1280 by 800; a phone needs two clicks) |
| LinkedIn links refused on purpose; nothing is saved | docs/HOW-IT-WORKS.md (the checked-on-the-live-site table); README |
| The rules added since the test run are tested on invented text only | the round reports CR-66, CR-70 and CR-75 (tests on invented data); the run of SET-2 predates them |
| The AI wrote most of the code; the owner approves every sentence | CLAUDE.md, "Read first" |

**Claims I could not trace, and how I handled them:**
- "Nobody outside has tried it" appears as "no outside tester is on record": a statement about what the records show. Question 1 asks him.
- "Has run the live site on his own CV": no record, so it is not in the text (question 3).
- The sentence about testing on a real iPhone and with a screen reader is a plan ("test"), because no record shows such a test.
- The tests of "small misspellings" and the typo note are CR-75; the wish rule is CR-70.

## The sentence a recruiter will remember

*It checks a CV against a job ad one requirement at a time, and it will not say "met" without showing the line of your own CV that proves it.*

Why that one: it is the product's whole promise, it is checkable in the demo in two seconds, and the second decision (the rule that broke and was repaired) shows the promise is enforced.

## Closing

- **Out of scope:** moving the file anywhere the site can read it; a picture other than the README's main one; the case study of version 1 (docs/CASE-STUDY.md is unchanged); any numbers from a new run (no AI call was made); translating it to German; the owner's answers.
- **A failure that would surprise a junior engineer:** the first version of the file was 917 words by one counter and 963 by another, because tables, pipes and the picture's description count as words in some counters. I trimmed to 841 by the strictest (`wc -w`), so the limit holds however it is counted.
- **Did we solve the right problem?** Mostly. The problem named was "too long to approve in one sitting", and it is now about three minutes of reading and five short questions. What it cannot fix is the thinnest part: with no outside tester, no usage figures and no monitoring, the "Deploy" half of the story is a plan, not a result, and a recruiter will notice that. The honest last section says so, but a few real users and a daily count would say more than any paragraph.

## Gates

- No code was changed. Only `docs/rounds/CR-82.md`, `docs/rounds/CR-82-report.md`, `docs/rounds/NEXT.md` and `docs/HANDOFF.md` are committed; the case study is in `private/`. `npm test` was run because docs changed: 356 files, 4,599 passed, 2 skipped. The full `npm run verify` and the browser tests were not run (no code or page changed). GitHub: left to the reviewer.
