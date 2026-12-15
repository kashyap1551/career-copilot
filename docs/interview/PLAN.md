# Interview prep from the ad (CR-90): the plan, written before any real run

## PR/FAQ paragraph

**Career Co-pilot now helps you prepare for the interview for one job.** You saved the ad and you know where you stand on it. Press one button and you get eight questions you are likely to be asked, aimed at what your CV shows well and at what it does not show. Under each question are a few points to talk about, and every one of them sits on a line of your own CV, shown word for word with its number. The app does not write your story: where your CV has nothing near a question, it says so.

**Is this what they will really ask?** Nobody knows. These are likely questions, written by AI from the ad's own requirements.

**Can it invent experience?** A point cannot appear without a real line of your CV: code checks that, and shows your line, not the AI's words. The short hint beside the line and the question itself are checked by a set of rules, which can miss things, so read them before you use them.

**Where is it kept?** In your browser, with the ad. Nothing is saved on our server.

## Pass bars

Written in docs/DECISIONS.md (2026-12-13, CR-90) before any run.

## Cut order, if a bar is not met or time runs short

1. The short hint beside each CV line (the line alone stays).
2. The second question on the same requirement (fewer than 8 questions).
3. The demo's second and third ad.

Never cut: every outline line is a line of the CV, checked by code; the label on every outline; nothing saved on the server.

## Phase B (only after "go CR-90-B")

Three saved pairs: the ones the gap plans were asked about in CR-87 and CR-88 (invented CVs). One request each to Claude Sonnet 5.5 through OpenRouter, the model the app uses. No repair, no retry. The most it can cost is $0.124; the command stops before $0.15. (CR-92 raised the output limit to 6,000 tokens: one call can now cost up to about $0.08, and the app refuses one over $0.10.)

```
npm run interview:phase-b -- --dry
CR90_INTERVIEW_GO=yes npm run interview:phase-b
```
