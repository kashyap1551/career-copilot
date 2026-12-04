# Night report, round CR-N (2026-12-04)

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
