# Career Co-pilot

Paste your CV and a job ad and see where you stand against each requirement, with the CV line as proof. Get a roadmap of skills to learn and analytics across your saved ads, write CV bullets for an ad from your own CV lines, and prepare an interview pack. Track your saved ads on an applications board (status, next step, note, CSV file) that stays in your browser, and open LinkedIn's people search for a company in one click. The AI reads and writes; plain code decides and counts.

![The fit report of a demo ad: each requirement marked met or missing, the met ones with their CV line](docs/img/fit-report.png)

- **Live:** https://career-copilot-theta-seven.vercel.app (reading your own text needs an access code)
- **Demo with invented data; its AI readings, CV bullets and interview packs were prepared in advance, no AI is used there, and nothing you do there is sent:** https://career-copilot-theta-seven.vercel.app/demo

Saved ads and your profile stay in your browser; our server has no database. Text you send for reading goes through our server (Vercel) to an AI service (Groq), and a job ad is sent as it is: [the privacy page](https://career-copilot-theta-seven.vercel.app/privacy).

## The business side

Nothing is for sale: this is a portfolio project. [The plans page](https://career-copilot-theta-seven.vercel.app/plans) shows what is free and a planned €9 bundle per ad, and a business case, kept private until the owner approves it, sets out who might buy it, what competitors charge, what one ad's AI calls cost, the risks and what would show it works.

## Run it locally

With Node 24:

```bash
git clone https://github.com/kashyap1551/career-copilot.git
cd career-copilot
npm install
npm run dev
```

Open http://localhost:3000/demo. The demo needs no keys; reading your own text needs `GROQ_API_KEY`, `GROQ_MODEL` and `ACCESS_CODE` (at least 16 characters) in `.env.local`.

## Tests

`npm run verify` runs the type check, lint, the unit tests and the build. `npm run e2e` runs the browser tests (once before: `npm run e2e:install`). No test calls the AI.

## Docs

- [Case study](docs/CASE-STUDY.md): the problem, how the AI is kept honest, the numbers, the mistakes
- [Decisions](docs/DECISIONS.md), one line each with the reason
- [Sprint plan](docs/SPRINT.md) and [handoff](docs/HANDOFF.md): what is built and what is left
- [The check of any CV](docs/PLAN-EVERY-CV.md) and [CV bullets](docs/PLAN-8.3.md): plans and measured runs
- [Browser tests](docs/E2E.md) and [pictures of the demo](docs/img/)

Built with Next.js, TypeScript, the AI SDK with Groq (openai/gpt-oss-120b), Zod, Vitest, Playwright and Vercel, on free tiers only. Directed by a product management student, built with Claude Code.
