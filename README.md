# Career Co-pilot

You have a CV and a job ad. This shows where you stand, requirement by requirement, with a line from your own CV as proof for every "Met".

![Career Co-pilot: the new version on a laptop and a phone (real screens, invented data)](docs/pictures/showcase/mockup.jpg)

- **Live:** https://career-copilot-theta-seven.vercel.app (reading your own text needs an access code)
- **Demo with invented data; its results were prepared in advance, no AI is used there, and nothing you do there is sent:** https://career-copilot-theta-seven.vercel.app/demo
- **Case study:** [the story of version 1](docs/CASE-STUDY.md)
- **Three ways in:** *Check my fit* reads your own CV and job ad and needs an access code (ask for one at contact@chinmaykashyap.com). *Try the demo* and the *CV file check* need no code.
- Still being built: this is an early version, and more features are on the way.

![The demo: ten invented job ads on the left; on the right the first one's result, "You meet 3 of 4 must-have requirements", the counts, and each requirement with the CV line that proves it](docs/pictures/showcase/desktop-hero.png)

The demo is the way to see everything without a code. Its ten readings were written by hand in the place of the AI, and the product's code checked and counted them. Those results, the advice and interview prep of two of them, and the CV file check on an invented PDF were all prepared in advance: nothing is asked of an AI there. A real check, on your own CV and job ad, runs live and needs the access code.

The applications board with its LinkedIn people-search links, from the earlier version, is still at `/applications`. This version saves no job ads, so the board is no longer in the menu.

## What is new in this version

Four were built. **Three are live since 15 December 2026 and work on one checked ad, each with its own switch and none needing another**; the fourth, the Market view, was built and tested twice, is switched off and is not being shipped.

- **Advice for the gaps** (live): under a result, for a must-have you do not fully meet, the closest line of your CV, a small project to close the gap and an honest way to talk about it. Nothing is saved.
- **Interview prep** (live): under a result, eight likely questions for that ad, with points that quote your own CV. The earlier AI instruction was approved after a blind rating: 21 of 21 questions on topic. A newer instruction, which puts the help first and the proof on request, was approved by the reviewer (an AI), at the owner's request, on 16 December 2026, after two blind ratings found 0 of 91 pieces that claim more than the CV. It goes live with the next merge. Nothing is saved.
- **CV file check** (live): your PDF read in your browser, the text as hiring software may see it, and seven checks. No AI, no code, and the file is not sent. It says what to repair first, how to do that in Word, Google Docs or Canva, and after a second file what got better. The front page and the menu lead to it, as a result does.

![The demo's Management Reporting Lead ad: advice for the gaps, each piece with the CV line it rests on, a two-week project to close the gap and how to talk about it (prepared in advance, invented data)](docs/pictures/showcase/desktop-new.png)

- **Market view** (built, tested twice, **not shipped**): the job ads you save, counted against one CV, to see which skills they ask for and which would open the most ads. It needs the AI to give the same skill the same name across ads, and that failed its bar twice. Code's own rules named 32 of 50 test requirements right (bar 45). Letting the AI group all saved ads in one pass, with code checking and counting, named about 21 of 50 right, and a reviewer judged 7 really wrong (bar at most 3); four of the seven were lines that are not skills at all. Version 2 first types every requirement (skill, years, degree, language, trait, other), groups only the skills, counts years, degrees and languages on their own, shows the ad lines inside each group and lets a person move a line or rename a group. Its paid test ran on 16 December 2026 (US$0.02): grouping improved a lot, from 21 of 50 right to 167 of 171 pairs (98%, bar 85%, met), and 1 line that is not a skill was given a skill (bar 2, met). But the type was right on 35 of 40 lines (bar 36, not met): 4 of the 5 misses are soft skills such as communication, which the labeller called "skill" and the AI called "trait". The 40 answers were written by the reviewer (an AI), at the owner's request, not by a person, so the answer key is AI-made. The counts are only as good as the names, so it stays off. The code and the results are kept.

**Built since, not live yet** (they go live with the next merge; none of them asks an AI anything):

- **What decides first:** above the requirements, up to four conditions of the ad that can end an application early (a language level, being enrolled, a driving licence, years, a degree, office days, a daily tool, the right to work), in the ad's own words, beside what your CV shows. Word lists in English and German find them; on invented ads they had never seen they found 49 of 65, with 2 false alarms in 16 ads.
- **Plan my CV for this ad:** under a result, and in the demo, one page of what to move up, what to say more clearly, what to shorten and what not to claim, in your CV's and the ad's own words. It writes no claim for you. Copy it or print it.
- **Years are counted:** if an ad asks for five years and your CV says one for the same thing, the row reads Missing and shows both numbers; half or more is Partly. Where the CV states no number, the months between a job's dates are counted (month and year, not bare years), the row shows those dates, and where it is not clear nothing changes.
- **A second language is not dropped:** if one sentence of the ad asks for two languages with their levels and the AI returns only one, plain code adds the other as its own requirement and checks its level.

## How it works

- You add your CV (a file is read on your device, or you paste the text) and paste a job ad, or a link to it.
- You press "Check my fit". An AI reads both and compares them.
- You get each requirement marked Met, Partly or Missing, with the CV line that shows it, and a verdict (Strong, Good, Stretch or Long shot) that code counts. Counts, never percentages.
- Above the requirements, one thing you can do today, and which CV the result is about. A line you can open says what the words mean.
- Nothing is saved: the result lives on your screen only. The browser asks before a reload would lose what you pasted.

### The same, drawn

Blue boxes are the AI's steps. Green boxes are checks and counts by plain code. The Market view is switched off.

```mermaid
flowchart TD
    subgraph CHECK["A check"]
        direction TB
        C1["Code: email addresses, most phone numbers and some links are taken out before anything is sent"]:::code
        C2["AI: reads the CV, in two calls"]:::ai
        C3["AI: reads the ad and lists its requirements"]:::ai
        C4["Code: each requirement's words must be in the ad, or it is left out"]:::code
        C5["AI: marks each requirement Met, Partly or Missing, with a CV line"]:::ai
        C6["Code: each Met quote must be in its CV line; languages, places, hours and qualities are decided by rule"]:::code
        C7["Code: a wish is not a must-have; then the verdict is counted"]:::code
        C1 --> C2 --> C3 --> C4 --> C5 --> C6 --> C7
    end
    subgraph MARKET["Market view, built and tested twice, not shipped (saved ads stay in your browser)"]
        direction TB
        M1["AI, one pass in two steps: types every requirement, then groups only the skills and names each group, from the ad's words only, never the CV"]:::ai
        M2["Code: checks every requirement is real, typed once and in one group, shows what failed, counts skills, years, degrees and languages, fits, and which skill would make most ads a good fit; a person can move a line or rename a group"]:::code
        M1 --> M2
    end
    subgraph GAP["Advice for the gaps (one checked ad, nothing saved)"]
        direction TB
        G1["AI: for a gap, names the closest CV line and suggests a small project"]:::ai
        G2["Code: the quoted line must be in the CV; claims of experience, new names and new numbers are dropped; a years requirement gets no project"]:::code
        G1 --> G2
    end
    subgraph PREP["Interview prep (one checked ad, nothing saved)"]
        direction TB
        P1["Code: picks up to 8 requirements to ask about"]:::code
        P2["AI: writes a question for each, with points that name a CV line"]:::ai
        P3["Code: each point must sit on a real CV line; a hint may say only what its line says; a question may not claim you did something; an answer cut off is shown as a failure"]:::code
        P1 --> P2 --> P3
    end
    classDef ai fill:#dbeafe,stroke:#1d4ed8,color:#0f172a
    classDef code fill:#dcfce7,stroke:#15803d,color:#0f172a
```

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

The demo needs no keys: start with `V2_ENABLED=true npm run dev` and open http://localhost:3000/demo (without that setting you see the demo of version 1). To run the check itself, put `V2_ENABLED=true`, your own `OPENROUTER_API_KEY` and an `ACCESS_CODE` (at least 16 characters) in `.env.local`, which git ignores, and open http://localhost:3000. Each check then costs money on your OpenRouter account.

## Status and limits

- **Live since 8 December 2026.** The demo is open to everyone; checking your own CV needs an access code. Ask for one at contact@chinmaykashyap.com. Still being built: this is an early version, and more features are on the way.
- **What leaves your device:** when you press "Check my fit", your CV lines (email addresses, most phone numbers and some links taken out first; your name and address are not) and the job ad go to my server and on to the AI company, with zero data retention asked for. My server code keeps nothing from a check. The [privacy page](https://career-copilot-theta-seven.vercel.app/privacy) has the full text.
- **It is a portfolio project, not a product.** It checks one CV against one ad at a time. A check costs about 4 to 15 US cents (about 20 at the size limits), measured in December 2026. A CV read badly from a PDF can lose a match. Details, the checks I ran on the live site and the tests: [how it works](docs/HOW-IT-WORKS.md), [decisions](docs/DECISIONS.md), [browser tests](docs/E2E.md).

## The business side

Nothing is for sale: this is a portfolio project. [The plans page](https://career-copilot-theta-seven.vercel.app/plans) shows what is free and a planned €9 bundle per ad, and a business case, kept private by the owner's choice, sets out who might buy it, what competitors charge, what one ad's AI calls cost, the risks and what would show it works.

Built by Chinmay Kashyap as a product portfolio project, with Claude Code as the builder.
