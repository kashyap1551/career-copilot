# Career Co-pilot

You have a CV and a job ad. This shows where you stand, requirement by requirement, with a line from your own CV as proof for every "Met".

![Career Co-pilot: the new version on a laptop and a phone (real screens, invented data)](docs/pictures/showcase/mockup.jpg)

- **Live:** https://career-copilot-theta-seven.vercel.app (reading your own text needs an access code)
- **Demo with invented data; its results were prepared in advance, no AI is used there, and nothing you do there is sent:** https://career-copilot-theta-seven.vercel.app/demo
- **Case study:** [the story of version 1](docs/CASE-STUDY.md)

![The demo: ten invented job ads on the left; on the right the first one's result, "You meet 3 of 4 must-have requirements", the counts, and each requirement with the CV line that proves it](docs/pictures/showcase/desktop-hero.png)

The applications board with its LinkedIn people-search links, from the earlier version, is still at `/applications`.

## What is new in this version

All four are built and **switched off**: the live site and its demo do not show them yet.

- **Market view** (switched off): the job ads you save, counted against one CV. Which skills they ask for, which you meet, and which would open the most ads. Kept in your browser. Its skill naming did not reach the bar I set.
- **Gap plans** (switched off): for a must-have you do not fully meet, the closest line of your CV, a small project to close the gap and an honest way to talk about it.
- **Interview prep** (switched off): eight likely questions for a saved ad, with points that quote your own CV. Not ready: in a test, some hints claimed more than the CV line says.
- **CV file check** (switched off): your PDF read in your browser, the text as hiring software may see it, and seven checks. No AI.

![The Market view on invented data: a table of the skills eight invented job ads ask for, how many ads ask for each, and in how many the invented CV meets it](docs/pictures/showcase/desktop-new.png)

## How it works

- You add your CV (a file is read on your device, or you paste the text) and paste a job ad, or a link to it.
- You press "Check my fit". An AI reads both and compares them.
- You get each requirement marked Met, Partly or Missing, with the CV line that shows it, and a verdict (Strong, Good, Stretch or Long shot) that code counts. Counts, never percentages.
- Nothing is saved: the result lives on your screen only.

## What I'm proud of

- **The AI has to show its proof.** Every "Met" quotes a line of your CV, and code checks that the quote is really in that line, word for word. If it is not, the row says "Couldn't confirm" instead of guessing. I would rather show a gap than an invented strength.
- **The AI reads and writes; plain code decides and counts.** The verdict, the counts, and the rules for languages, hours and places come from code I can test, not from a model's opinion.
- **No paid AI call happens by accident.** The live check needs an access code that I give out, the demo has no AI at all, and the test runs that cost money are ones I start myself.

## Built with

Next.js (App Router) and TypeScript, the AI SDK with Claude Sonnet 5.5 through OpenRouter (Groq in version 1), Zod, Vitest and Playwright, hosted on Vercel. The QA checklists in [docs/qa-kit/](docs/qa-kit/) are adapted from [ECC](https://github.com/affaan-m/ECC) (MIT licence, © 2026 Affaan Mustafa).

## Run it locally

```bash
git clone https://github.com/kashyap1551/career-copilot.git
cd career-copilot
npm install
npm run dev
```

Open http://localhost:3000/demo: the demo needs no keys. To run the check itself, put `V2_ENABLED=true`, your own `OPENROUTER_API_KEY` and an `ACCESS_CODE` (at least 16 characters) in `.env.local`, which git ignores, and open http://localhost:3000. Each check then costs money on your OpenRouter account.

## Status and limits

- **Live since 8 December 2026.** The demo is open to everyone; checking your own CV needs an access code, which I give out on request through "Send feedback" at the foot of any page.
- **What leaves your device:** when you press "Check my fit", your CV lines (email addresses, most phone numbers and some links taken out first; your name and address are not) and the job ad go to my server and on to the AI company, with zero data retention asked for. My server code keeps nothing from a check. The [privacy page](https://career-copilot-theta-seven.vercel.app/privacy) has the full text.
- **It is a portfolio project, not a product.** It checks one CV against one ad at a time. A check costs about 4 to 15 US cents (about 20 at the size limits), measured in December 2026. A CV read badly from a PDF can lose a match. Details, the checks I ran on the live site and the tests: [how it works](docs/HOW-IT-WORKS.md), [decisions](docs/DECISIONS.md), [browser tests](docs/E2E.md).

## The business side

Nothing is for sale: this is a portfolio project. [The plans page](https://career-copilot-theta-seven.vercel.app/plans) shows what is free and a planned €9 bundle per ad, and a business case, kept private by the owner's choice, sets out who might buy it, what competitors charge, what one ad's AI calls cost, the risks and what would show it works.

Built by Chinmay Kashyap as a product portfolio project, with Claude Code as the builder.
