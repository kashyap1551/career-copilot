# CR-52 report: code decides logistics, the 13 "key?" rows, the frame of SET-2 (no AI call)

**State.** Branch `cr-44-v2-day0`, commits 161b7bf (A), 96f9ded (B), b1cdd15 (C), 23d0210 (E) and this report; pushed after each part; not merged. `npm run verify` exit 0 each time (last: tsc, lint 0/0, 294 files, 3,858 passed, build). No AI call, no `V2_SET2_GO`.

**A. Records.** Two DECISIONS lines: option 3 first (then option 2 only if SET-2 shows the need), and model B at about $0.0465 a pair. The owner confirms the price in chat.

**B. The rule** (`lib/v2/logisticsRule.ts`, the reviewer's text, code reads facts only). Tests: 109 new in 5 files; each branch has a fixture, including the fairness rule (nationality, birthplace, languages, studied or lived: always "can't tell", and a test reads the rule's file to keep those words out). **Break checks: 13, every one turned tests red and the restore was byte-equal** (permit worked out from where the person lives: 3 fairness tests red; partly to met; a missing part ignored; silent hours read as met; city-name match without a country; the model's status used; logistics shown to the model; a refused call asked again; no cap; no git check; key overwrite; rule off in scoring; partly to missing in the old-rows test). New hash of the three prompts: **6d8412d24b** (Day 0B's 005a88c15d and Day 0's fddb66ae19 unchanged, tested). New reading fields live in `schemasE.ts`; the old schemas are untouched.

**C. The rule on the 13 old rows: 10 agree, 3 differ, as you read it.** Agree (key = rule): P01 r9 missing, P02 r13 missing, P03 r7 partly, P04 r1 partly, P05 r8 partly, P07 r6 partly, P08 r8 partly, P08 r9 can't tell, P12 r3 can't tell, P12 r4 met. Differ: P09 r6 and P10 r7 (key missing, rule can't tell: Exampleville has no country), P11 r9 (key missing, rule partly: same country). Written in DECISIONS; no old key changed. The committed test uses invented stand-ins with the same relations (my first version copied the ad keys' places and was blocked, rightly: rule 8); the real fixtures run in a local script, `local-data/v2-review/logistics-old-rows.ts`.

**D. KEY-ROWS.md exists:** `local-data/v2-review/KEY-ROWS.md` (git-ignored, checked with `git check-ignore`; 13 rows; requirement, group, type, key status, B's status, reason and quote, and each cited CV line in full). Nothing of it is committed.

**E. SET-2.** `docs/v2/SET-2-PLAN.md` (the set, keys before any answer, bars unchanged, B, $3, one run). Commands: `v2:set2:add-ad` (refuses a path git would track; tested), `v2:set2:key` (empty ad key and pair key with `rN TODO`; refuses to overwrite), `v2:set2 -- --dry`, the real run (`V2_SET2_GO=yes EXPECT_INSTRUCTIONS_HASH=6d8412d24b`, now on the deny list), `-- --score`. The code refuses a real run unless the set meets the plan. Estimate from Day 0C's averages: about $0.9 for 24 pairs, $1.2 for 36; the dry run prints the real one once the set file exists.

**Questions for you.**
1. A requirement with several kinds and no place among them (for example hours and start): your rule is silent. I made it "met" only when every part is met, else "can't tell". Right?
2. Hours: met when one range covers the other, missing when they share no hour, "can't tell" when they only overlap. "Full-time" with no number gives no hours, so "can't tell". Right? (A start date with no year, or "at once" against a dated CV, is also "can't tell": the rule has no clock.)
3. "Berlin or nearby" is met only when the CV reading gives the same region; otherwise partly. Acceptable?
4. SET-2 pairs: 24 (each ad with the owner and one invented CV) or the full 36?
5. The CV prompt is Day 0's text plus the new fields, not CV-2's skill-level change. Keep it so?
6. Four reason sentences ("Your CV states this and it fits." and three more) and the new prompt texts are on the DRAFT list for the owner.

**Slips.** One `sed -i.bak ''` with an empty script (no file changed; against the "never sed -i" rule). CLAUDE.md is not edited: the SET-2 script never asks a refused call again, so it needs no exception.
