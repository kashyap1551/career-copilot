# Career Co-pilot

Add your CV and paste a job ad, or a link to it. You see where you stand, requirement by requirement, with lines from your own CV as proof. The AI reads and writes; plain code decides and counts.

Version 2 is live: it checks your CV against one job ad at a time and does not save the result. The demo shows ten invented job ads, already checked. The applications board with its LinkedIn people-search links, from the earlier version, is still at `/applications`.

![The first screen: the headline "See how well you fit a job before you apply", the "Check my fit" button and the three steps](docs/img/v2-first-screen.png)

- **Live:** https://career-copilot-theta-seven.vercel.app (reading your own text needs an access code)
- **Demo with invented data; its results were prepared in advance, no AI is used there, and nothing you do there is sent:** https://career-copilot-theta-seven.vercel.app/demo

Access is on request: write to the owner with the "Send feedback" link at the foot of any page. The demo needs no code.

## What you get

![A result for an invented CV: 2 of 4 must-haves met, each requirement marked met, partly or missing with its CV line, and the job's conditions listed apart](docs/img/v2-result.png)

- A verdict (Strong, Good, Stretch, Long shot or Not enough to judge) and counts of the must-haves met, partly met and missing. No percentages.
- Each requirement with its status and a reason; "Met" and "Partly" show your CV lines.
- Each reason says who wrote it: "Written by AI" or "Checked by code".
- Conditions of the job and things a CV cannot show, listed apart.

<img src="docs/img/v2-phone.png" width="300" alt="The same result on a phone: the headline, the verdict and the first counts">

(All pictures are from the built site with an invented CV and ad; the AI's answers in them are made up.)

## How the AI is used, and how it is checked

One check asks the AI (Claude Sonnet 5.5, through OpenRouter) four times: twice to read your CV, once to read the ad, once to compare the two. Then plain code takes over:

- **Proof on every "Met" and "Partly".** Each shows the CV line it rests on. Where the AI judges, it must name the line and quote it. If it names no line, a line that does not exist, or words that are not in the line, the row says "Couldn't confirm" and is not counted as met.
- **Nothing made up from the ad.** A requirement whose words are not in the ad is left out, and the page says how many were.
- **Code decides what code can.** Languages and levels, and logistics such as place and hours, are compared by code. Qualities such as "a team player" are never counted.
- **Conditions of the job** that ask nothing of you, such as remote work with no place named, are listed apart and not counted.
- **A preference is not a must-have.** When the ad's own line says it is a wish ("ideally", "a plus"), it is listed as "Nice to have".
- **Code counts the verdict.** The AI never gives one.

Known limit: a misspelled word in your CV can end in "Couldn't confirm", if the AI's quote corrects the spelling.

## Privacy

A CV file you choose is read on your device. When you press “Check my fit”, your numbered CV lines and the whole job ad go to our server, and from there to OpenRouter, which passes them to a company that runs the AI model (Claude Sonnet 5.5).

Before that, an automatic check takes email addresses, most phone numbers and some web links out of your CV lines. It can miss some formats, and it does not remove your name or address. Our server checks the lines again and refuses them if it still finds one. The job ad is not cleaned: an email address or phone number in it is sent as it is.

Every one of these requests asks OpenRouter for no data collection and for Zero Data Retention. Our server code keeps nothing from a check: no database, no file, no cache. The result is shown on the screen and is not saved.

The full text, with the job links and the logs: [the privacy page](https://career-copilot-theta-seven.vercel.app/privacy).

## Checked on the live site, and what it costs

| Date | What was checked | Cost |
|---|---|---|
| 8 December 2026 | Reading job links (two job boards read, LinkedIn refused as designed) and two checks with an invented CV. Five findings, since fixed. | not on record |
| 9 December 2026 | One check with an invented CV against a real public ad, to see three of the fixes work. All three did. | a few US cents |

In the test run before go-live, a check cost about 4 to 15 US cents. At the size limits (a CV and an ad of 8,000 characters each) the most expensive check is about 20 cents, and a check stops before it passes 40,000 tokens.

## The business side

Nothing is for sale: this is a portfolio project. [The plans page](https://career-copilot-theta-seven.vercel.app/plans) shows what is free and a planned €9 bundle per ad, and a business case, kept private by the owner's choice, sets out who might buy it, what competitors charge, what one ad's AI calls cost, the risks and what would show it works.

## Run it locally

With Node 24:

```bash
git clone https://github.com/kashyap1551/career-copilot.git
cd career-copilot
npm install
npm run dev
```

Open http://localhost:3000/demo: the demo needs no keys (without `V2_ENABLED` it is version 1's demo). To run version 2's check, put `V2_ENABLED=true`, `OPENROUTER_API_KEY` and `ACCESS_CODE` (at least 16 characters) in `.env.local` and open http://localhost:3000; each check then costs money on your OpenRouter account. Without `V2_ENABLED`, the first page is version 1, which needs `GROQ_API_KEY`, `GROQ_MODEL` and `ACCESS_CODE`.

## Tests

`npm run verify` runs the type check, lint, the unit tests and the build. `npm run e2e` runs the browser tests (once before: `npm run e2e:install`). No test calls the AI.

## Docs

- [Case study of version 1](docs/CASE-STUDY.md): the problem, how the AI is kept honest, the numbers, the mistakes
- [Decisions](docs/DECISIONS.md), one line each with the reason
- [Version 2: the plan](docs/V2-PRD.md) and [the test run before go-live](docs/v2/SET-2-RESULTS.md)
- [Sprint plan](docs/SPRINT.md) and [handoff](docs/HANDOFF.md): what is built and what is left
- [Browser tests](docs/E2E.md) and [the pictures](docs/img/)

## Credits

The three checklists in [docs/qa-kit/](docs/qa-kit/) are adapted from [ECC](https://github.com/affaan-m/ECC) (MIT licence, © 2026 Affaan Mustafa). ECC itself is not installed.

Built with Next.js, TypeScript, the AI SDK, OpenRouter (version 2) and Groq (version 1), Zod, Vitest, Playwright and Vercel. Directed by a product management student, built with Claude Code.
