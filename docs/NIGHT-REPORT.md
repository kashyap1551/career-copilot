# Night report

## Night 2 (round CR-N2, branch step-night-fixes, cut from step-every-cv)

**Changed**
- **The "What to learn" bug was real, and is fixed.** With a kept skill that matched only a later saved ad, the box listed it as a skill to learn, under its internal name (`kept:...`), and showed too few ads as Strong. Now every ad is counted against all its matches (app/roadmap.ts; new tests/roadmapKept.test.ts, 6 tests). Putting the old line back turned 4 of them red; restored.
- **Branch inventory:** docs/BRANCH-INVENTORY.md. Analytics already exists on step-8.2 and the roadmap report on step-8.1. The AI-written sentences of 8.1 do not exist yet. Five other branches hold nothing new.
- PLAN-8.1 and PLAN-8.2 now reuse that work instead of rebuilding it.

**Test counts** (after the fix): tsc OK; lint 0 errors, the same 3 warnings; 177 test files, 2,429 passed, 2 skipped; build OK; 154 browser tests passed.

**Left for you**
- Say whether step-night-fixes goes into step-every-cv. Nothing is pushed or merged.
- Agree the order in BRANCH-INVENTORY: main first, then 7.3, 8.1, 8.2, and 8.3 on its own.
- The bug may come back when the chain is merged, because the chain moved that code. The plans say what to test.
- The inventory used only git log and diff summaries: no file on another branch was read and no merge was tried.
- From night 1, still open: the case study (it does not mention this bug yet), the "D2 answer", the short privacy check, the privacy wording. The plan decisions are now the ones in the revised plans.

## Night 1 (round CR-N). Items 1 and 3 below are settled by Night 2

**Done: five documents in docs/, all DRAFT.** Nothing else changed. Nothing committed, run or tested.

| File | What it is |
|---|---|
| docs/CASE-STUDY.md | The project's story with sources, both counted runs, and the late bar change |
| docs/PLAN-8.2.md | Analytics plan: files, DRAFT words, hand example, tests, browser tests, acceptance list |
| docs/PLAN-8.1.md | Roadmap report plan: code first, AI sentences as an optional second part, approval list |
| docs/MANUAL-CHECK-9.3-SHORT.md | The privacy check in 80 one-action steps (aimed at 15 minutes, not timed; may run longer), plus 5 for the check button |
| docs/NIGHT-REPORT.md | This note |

**Please look at these first**
1. **Likely bug, before any merge into main:** "What to learn" takes the profile from the first ad only (app/roadmap.ts:91). A kept skill that matches a later ad would count as missing and could show as `kept:...`. Found by reading, not run. Test case K1 in PLAN-8.2 would prove it.
2. **Case study:** by the recorded numbers, neither counted run passes the bar as first accepted (nice-to-have rows; strict level comparison). The draft says so plainly.
3. **Earlier work:** the records say analytics and a roadmap report exist on the unmerged 7.3 to 8.3 branches. I could not read them. Their plan files may clash with the two new ones.

**Skipped or limited**
- Search tools (Glob, Grep) were not available and Bash was off, so I found files by following names in the docs and code. I may have missed some.
- I did not add the new DRAFT words to the list in docs/PLAN-EVERY-CV.md; they are listed inside the two plans.
- HANDOFF, DECISIONS and SPRINT are not updated.

**Left for you**
- Read and correct the case study; add your name, screenshots and anything the records do not hold.
- PLAN-8.2: decisions D1 to D5. PLAN-8.1: section 8, starting with the "D2 answer" that DECISIONS mentions and I could not identify.
- Run the short privacy check; then approve the privacy page wording.
- Commit these five files (needs Bash), if you want them kept.
