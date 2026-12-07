# Options to redesign matching (CR-51, part C)

Written by Claude Code for the reviewer, 2026-12-07. **Nothing is built and no AI call is made.** Every number comes from docs/v2/MATCH-2-ANALYSIS.md (sections are named as 2, 4, 6a and so on) and is read from the saved Day 0C answers of B (Claude Sonnet 5.5) and D (gpt-oss-120b). Ad reading stays as B's (CR-51, DECISIONS); this is about matching only. Rows are named by pair and requirement id; no word of an ad, a CV or a key is quoted.

**What B's 41 wrong rows are made of** (analysis, "Counts by cause"): "key?" 13 (31.7%: the model says evidence where the key says missing or can't tell; 6 of them are qualities), logistics answered "can't tell" 10 (24.4%), partly against missing 9 (22.0%), met against partly 7 (17.1%), a refused citation 2 (4.9%). All four of B's wrong verdicts (P02, P07, P10, P11) are moved back to the key's level by one logistics row each (section 2).

**Prices** are those of docs/v2/DAY0C-PLAN (dollars per million tokens, input / output: B 2 / 10, D 0.33 / 0.71). What a pair costs today: **B $0.0465** (ad reading 3,026 in / 1,632 out, matching 3,023 in / 1,807 out), **D $0.0027** (analysis 6c). Costs of the options below are estimates from those averages and are marked so; the real numbers exist only after a run.

## Option 1. Code decides more: the model only finds lines

**What the model does:** for each requirement, lists the CV lines that bear on it, each with a quote (and, if wanted, one label per line: direct or related). It gives no status and no reason. **What our code does:** checks every quote against its line (the check already exists), then turns lines into a status by rules: no valid line is missing, a quality is can't tell, and met or partly is decided from the lines and their labels.

**B's causes it would remove:**
- Refused citations, 2: already caught by the check; they stay a non-issue.
- Partly against missing, 9, only if the finder finds the lines: B cited a line for 85.7% of the 98 key rows with evidence and hit one of the key's lines in 72.4% (71 of 98) (6a), so more than a quarter of the evidence would still be missed.
- Met against partly, 7, and the 75 right ones: **this is the weak point.** B's own met or partly agrees with the key in 89.3% of the 84 rows where it cited a line; the plain code rules tried on those same rows (met when at least 1, 2 or 3 lines are cited) agree in 39.3%, 40.5% and 59.5% (6b). A rule would have to beat 89% to help, and no rule is known.
- Logistics, 10: removed only if the finder is told to look for the CV's facts, which is a new prompt, not a property of this option.
- "Key?", 13: not touched (code turns the same lines into "partly").

**Cost of one pair (estimate):** matching input stays about 3,000 tokens; output is lines and quotes only, guessed at 60% to 100% of today's 1,807. B: about $0.040 to $0.047; D: about $0.0024 to $0.0027.

**Main risk:** the judgement "met or partly" moves from a model that does it at 89% to a code rule that has to be invented; on the saved answers every simple rule tried is far worse.

**Test first on the saved answers, without a call:** done in part (6a, 6b). Result: the finder half is plausible (72.4% line hits, and D's 41.0% shows how much the model matters); the code-rule half fails on every simple rule. What cannot be tested without a call is a real finder prompt.

## Option 2. Smaller tasks: one requirement, or one small group, at a time

**What the model does:** for a group of requirements of one kind (for example tools and skills; experience; education and languages; logistics; qualities; or one requirement alone), says met, partly, missing or can't tell, with line and quote, as now. Each group has its own short instruction, so the logistics instruction need not say "can't tell for what the CV does not state". **What our code does:** the same check, the id read, the language rule and the verdict as now; it also sends only the CV lines and the requirements of the group.

**B's causes it could remove:** logistics 10 (its own instruction, the one change that matters most), and perhaps part of partly against missing 9 and met against partly 7, since each call has fewer things to hold. **Nothing is shown about this**: B already reads about 15 requirements per call and gets 76.8%; there is no sign in the saved answers that the number of requirements per call is the cause (I did not check whether agreement falls as the rows in a pair grow; that is a gap). "Key?" 13 stays.

**Cost of one pair (estimate; the CV lines go in again in every call, about 3,000 input tokens each as measured for today's one call, probably less):**
- three groups: about 9,000 input, 1,800 output: B about $0.036 for the matching, **about $0.058 a pair**; D about $0.0043, about $0.0056 a pair.
- one requirement per call (about 15 calls): about 45,000 input: B about $0.108 for the matching, **about $0.13 a pair**; D about $0.016, about $0.019 a pair.
- more calls also means more waiting (B took 6 to 16 seconds per matching call) and more chances of one failed call per pair.

**Main risk:** the cost and the time grow with the number of calls, and nothing in the saved answers says the split helps; the 13 "key?" rows and the generous "partly" would be the same questions asked in smaller pieces.

**Test first without a call:** not possible; the answers do not exist. The cheapest honest test is a run for 2 pairs with the owner's go (about 2 × $0.06 for B); not proposed here.

## Option 3. Code takes the types that are facts; the model keeps the rest

**What the model does:** matches only the requirements that need reading: experience, qualities, and what the code cannot compare. **What our code does:** decides the types that are comparisons of facts. The language rule (CR-50) is already one. Logistics would be the next: the ad reading already marks each logistics requirement (hours a week, duration, start date, place, contract, work permit, working language, as the ad prompt lists them) and the CV reading already has a `location` field; code compares them and answers missing, partly, met, or can't tell where the CV is silent. Tools and education could follow, with the confirmed skills list and the degree level.

**B's causes it would remove:** logistics 10 of 41 (24.4%) and, with them, the cause of all four wrong verdicts. Arithmetic on the saved answers (analysis section 4, post hoc): **if the logistics rows matched the key, B's verdicts would be at the key's level in 12 of 12 pairs (now 8), within one level 12 of 12 (now 10), status agreement 82.5% (146 of 177, now 76.8%), has evidence or none agrees 86.4% (153 of 177, now 83.6%).** D under the same arithmetic would go from 9 to 11 of 12 and from 60.1% to 64.7%. It does not touch "key?" 13, partly against missing 9 or met against partly 7.

**Cost of one pair:** unchanged for the model (B $0.0465, D $0.0027); the code is free. If the CV reading gets more fact fields, it costs a little more once per CV.

**Main risk:** the arithmetic is an upper bound; it assumes code gets every logistics row as the key does. Today the CV reading has no field for hours, start date or work permit, and the key gives missing on 5 of the 10 rows and can't tell on 2 others (P08 r9, P12 r3, kept as "availability the CV does not state" in docs/v2/KEYS-AMENDMENT.md). **The reviewer must write the rule first**: for each kind of logistics, which status it takes when the CV is silent. Without that rule, code would repeat the model's "can't tell".

**Test first without a call:** partly done (section 4 gives the ceiling). A second test needs no call either: write the rule, apply it to the saved CV readings' `location` and the key's 13 logistics rows, and count agreement before anything is built. Not done here, since the rule is the reviewer's to write.

## Which I would choose

**Option 3, built first, because the saved answers say where B fails and it is the one cause that is the same in all four wrong verdicts and that the model did not choose** (B followed the instruction "can't tell for what the CV does not state"; the fault is in our rule). It costs the model nothing, and it can be tested on the saved answers before it is built. Then Option 2, for the experience and the "key?" rows, **only for the types the model still judges, and only after the reviewer reads the 13 "key?" rows in the local files** (as in CR-50): if most of them are the key's mistake, the evidence bar can be met (it needs 160 of 177; B has 148, 153 with logistics right, and 13 rows are in question). Option 1 I would not choose: B's met-or-partly judgement is the thing the model does well (89.3%), and no code rule tried comes near it.

I would also keep B for the model: D's partly-against-missing is 34 of its 61 wrong rows (analysis, model D), which no option here fixes. B costs about 17 times as much per pair ($0.0465 against $0.0027); that is a real price and a decision for the owner.

## The next test set

The set that decides the redesign (DECISIONS 2026-12-07): **at least half its ads from outside Germany (US, UK and India first), and at least one CV that is not the owner's.**

**What it needs from the owner** (the reviewer decides the numbers; mine are a suggestion):
1. **Ads: 12 or more**, at least 6 from outside Germany: at least 2 each from the US, the UK and India; the rest may be German. A mix of kinds as before (junior product, senior, analyst, developer, sales) and some with real logistics (hours, start date, place, work permit), because that is where B fails. Saved as local text files, not committed (CLAUDE.md rule 8).
2. **CVs: at least 1 that is not the owner's** (a real person who agrees, or an invented one; invented ones may be committed, real ones stay local). One CV with a place and an availability stated, one without, so the logistics rule is tested both ways. Never a CV text in a file or a message to me.
3. **Keys: one per ad and one per pair,** written **before any model answer is seen** and by someone who has not seen one (CR-50 changed three key rows after Qwen's answers; that must not happen again). For logistics the key follows the reviewer's written rule (above).
4. **The 13 "key?" rows of B** read once by the reviewer (listed by pair and requirement id in analysis, model B, "The 13 rows marked key?"; the words are in the local files), so that the new keys use one rule for "partly" and "missing".
5. **The words of the bars fixed before the run** (as in DAY0C-PLAN), and the model named: B, unless the owner decides the price.

Not asked of the owner here: any AI call, any command. The reviewer and the owner choose an option next.
