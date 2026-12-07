# SET-2: the next test set (CR-52), written before any ad is chosen

Written 2026-12-07 by Claude Code for the reviewer's round CR-52 (docs/rounds/CR-52.md part E). **No AI call has been made for it.** The owner types the one real run. The ads are chosen after this plan, by the owner and the reviewer; nothing of an ad, a key or a CV is written here.

## 1. The question
With code deciding the logistics rows (docs/DECISIONS.md, CR-52; `lib/v2/logisticsRule.ts`), **does model B (Claude Sonnet 5.5) read ads and match CVs well enough, on a set that is not Germany-heavy and has CVs that are not the owner's?** Day 0C's set was 6 of 12 ads in German, one real CV. SET-2 fixes both.

## 2. The set (the code refuses a real run unless the set is as written here: `setProblems` in `lib/v2/set2.ts`)
- **Ads: 12 or more.** At least **6 from outside Germany**, and **at least 2 each from the US, the UK and India**. A mix of kinds (at least 3 different `kind` words in the ad keys). **Some with real logistics:** at least 4 ads with a must-have logistics requirement in their key (a place, hours, a start date, a duration, a contract, a permit).
- **CVs: three.**
  - **The owner's CV** (a local file; it never enters the repository).
  - **Two invented CVs, written by the reviewer:** one that **states a place and availability** (role `states`), one that **does not** (role `silent`). They describe no real person.
- **Pairs (the reviewer's answer, CR-53):** 24: every ad with the owner's CV, and with one invented CV, alternating between the two (`alternatingPairs` in `lib/v2/set2.ts`; the local draft has 14 ads and 28 pairs, the reviewer drops two spares and their four pairs). At least 12 are needed; every ad and every CV is in at least one pair. **The cost grows with the pairs, not with the ads: the dry run prints it.**
- **Where it lives (all local, git ignores all of it):** the ads in `fixtures/real-ads/s2-NN.txt`; the set file `fixtures/answer-keys/v2-set2/set.json` (the ads with their country as an ISO code, the CVs with their file and role, the pairs); the keys in `fixtures/answer-keys/v2-set2/ads/` and `.../pairs/`; the raw answers in `local-data/v2-set2/B/`.

## 3. The keys (written by the reviewer, before any model answer is seen)
- **Before any call:** every ad key and every pair key must exist, parse and be filled in. A pair key still holding `TODO` does not parse, and a real run stops before the first call. No model answer of SET-2 exists before the keys do (the first real run is the first answer).
- **The rules the keys follow:** the can't-tell rule of docs/v2/KEYS-AMENDMENT.md (a skill, tool, degree, language or experience is never "can't tell"); the partly-against-missing rule of KEYS-AMENDMENT (CR-50), as the reviewer decides it after reading the 13 rows (local file); **for a logistics row the key's status is what the logistics rule gives** from the CV's place and stated availability (met, partly for the same country, missing, can't tell when the CV is silent). The old keys (Day 0C's) are not changed.
- Language of the keys: `en` or `de`, as the ad key format has it.

## 4. The run
- **One model: B, Claude Sonnet 5.5** through OpenRouter (zero data retention and no data collection in every request, as Day 0C). The code is model-agnostic; the model is the script's setting.
- **The prompts (CR-53 moved them):** `lib/v2/promptsF.ts`, **hash 8e039e2f62** (CR-54 B moved it from 003c32d556; CR-52's `promptsE.ts`, 6d8412d24b, is kept and not used). CR-53 changed only the matching text: the reviewer's one rule for partly against missing by type (docs/v2/KEYS-AMENDMENT.md, last section), and a quality is "can't tell" by code. CR-54 B made two more changes to the matching text, before SET-2 ran: the rule "A skill listed in a skills line is shown by that line" is removed, and the built-in example now shows experience at a smaller scale as partly instead of a French level. The CV and ad texts are CR-52's. CR-52's text was: Day 0's CV text, Day 0B's ad and matching texts with these added: the CV reading gives the place (city, region, country as an ISO code), stated availability (hours, start, duration, contract, other facts) and stated permits, each with its lines; the ad reading gives, for each logistics requirement, its kinds and the facts to compare (places with ISO country codes, hours, duration in weeks, start, contract, permit country); the matching prompt tells the model that logistics rows are decided by code, and does not show them. New text, DRAFT until the owner approves it (docs/v2/DRAFT-SENTENCES.md).
- **After the model:** the id read, the can't-tell rule, the language rule and the logistics rule, from the facts of the model's own two readings (a logistics row with no facts is "can't tell").
- **The bars: Day 0C's, unchanged** (docs/v2/DAY0C-PLAN.md section 3): ad reading found at least 90%, invented at most 2%, must or nice right at least 90%, tasks found at least 80%; matching status agrees at least 75%, evidence agrees at least 90%, every met or partly cites a valid line; verdict same level at least 80%, beats the always-answer, within one level in every pair, never one with fewer than 3 judged; budget at most 15,000 tokens and 90 seconds in a pair. A run with a failed or never-asked call is Incomplete and is not scored.
- **Money: a hard cap of $3** for the run, asked at each call's worst case before the call (twice its input and output at B's prices, for the repair). B's prices: $2 and $10 per million tokens, in and out (as read by the reviewer on 2026-12-07; they may change). From Day 0C's averages a pair costs about $0.05 and a CV reading $0.016, so 24 pairs are about $0.9 and 36 pairs about $1.2 (before the new fields, which add a little); the dry run prints the real estimate. A 402 from OpenRouter stops the run cleanly.
- **One run, typed by the owner.** Run again only for a fault in our code. **No call is asked again by the script:** after a 429 the call is saved as failed, and the owner types the same command again, which asks only what is missing or failed (CLAUDE.md). A daily limit stops the run cleanly.

## 5. The commands
```
npm run v2:set2:add-ad -- --id s2-01 --file /path/to/the-ad.txt      adds an ad to the ignored ads folder; refuses a path git would track
npm run v2:set2:key -- --ad s2-01 [--lang en --kind senior]          writes an empty ad key, for the reviewer to fill in
npm run v2:set2:key -- --pair S01 --cv owner --ad s2-01              writes an empty pair key (one `rN TODO` row for each requirement)
npm run v2:set2:key -- --all-pairs                                   (CR-53) writes the empty pair key of every pair of set.json whose ad key is filled in; never overwrites; names the ads still waiting
npm run v2:set2 -- --dry                                             the set, the plan, the cost estimate, the hash; no call, no settings file read, no network
V2_SET2_GO=yes EXPECT_INSTRUCTIONS_HASH=8e039e2f62 npm run v2:set2   the real run, typed by the OWNER (V2_SET2_GO= is on the deny list of .claude/settings.json); the hash is the one the dry run prints (CR-54 B moved it from 003c32d556)
npm run v2:set2 -- --score                                           scores the saved answers again and writes docs/v2/SET-2-RESULTS.md; no call
```
**The owner's steps, one at a time (CR-54 D). Nothing here is run by Claude Code.**
1. *After the reviewer has written the 12 ad keys and the 24 pair keys* (and has dropped s2-05 and one more ad from `set.json`, CR-54 A): `npm run v2:set2 -- --dry`. It prints the set, the cost estimate at model B's prices ($2 and $10 a million tokens) and the hash. Check that the hash it prints is **8e039e2f62**. It makes no call and reads no settings file. Until the keys exist it prints the hash and says what is missing (today: every ad key is empty, no pair key exists).
2. Read the plan and the estimate. If they are right, and only then: `V2_SET2_GO=yes EXPECT_INSTRUCTIONS_HASH=8e039e2f62 npm run v2:set2`. This is the one real run: 12 ads, 3 CVs, 24 pairs, one model, OpenRouter with zero data retention, a hard cap of $3. It saves every answer, never asks a stopped call again by itself, and writes `docs/v2/SET-2-RESULTS.md`.
3. If it stops (a daily limit, a refused call, the credits): read the message, then type the same command again; it asks only what is missing or failed.
4. `npm run v2:set2 -- --score` scores the saved answers again, with no call.
5. Only after SET-2 has passed (every bar of Day 0C met): the go-live round. It sets `V2_ENABLED=true` in Vercel and changes the /privacy page, `lib/privacy/messages.ts` and `lib/privacy/facts.ts` in the same commit (CR-54 report, "The owner's steps").

The set file, with invented values:
```
{ "ads": [ { "id": "s2-01", "country": "US" }, ... ],
  "cvs": [ { "id": "owner", "file": "fixtures/private-cvs/owner-test.txt", "role": "owner" },
           { "id": "cv-a", "file": "fixtures/private-cvs/set2-a.txt", "role": "states" },
           { "id": "cv-b", "file": "fixtures/private-cvs/set2-b.txt", "role": "silent" } ],
  "pairs": [ { "id": "S01", "cv": "owner", "ad": "s2-01" }, ... ] }
```
Until the set file exists, `npm run v2:set2 -- --dry` prints the hash, the model and the cap and says what is missing. The results file names rows by pair and requirement id only; no word of an ad or a CV is copied into it.

## 6. What is not verified (read before the run)
- **No model has answered the new fields yet.** Whether B gives ISO country codes, weeks, `asap` and the other values as the prompt asks, and whether OpenRouter's strict mode accepts the new numbers and enums, is only known after the first call. A shape error gets the one repair try of `lib/v2/callModel.ts`, as before.
- **The rule's limits, by design:** "inside the area the ad names" needs the ad reading to say `nearby` or to name a region and the CV reading to give the same region; otherwise a city in the same country is "partly". A start date with no year, or an ad that starts at once against a dated CV, is "can't tell" (the rule has no clock). "Full-time" with no number gives no hours, so the row is "can't tell". Overlapping but not covering hours are "can't tell". A requirement with several kinds and no place among them is "met" only when every part is met (the reviewer's rule is silent on that case; see docs/rounds/CR-52-report.md).
- **The fairness rule is about the rule's code and the prompts.** The CV reading has no field for a nationality, a name or a birthplace, and the prompt says none of them is a permit; whether B follows that is measured only by what it lists as a permit (the keys say which CVs state one).
- **Real ads and the owner's real CV go to OpenRouter, with the zero-data-retention option,** as in Day 0C (the owner's decision). The invented CVs and nothing of the app change: no privacy page, no `lib/privacy` file and no page of the app is touched.
