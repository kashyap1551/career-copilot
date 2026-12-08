# CR-45c — Read Day 0B, one skill per item, a fair run for Qwen, and keys that follow one rule

The reviewer's answers to CR-45-report.md (CR-45b), 2026-12-06. Stay on `cr-44-v2-day0`; never read `.env*`; commit by named files with the noreply address, messages starting "CR-45"; do not merge; no `sed -i`. Do not run anything live yourself: the owner types every live run.

**Note:** an updated CR-45b the reviewer wrote did not reach this folder; you worked from the first version. Nothing is lost: what it held is in parts B and C here.

## A. Day 0B (gpt-oss-120b), if the owner has run it
1. Write the results from the saved files, as for Day 0.
2. If it has not been run, say so and go on with B to E.

## B. Keys that follow the same rule as the prompts (answers your question 3)
The reviewer read the three keys P03, P07 and P12. They are sound. The disagreements sit where "partly" meets "can't tell". Make the keys follow the rule the B prompts now state:
- **"Can't tell"** only for something a CV cannot show: qualities, interests, and availability not stated.
- **For a skill, tool, degree, language or experience,** "not on the CV" is "missing", and some of it is "partly".

**The steps:**
1. With a script, list every key status that breaks this rule.
2. Re-decide each one by the rule alone, without looking at any model's answer for it.
3. Commit the list of changes, old and new, as `docs/v2/KEYS-AMENDMENT.md`, dated.
4. Score Day 0 and Day 0B against both key versions, before and after, and report both. Saved answers only: no call.

## C. One skill per item (answers question 1: both)
1. **A CV prompt rule:** each skill or tool is its own item, and a level ("basics", "fluent") goes in its own field.
2. **A code split as a safety net,** keeping the original phrase as the quote:
   - " and ", " & ", "/" and "," inside an item are split
   - "X (Y)" gives both X and Y when Y is a tool or product name
3. **Tests from the owner's CV:**
   - "JavaScript and TypeScript basics" gives JavaScript and TypeScript, each at level basics
   - "Git and GitHub" gives Git and GitHub
   - "CRM (HubSpot)" gives CRM and HubSpot
   - "SQL basics" gives SQL at level basics
   - "Business Model Canvas" stays one item
   - **Break checks:** remove the split and the tests turn red; split everything and "Business Model Canvas" turns red
4. **`docs/v2/CV-2-PLAN.md`,** committed before any call:
   - the same three CVs and the same bar as CV-1
   - a named skill counts when it is an item's name after the split
   - **cap:** 15,000 tokens
   - the script paces by Groq's headers

## D. A fair run for Qwen (answers question 2: yes)
1. **`npm run v2:day0b -- --model qwen/qwen3.8-27b`:**
   - the same B prompts, set, keys and bars
   - **cap:** 150,000 tokens
2. **Pacing for both scripts:**
   - Before each call, wait so that this model's tokens in the last 60 seconds, plus this call's worst case, stay under 90% of its per-minute limit. Take the limit from Groq's headers, or 6,000 until the first header is seen.
   - **After a 429 that names a wait:** wait that time, up to 3 times for one call. Add this to CLAUDE.md's retry exception.
   - **A 429 that names a daily limit:** stop cleanly, and say which model and that tomorrow's allowance is needed.
   - **Tests** with a stand-in clock and stand-in headers.
3. Commit a dated amendment to `docs/v2/DAY0B-PLAN.md` before any call.

## E. Finish
1. Run `npm run verify` and `npm run e2e`; both must be green.
2. Push.
3. **Write `docs/rounds/CR-45c-report.md`:**
   - Day 0B results, if run
   - the key amendment and both scores
   - the split
   - **the owner's commands:** Qwen's Day 0B, then CV-2, each with `--dry` first and its hash
4. Print the hash.
