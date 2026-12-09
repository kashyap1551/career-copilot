# Career Co-pilot: case study

*This tells the story of version 1; the story of version 2, which is live now, is coming.*

Brought up to date on 2026-12-05 from the repository's own records. Square brackets name the record: HANDOFF, SPRINT, DECISIONS (by date), AMn = an amendment row in docs/PLAN-EVERY-CV.md.

## In short

Career Co-pilot lets a person add a CV, confirm their skills, paste a job ad and see where they stand, requirement by requirement. I am a product management student, not a coder: I directed, an AI coding assistant (Claude Code) built, and a separate reviewer chat checked its reports [CLAUDE.md; docs/REVIEWER-BRIEF.md]. The budget was €0: free tiers only [CLAUDE.md].

- **Live:** https://career-copilot-theta-seven.vercel.app (reading your own text needs an access code)
- **Demo with invented data, no code needed:** https://career-copilot-theta-seven.vercel.app/demo

## The problem and the user

The user is a person looking for a job, with a CV and an ad in front of them. They want to know what they meet, what they are missing and what to learn next. A chat window can give an opinion; it does not give the same answer twice, and it can invent experience.

## What it does

1. The person adds a CV. The AI proposes skills, each tied to a CV line, and the person confirms them.
2. They paste a job ad and see its requirements as met, missing or "could not judge", with the CV line as proof.
3. For requirements the skill list cannot judge, one click asks the AI which CV line shows each.
4. Saved ads give a roadmap of skills to learn, a dated timeline and analytics, counted by plain code.
5. One more click writes short CV bullets for an ad, each from one line of the person's own CV.
6. One more click prepares an Interview pack for an ad: likely questions with answer outlines from the person's own CV lines, advice on what is missing, questions to ask the employer and "why me" points.
7. Saved ads are tracked on an applications board, and a link opens LinkedIn's people search for the company (below).

## How the AI is used, and kept honest

- **The AI reads and writes; plain code decides and counts.** Fit levels, gaps and counts come from rules in code, so they can be tested. The screen shows counts, never invented percentages [CLAUDE.md; DECISIONS 2026-11-13].
- **The instruction texts are pinned.** Reading an ad, reading a CV, the check, the bullets and the Interview pack each have a fingerprint held by a test, so a text cannot change unnoticed [tests/].
- **Code checks the answers.** A requirement whose quote is not in the ad is dropped. A bullet may use only the words of its own CV line plus a short list of small words; one that fails is thrown away, never repaired [DECISIONS 2026-11-14 and 2026-12-04].
- **A quote check proves the words are there, not that they are enough,** so the page shows the line for the person to judge. In a made-up test ad, a planted company name would still pass [DECISIONS 2026-11-14].
- **Real AI calls are checked by hand.** I type the real measuring runs myself. Browser checks are written down with what should happen, then run on invented material and recorded, differences included [CLAUDE.md; docs/MANUAL-CHECK files].
- **The demo is prepared in advance and labelled.** Its AI readings, CV bullets and interview packs were written once on invented material. It calls no AI and sends nothing, and the page says so [DECISIONS 2026-12-05].

## Key numbers

All on invented material, except reading job ads, which was measured on real public ads that are kept out of the repository.

| What | Number | Record |
|---|---|---|
| The check of a CV against an ad: ten pairs, English and German, two counted runs (2026-12-03 and 2026-12-04) | Both times: 0 false "met" on must-haves; 41 of 44 requirements my answer key calls met were found. The pass bar was changed late (below) | AM38, AM39 |
| Reading CVs, two counted runs | 0 invented; only 25 and 23 of 42 skills found (no target set) | SPRINT 4.2 |
| Reading job ads (real public ads) | **Target missed:** 75 and 76 of 100 must-haves found, against a target of 94, with 9 and 13 invented. Three prompt changes each fixed one thing and lost others, so the original text stayed | SPRINT 3.3; DECISIONS 2026-11-15 |
| CV bullets, counted run of 2026-11-24 | 0 invented in 62 accepted bullets, read by one reader; that still allows a true rate of up to about 5% | docs/PLAN-8.3.md 0.35 |
| The demo's bullets run (2026-12-05) | 15 accepted by the checks of that time; the reviewer's reading found 3 fragments; 12 are shown | docs/PLAN-8.3.md, CR-23 |
| The new "cut-start" rule, applied to the saved bullets of 2026-11-24 | It would drop 9 of the 62 | DECISIONS 2026-12-05 |
| Privacy facts about the two outside services | 11 of 11 confirmed, each quoted or observed, with source and date | HANDOFF, CR-16; lib/privacy/facts.ts |
| Automated tests (2026-12-05) | 3,378 passed, 2 skipped; 234 browser tests, and 12 more on a build for the demo's bullets and interview pack, with every AI answer faked | HANDOFF, CR-36 |

The two counted runs of the check reused the same saved readings, and the check's wording was adjusted while looking at this same material, so this is not a test on unseen data. About 40 "met" answers with no error still allow a true error rate of up to about 7% [docs/PLAN-EVERY-CV.md sections 5 and 9; AM24 to AM29].

## Decisions that changed

| When | What changed, and why | Record |
|---|---|---|
| 2026-12-01 | **The pass bar, late.** First rule: no false "met" on any row. New rule: only must-have rows decide. It came after 10 saved check runs, none counted, and before the first counted one. Two nice-to-have rows came out "met" in every run since a new check text, where my key says "partly"; nice-to-haves never change the level. **Under the original rule, both counted runs would have failed** (2 and 1 such rows). | AM30, AM38, AM39 |
| 2026-11-30 | **Unsure rows of my own key.** A level between their strictest and most generous reading now counts as equal. By the strict numbers each counted run had 1 level stronger than the key, so under the original "none stronger" both would also have failed. | AM22, AM38, AM39 |
| 2026-12-05 | **EC-11c.** The report could show an "or" sentence of an ad as met while "What to learn" still listed one of its parts as missing. Now the box, the roadmap report and the analytics count a sentence once, as the report does. | DECISIONS 2026-12-05 |
| 2026-12-05 | **AI-judged rows for bullets.** Bullets left out requirements only the AI check judged met, so the block could say there was nothing to write from under a "met" row. They are used now, with a CV line the report cites. | DECISIONS 2026-12-05, CR-17 and CR-19 |
| 2026-12-05 | **The tick's words.** The tick before the first send spoke only of reading, though it also lets other buttons send text. It now names all four uses: reading, the check against an ad, CV bullets and the Interview pack. | DECISIONS 2026-12-05, CR-21 and CR-32 |
| 2026-12-05 | **Cut-start.** A bullet that is a piece of its line without the line's start is now dropped. The price: a whole second activity of a line goes too (7 of the 9 above). I kept the rule simple. | DECISIONS 2026-12-05, CR-23 |

## Honest mistakes

| What happened | What changed | Record |
|---|---|---|
| Of 26 "misses" in an ad eval, 18 were lines the AI had read; my scorer paired them badly. | Check the scorer before blaming the model. | docs/LEARNING-LOG.md |
| Every opened saved ad carried the same internal id, so the roadmap named the wrong ad and miscounted. | Each ad keeps its own id; test data now comes from the builder the page uses. | DECISIONS 2026-11-17 |
| Adding example lines to the check's text made results worse (30 of 30 found fell to 26). | Taken out again the same day. | AM27, AM28 |
| The browser tests passed on my Mac, but eight failed on GitHub, whose Linux machine uses a wider font. | The top bar now fits with any font. | HANDOFF, CR-10 |
| On 2026-12-04 the run command showed the first run's report again and saved nothing. | **Not explained.** | AM39 |

### The Interview pack: failed first, passed second

The Interview pack writes likely interview questions, with answer outlines from the person's own CV lines. Its pass bar was fixed before any real run, on eight invented cases; one line of it asks that at least 6 of the 8 get 8 questions and 3 "why me" points through the checks in code. **The first run failed that line with 1 of 8** (run 2026-12-05T08-08-57-610Z). Three English ads got German packs, so most of what was in them was dropped. Gap advice that named a CV line by its number was dropped as an invented number. The check against invented skills also dropped everyday words that are on my skill list, such as "Training" (seen when the saved answers were checked again). Two German calls failed with an error from the AI service, and the cause is unknown. And in one pack the reviewer found two accepted points that suggested the person had what was missing, and "Sie" where the ad says "du" [docs/PLAN-INTERVIEW-PACK.md sections 9, 12 and 13].

Two rounds of fixes followed. Code now decides the language and "du" or "Sie", asks for them and checks the answer; a question about a missing requirement may carry no answer points; a line number is no longer counted as an invented number; and the skill check guards hard skills only, such as tools, programming languages and certificates. The instruction text changed too, under a new pin. **The second run passed, with 6 of 8, which is exactly the bar** (run 2026-12-05T10-03-01-839Z), and the reviewer, reading every accepted item, found no invented fact. It is one run on eight invented cases with one reader, so it does not show that the next pack will be as clean [docs/PLAN-INTERVIEW-PACK.md sections 14 and 15].

I then tried version 2 of the pack's instructions, to stop answers that only repeat the CV line. It fixed that, from 24 of 53 repeated points in the run that passed to 0 of 38 in the last run, but gave fewer complete answers: in the one run of version 2 where all 8 calls were answered, 5 of 8 were complete, below the bar of 6. So version 1, the one that passed, stays for launch. In the other two runs of version 2 some calls failed: five were refused over a token limit in one, and two failed with no status recorded in the other. The eval already waited 65 seconds between calls; it now also waits longer when the AI service's figures ask for it, and tries a refused call once more when the service says when [DECISIONS 2026-12-06, CR-39].

## The board, the link and the business side

- **The applications board** gives each saved ad a status, a next-step date and a short note, with filters and a CSV file. It is kept in the browser and sends nothing [DECISIONS 2026-12-05, CR-36].
- **"People at <company> on LinkedIn"** opens LinkedIn's own people search in a new tab, only on a click. There is no scraping and no use of LinkedIn's programming interface, and the demo keeps it off.
- **The business side** is on paper only: /plans shows planned prices, and a business case, kept private by the owner's choice, works out one ad's AI calls at under one US cent and says that no user interviews were held.

## What is left, and known limits

- **Before the owner sends a real CV:** a new access code, which he sets himself.
- **The Interview pack's quality has room:** many answer points only repeat the CV line, a few sit under an unrelated line, and some advice and "why me" points add a promise or praise the CV does not show. A fix means a new instruction text and a new eval [docs/PLAN-INTERVIEW-PACK.md section 15].
- **Bullets from a skill outside the skill list are unmeasured on a real run.** They come from a requirement the AI check judged met, or from a skill with the same name as the ad's; the counted run of 2026-11-24 saw neither. Tests with stand-in answers hold the path up to the checks, but say nothing about what the real AI writes there. One manual check on a preview produced one such bullet from a judged row, and it passed [docs/PLAN-8.3.md; tests/bulletsOutsideList.test.ts; docs/MANUAL-CHECK-CR17.md].
- **Also unmeasured:** how many good bullets cut-start costs on a fresh run; and how long a real check takes on the live site. Cut-start also misses a bullet that loses the line's start and skips a later word [HANDOFF; DECISIONS 2026-11-26].
- **No live-site run of the check or of writing bullets is recorded;** the bullets' manual checks ran on previews. The demo's prepared bullets were checked on the live site on 2026-12-05 [HANDOFF, CR-24].
- Check answers are not saved, so the saved-ad list and the roadmap, which do not use them, can be more cautious than the open report [docs/PLAN-EVERY-CV.md 4.6].
- Only English and German have been tested, and there are **no outside testers yet:** nothing here says whether people find it useful [SPRINT 10.1].

The plan said 10 build days to a live product [SPRINT]. A live page came early; the full plan is not finished.
