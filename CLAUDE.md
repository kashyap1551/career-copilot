@AGENTS.md

## Read first: the project and the owner
- Career Co-pilot: a person adds a CV, confirms their skills, pastes a job ad and sees where they stand, requirement by requirement.
- The AI reads and writes; plain code decides and counts. State: docs/HANDOFF.md. Plan: docs/SPRINT.md. Decisions: docs/DECISIONS.md.
- The owner is a product management student, not a coder: plain words, short reports.
- The owner types every real AI run and approves every sentence a person can read.

## The rules (written once, 2026-12-03; where an older line further down differs, these win)
- Never read .env.local or any .env file. Never write an access code, an IP address or real CV text into any file. Invented data only with the reserved fakes jane.sample@example.com, recruiter@example.org, +49 30 0000000. In docs and test comments name fixture rows only by pair and requirement id (or line number); never copy or paraphrase fixture text.
- No real AI call, ever, by you. Never run npm run eval-check or npm run every-cv:baseline without --dry or --fingerprint. Never set EVERY_CV_GO. Real runs are typed by the owner. A stopped real AI call is never retried automatically; the exception added in CR-39: eval:pack tries a refused call once more when the 429 names a wait. `scripts/v2/day0.ts` may also wait once after a 429 that names a wait, as `eval:pack` does (CR-44). CR-45c: `scripts/v2/day0b.ts` (`v2:day0b`) and `scripts/v2/cv2.ts` (`v2:cv2`) are paced by the last 60 seconds' tokens (under 90% of the model's per-minute limit) and, after a 429 that names a wait, wait that time and ask again, up to 3 waits for one call; a 429 that names a daily limit stops them cleanly. CR-46: the same two scripts also wait for the minute to empty after a 429 that names the token limit but gives no wait (one of the same 3 waits), and they count each call as its input plus its maxOutputTokens for a minute after it ended. CR-48: `scripts/v2/match1.ts` (`v2:match1`, its default mode) is paced and waits the same way (up to 3 waits for one call; a daily limit stops it cleanly). CR-50: `scripts/v2/day0c.ts` (`v2:day0c`) is paced and waits the same way, and never asks again without OpenRouter's zero-data-retention option; the owner sets `V2_DAY0C_GO=yes`, never you. CR-87 (the owner, 2026-12-11): the Anthropic path (`AI_PROVIDER=anthropic`, lib/v2/ai/anthropicModel.ts) may ask again at most twice, only when the service says it is busy (429 or 529), waiting before each try (backoff). Nothing else retries.
- eval-runs/ exists only on the owner's Mac: never commit it, never delete it; reading saved files there is allowed; no test may depend on it.
- Git: no force-push, no branch deletion, no git reset --hard, no git stash, no git checkout -- . ; git restore --source=<commit> -- <named files> is allowed. Do not touch step-9.3 (b3c6a21) or main (da51b0c). Merging into any branch needs the owner's go. Push only when tsc, lint (0 errors, 0 warnings), test and build are green. Commit messages start with the stage name. Chain shell steps with && only (never ;). Edit files with the Edit tool or Python, never sed -i.
- Pinned values do not move unless the prompt says so: ad request hash 85357f8fac (instructions 3,347), CV request hash 193e02ee3f (1,496), vocabulary hash e96370fe4c, READING_VERSION "3", check request hash d8d0785f78 (instructions 3,883). All AI prompt text (instructions, answer schema, proof rules) is owner-approved and frozen between counted runs; never edit it.
- Wording: do not edit lib/cv/checkWording.ts sentences, lib/privacy/*, the /privacy page or any existing UI sentence without the owner's approval. New user-facing messages are DRAFT wording (lib/cv/partMessages.ts) and go on the docs DRAFT list; everything on that list up to CR-11 is approved by the owner (2026-12-04), and a new or changed sentence is DRAFT again until he approves it. WORDING_APPROVED_ON is 2026-12-05 (owner approval of the /privacy page words, last changed in CR-18); a later change to privacy words needs his approval again. Never claim legal compliance. Any data-flow change updates lib/privacy/messages.ts, lib/privacy/facts.ts and the static /privacy page in the same commit.
- Tests first. Never change an expectation to fit the code. The D2 split and the rules in docs/DECISIONS.md and docs/SPRINT.md apply. Edit no existing test except where the prompt lists it.
- A document written for the owner to approve (a business case, a plan, or any text marked 'DRAFT for the owner') lives in `private/`, which git ignores, until the owner approves it in chat. Only a later round may move it into `docs/` and commit it. Round files and round reports stay in `docs/rounds/` as before, and never quote a document from `private/`.
- Break checks: save a copy, apply the break once, see it turn red, restore, show clean/equal. A break that turns nothing red is a finding.
- Manual checks never open session storage.
- Reports: plain words, 15 to 30 lines. If you run low, stop after a green commit, push, and say where you stopped.

# Career Co-pilot

A career co-pilot: a person uploads a CV once and confirms their skills, pastes any job description, and sees where they stand requirement by requirement. On request: a roadmap report and analytics across saved jobs. Plan: docs/SPRINT.md (10 build days to a live MVP), one step at a time, in order; run each step's check first. State: docs/HANDOFF.md. Decisions: docs/DECISIONS.md.

## Rules that never bend

1. The AI reads and writes; plain code decides and counts. Fit levels, gaps, counts and unlocks come only from lib/engine, never from a model.
2. Never invent experience. Every "met" cites a CV line. Suggested CV bullets use only cited lines; code rejects any new employer, title, number or tool.
3. "Not stated" beats a guess.
4. No secrets in code, logs or chat. Keys live only in .env.local and Vercel. Never read, print or log .env files. Never print or commit an API key (Groq keys start with gsk_).
5. No real CVs in the repo. Tests use made-up CVs and public job ads only.
6. Show counts, never invented percentages.
7. €0: free tiers only. Ask before adding any paid service or new dependency.
8. Never commit real ad text, the answer keys of real ads, anything in eval-runs/, or .env files (fixtures/real-ads/*.txt and fixtures/answer-keys/ are gitignored; keep their content out of docs, tests and prompts). Made-up fixtures may be committed: the barista known case, and made-up CV fixtures and their keys in fixtures/synthetic-cvs/ (they describe no real person).
9. The holdout ads (ad-09, ad-10) stay hidden: totals only, never --reveal or their per-item output, until I say tuning is done.

## Git, cost, reports

- Commit by named files only, never `git add -A`. Message starts with the step number ("3.3: ...").
- Push only when `npx tsc --noEmit`, `npm run lint`, `npm test` and `npm run build` are all green. A push deploys to Vercel.
- AI calls cost free-tier tokens (Groq: 8,000 tokens a minute, 1,000 requests a day). Ask before making one unless the step says to. Never retry a stopped real AI call by hand.
- Eval and tuning calls run behind the fingerprint guard (EXPECT_REQUEST_HASH, EXPECT_INSTRUCTIONS_LEN); a guard that stops a run stops it.
- Reports to me: at most 15 lines, tables and verdicts only. Save long logs to a file and name it.

## Stack

- Next.js (App Router), TypeScript, Vercel Hobby. Read node_modules/next/dist/docs/ before Next code (AGENTS.md).
- AI: Groq via the AI SDK (`ai`, `@ai-sdk/groq`); model from GROQ_MODEL (openai/gpt-oss-120b; -20b is the fallback). lib/ai is the only place that knows the provider.
- Structured output: generateText with Output.object and a Zod schema from lib/schemas. Strict mode: every field required (`.nullable()`, not `.optional()`), no streaming.
- MVP storage: the browser (IndexedDB). No database or accounts until after the MVP.
- Tests: Vitest.

## Folders and commands

- app/ pages and routes; lib/ai/ model and calls; lib/engine/ rules engine (pure, no AI, no network); lib/schemas/ Zod schemas; fixtures/ made-up profiles and public ads; tests/; docs/ (SPRINT, DECISIONS, HANDOFF, LEARNING-LOG, PLAN-*).
- `npm run dev` (localhost:3000); `npm run build`; `npm test`; `npm run report -- <profile id | all>`; `npm run eval` (real Groq calls; ask first).

## How to work with me

- I'm a product manager learning to code: I direct, you build. Don't quiz me; explain when I ask.
- Keep each change small. Work in one of two lanes, depending on what the step touches.
- **Fast lane** (pages, scripts, wiring, docs, formatting, display code): build directly, run the checks, commit with the step number, summary of five lines or fewer. Ask only if blocked or a product decision is needed. You may do consecutive fast-lane steps in one go.
- **Careful lane** (anything the AI reads or writes, lib/engine and lib/schemas rules, prompts, skill vocabulary, privacy, secrets, cost, anything that could invent facts): short plan first, wait for my OK. Work out expected values by hand; tests take expectations from that hand work, never from the code's output. If a test fails, say whether the code or the hand count is wrong; never change the expectation. Then break the code on purpose to check the tests fail. A mixed step is careful lane.
- Tick steps in docs/SPRINT.md and add docs/LEARNING-LOG.md lines at the end of each day. Product decisions go in docs/DECISIONS.md, one line each with the reason.
