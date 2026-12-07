# Day 0C: the last model test, with a stopping rule (CR-50), written before any call

Written 2026-12-07 by Claude Code for the reviewer's round CR-50 (docs/rounds/CR-50.md). **No AI call has been made for it.** The owner types the run.

## 1. The question
With the id read, the can't-tell rule, the language rule and the amended keys, **which model reads ads and matches CVs well enough for v2?**

The amended keys and the language rule were decided after Qwen's answers were seen (docs/v2/KEYS-AMENDMENT.md, CR-50 section; lib/v2/languageRule.ts). They apply to every model alike, and gpt-oss-120b and the two new models have not run on them.

## 2. The run
- **Four models:** Qwen (`qwen/qwen3.8-27b`), gpt-oss-120b (`openai/gpt-oss-120b`), Claude Haiku 5.5 (`anthropic/claude-haiku-5.5`), Claude Sonnet 5.5 (`anthropic/claude-sonnet-5.5`).
- **Through:** OpenRouter for the last three; **Qwen through Groq** (free tier, $0). Why: the round says "if not listed, use Groq for Qwen and say so". The list at `https://openrouter.ai/api/v1/models`, fetched on 2026-12-07, did not show Qwen (see section 8). One line in `lib/v2/day0c.ts` changes that.
- **Prompts:** Day 0B's, unchanged (hash **005a88c15d**): `CV_INSTRUCTIONS`, `AD_INSTRUCTIONS_B`, `MATCH_INSTRUCTIONS_B`, with Day 0B's output limits (CV 2,500, ad 5,000, matching 3,500 tokens). Temperature 0 and the seed as before.
- **The set:** the same 12 ads, 3 CVs, 12 pairs; 27 calls for each model (3 CV readings, 12 ad readings, 12 matchings); the keys as amended in CR-50.
- **After the model:** the id read, the can't-tell rule (CR-47) and the language rule (CR-50); the verdict code as before.
- **Blind letters A to D, as Day 0:** a random mapping is written to `local-data/v2-day0c/blind.json` (git ignores it) and never printed. The results file shows the letters only. `npm run v2:day0c -- --decide` names them, with the dollars of each, from the saved answers (no call), after the results file is committed.
- **Cap: $3 in all** (section 5). **One run;** run again only for a fault in our code.
- **Pacing:** the pacer of `lib/v2/pacer.ts` (the last 60 seconds' tokens, under 90% of the limit; up to 3 waits after a 429 that names a wait; a daily limit stops the run cleanly). With OpenRouter: the limit its answer headers give, **60,000 tokens a minute when none is given**.
- **Order of the calls:** by price, Qwen, gpt-oss-120b, Haiku, Sonnet, so that if the cap stops the run it is the dearest model that goes unfinished. The letters do not follow this order.

## 3. The bars (Day 0B's, written out again)
For one model, over its 12 pairs:

| Group | Bar |
|---|---|
| Ad reading | key requirements found at least 90%; invented (quote not in the ad) at most 2%; must or nice right at least 90%; tasks found at least 80% |
| Matching | status agrees with the key at least 75%; has evidence or none agrees at least 90%; after the check every met or partly cites a valid line, in all pairs |
| Verdict | same level as the key at least 80% (10 of 12); beats always answering the most common key level; within one level in every pair; never one with fewer than 3 judged |
| Budget | at most 15,000 tokens and 90 seconds in a pair |

A run with a failed or never-asked call is **Incomplete** and is not scored; it cannot be named.

## 4. The decision, fixed now (the stopping rule)
1. Name the **cheapest model that meets every bar.** "Cheapest" is the money the run spent on that model (a tie: the one listed first).
2. If none meets every bar, **among the models that reach at least 70% status agreement AND have every verdict within one level, name the one with the highest status agreement** (the reviewer's reading, confirmed 2026-12-07; a tie goes to the cheaper). Its gaps are shown in the app and the case study.
3. If no model reaches that (none has both 70% and every verdict within one level), **no model is named.** The next round redesigns matching, and no more runs of this kind are made.

The code is `decide()` in `lib/v2/day0c.ts`, tested in `tests/v2/day0c.test.ts` (X1 to X7).

## 5. Money
- The dry run prints the estimate in dollars before any call: **likely $0.77, at most $1.39** for the four models (Qwen $0; gpt-oss-120b $0.06 / $0.10; Haiku $0.03 / $0.06; Sonnet $0.68 / $1.23). "Likely" counts half of each output limit; "at most" counts every call writing its whole limit with no repair. The input is estimated from the prompts at 3 characters a token.
- **Prices** (dollars per million tokens, input / output), **as read by the reviewer on 2026-12-07; prices may change:** gpt-oss-120b 0.33 / 0.71 (Groq's endpoint); Haiku 5.5 0.10 / 0.50; Sonnet 5.5 2 / 10; Qwen through Groq's free tier 0 / 0.
- **Hard cap $3 across all models,** asked at each call's worst case before the call: what is spent, plus twice (input estimate and output limit, at the model's prices; twice for the repair call), must stay at or under $3. The cost of a call is its real input and output tokens at the prices above.
- **A 402 from OpenRouter** (credits or the key's limit) stops the run cleanly. The results file starts with "Stopped: OpenRouter credits.", every answer so far is saved, the refused call is not saved (the same command asks it again), and nothing is scored from a half run.

## 6. OpenRouter's privacy option
Every request to OpenRouter carries `provider: { zdr: true, data_collection: "deny" }`, added by a fetch wrapper that has no way to leave it out (`scripts/v2/openrouter.ts`, scripts only: the privacy inventory forbids an external address or a fetch in `lib/` and `app/`; the repair call too). A request that no ZDR endpoint can serve **fails and is never asked again without the option.** The key is `OPENROUTER_API_KEY`, read only by the process. Quotes, read on 2026-12-07 from https://openrouter.ai/docs/guides/routing/provider-selection (fetched by a helper that returned them verbatim):
- "You can customize how your requests are routed using the `provider` object in the request body"
- `zdr`: "Restrict routing to only ZDR (Zero Data Retention) endpoints." and "When `zdr` is set to `true`, the request will only be routed to ZDR endpoints."
- `data_collection` `deny`: "use only providers which do not collect user data"
- "The per-request `zdr` parameter operates as an "OR" with your account-wide and guardrail ZDR settings" and "The request-level parameter can only ensure ZDR is enabled, not override account-wide or guardrail enforcement."
- **Not on that page:** the status or message of a request that no ZDR endpoint can serve. The page says nothing about it, so the code treats any failure alike (one failed call, saved, never repeated without the option).

## 7. The command
```
npm run v2:day0c -- --dry
V2_DAY0C_GO=yes EXPECT_INSTRUCTIONS_HASH=005a88c15d npm run v2:day0c
npm run v2:day0c -- --decide          (after the results file is committed; no call)
```
The dry run prints the plan, the cost estimate and the hash, and makes no call, reads no settings file and makes no network request. A real run needs both keys in the process's settings (`GROQ_API_KEY` for Qwen, `OPENROUTER_API_KEY` for the rest). `scripts/v2/day0c.ts` is on CLAUDE.md's list of scripts that may wait after a 429, and `V2_DAY0C_GO=` is on the deny list of `.claude/settings.json`.

## 8. What was not verified (read before the run)
- **Model ids and prices on OpenRouter.** The fetch of `https://openrouter.ai/api/v1/models` on 2026-12-07 returned 10 entries with no pricing field, no Qwen, no gpt-oss-120b, and ids written like `anthropic/claude-haiku-5.5[1m]` (a suffix) and `anthropic/openai/...`: it does not look like OpenRouter's usual catalogue, and I did not trust it. So the ids `anthropic/claude-haiku-5.5` and `anthropic/claude-sonnet-5.5`, `openai/gpt-oss-120b`, and the prices, are the reviewer's, **not checked by me.** If a model id is wrong, its first call fails (not scored, no money spent); the ids are in `lib/v2/day0c.ts`.
- **gpt-oss-120b's reasoning effort.** Day 0B ran it at "low" through Groq. Through OpenRouter the request carries `reasoning: { effort: "low" }` (OpenRouter's own field, from my memory, not from the page read for this round). If OpenRouter ignores it, the model runs at its default.
- **Structured output.** The call asks for a JSON schema in strict mode, as before. Whether each OpenRouter model honours it was not tested (no call). A shape error gets the one repair try, as before; a model that cannot do it fails its calls and is not scored.
- **The ZDR failure status** (section 6).
- **Checked by the reviewer on OpenRouter's own pages on 2026-12-07:** the ids and prices of `anthropic/claude-haiku-5.5` ($0.10 / $0.50), `anthropic/claude-sonnet-5.5` ($2 / $10) and `openai/gpt-oss-120b` ($0.33 / $0.71). The first bullet of this section is therefore settled for those three; Qwen goes through Groq (the reviewer accepted it). The reasoning-effort setting and structured output stay as written: a wrong setting fails its first call at no cost (accepted).

## 9. The test set is Germany-heavy
6 of the 12 ads are in German, because they come from the owner's own search. Day 0C keeps the set fixed, so the runs stay comparable. **The next test set, after the decision, has at least half its ads from outside Germany (US, UK and India first) and at least one CV that is not the owner's** (DECISIONS, 2026-12-07).

## 10. What Day 0C replaces
gpt-oss-120b's Day 0B finish on Groq and its own MATCH-1 (CR-48's commands) are no longer needed. CV-2 stays for after the decision.
