<!-- DRAFT for the owner (CR-13, 2026-12-04; shortened in CR-24, 2026-12-05): listed on the DRAFT list in docs/PLAN-EVERY-CV.md. -->

# Career Co-pilot

Paste your CV and a job ad and see where you stand against each requirement, with the CV line as proof. Get a roadmap of skills to learn and analytics across your saved ads, and write CV bullets for an ad from your own CV lines. The AI reads and writes; plain code decides and counts.

- **Live:** https://career-copilot-theta-seven.vercel.app (reading your own text needs an access code; use a made-up CV for now)
- **Demo with invented data; its AI readings and CV bullets were prepared in advance, no AI is used there, and nothing you do there is sent:** https://career-copilot-theta-seven.vercel.app/demo

Saved ads and your profile stay in your browser; our server has no database. Text you send for reading goes through our server (Vercel) to an AI service (Groq), and a job ad is sent as it is: [the privacy page](https://career-copilot-theta-seven.vercel.app/privacy).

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
