<!-- DRAFT for the owner (CR-13, 2026-12-04): listed on the DRAFT list in docs/PLAN-EVERY-CV.md. -->

# Career Co-pilot

Paste your CV and a job ad and see where you stand against each requirement, with the CV line as proof. Get a roadmap of skills to learn and analytics across your saved ads, and write CV bullets for an ad from your own CV lines.

- **Live:** https://career-copilot-theta-seven.vercel.app (reading your own text needs an access code; use a made-up CV for now)
- **Demo with invented data; its AI readings and CV bullets were prepared in advance, no AI is used there, and nothing you do there is sent:** https://career-copilot-theta-seven.vercel.app/demo

The pictures are from the demo: the person and the job ads are invented.

![The fit report of a demo ad: each requirement marked met or missing, the met ones with their CV line](docs/img/fit-report.png)

![The roadmap report: which skills to build, in order, and which saved jobs each one unlocks](docs/img/roadmap-report.png)

![Analytics across ten saved ads: fit levels and the most asked skills, as counts](docs/img/analytics.png)

## How it works

1. Add a CV. The file is read in your browser; email addresses, most phone numbers and some web links are taken out before its numbered lines are sent.
2. The AI proposes skills, each tied to a CV line. You confirm them.
3. Paste a job ad. The AI turns it into a list of requirements.
4. Plain code compares the two. For requirements its skill list cannot judge, one click asks the AI which CV line shows each.
5. Save ads in your browser. Code counts the roadmap, the dated timeline and the analytics.

## What the AI does, and what code checks

The AI reads and writes; plain code decides and counts. With a CV, a met requirement always cites a CV line, and for the AI's answers the code checks that the quoted words really are on that line. A CV bullet that adds a word or number its CV line does not have (apart from a short list of small words) is dropped. A quote check proves the words are there, not that they are enough, so the line is shown for you to judge.

## Measured, on invented data only

| What | Result | Record |
|---|---|---|
| The check of any CV against an ad: ten invented pairs, English and German, two counted runs (2026-12-03 and 2026-12-04), same fingerprint | Bar met both times: 0 false "met" on must-haves; 41 of 44 requirements the answer key calls met were found, both times. The bar was changed late: under the first version neither run would have passed. | [runs AM38, AM39](docs/PLAN-EVERY-CV.md), [case study](docs/CASE-STUDY.md) |
| CV bullets, counted run of 2026-11-24 | 0 invented in 62 bullets read against their CV lines by one reader, a separate reviewer chat. | [section 0.35](docs/PLAN-8.3.md) |

## Privacy

Saved ads and your profile stay in your browser; our server has no database. Text you send for reading goes through our server (Vercel) to an AI service (Groq), and a job ad is sent as it is: [the privacy page](https://career-copilot-theta-seven.vercel.app/privacy).

## Built with

Next.js, TypeScript, the AI SDK with Groq (openai/gpt-oss-120b), Zod, Vitest, Playwright, Vercel; free tiers only. Directed by a product management student, built with Claude Code: [how it went, mistakes included](docs/CASE-STUDY.md).

## Run it locally

With Node 24:

```bash
git clone https://github.com/kashyap1551/career-copilot.git
cd career-copilot
npm install
npm run dev
```

Open http://localhost:3000/demo. The demo needs no keys; reading your own text needs `GROQ_API_KEY`, `GROQ_MODEL` and `ACCESS_CODE` (at least 16 characters) in `.env.local`.
