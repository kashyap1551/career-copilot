# CR-99 report: how it works, drawn (2026-12-15)

No paid call. No merge. Switches stay off. No app file changed, so the browser tests were not run again for this round (they ran green for CR-98, the same app).

## What was done

- README.md, under "How it works": a Mermaid picture, "The same, drawn", with three parts: a check (7 steps), the Market view (4) and interview prep (3).
- Blue boxes are AI steps; green boxes are code checks and counts. The AI steps: reading the CV (two calls), reading the ad, matching, giving skill names, the gap advice, the interview questions. Each is followed by the code that checks it.
- The steps were taken from the code, not from memory: lib/v2/live/pipeline.ts (check), lib/v2/market/gapCheck.ts and count.ts, lib/v2/interview/plan.ts and check.ts.
- It was rendered once in a headless browser (Mermaid installed in a scratch folder, not in the project) and looked at: it draws, readable, three parts side by side. GitHub draws Mermaid itself.
- The README stays under its 120-line limit (about 100 lines). Its style test passes.

## For the owner

- The README words, the intro sentence and the box texts, are DRAFT: docs/WORDS-TO-APPROVE.md, last section.
- The picture says the Market view's skill naming comes "from the ad's words only, never the CV". That is how the code works (requirement lines only are sent).
