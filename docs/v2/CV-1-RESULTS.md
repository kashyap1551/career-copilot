# CV-1 results (CR-45)

Written by `scripts/v2/cv1.ts` from the saved readings. Counts and the named skills only; no other CV words.

Tokens used: 3738 of 15000.

| Check | Met | Detail |
|---|---|---|
| The 8 named skills are among the skills | NO | missing: JavaScript, TypeScript, SQL, Git, GitHub, HubSpot |
| None of the 4 noise items is a skill | yes | none |
| Languages are filled | yes | 5 |
| The place is filled | yes | filled |
| Every item has its words in its lines | yes | 44 items |
| The two invented CVs read without a refusal | NO | analyst: refused; dev: refused |

Every check met: **no**.

| CV | Tokens | Seconds | Repaired | Skills | Could not confirm |
|---|---|---|---|---|---|
| owner | 3738 | 4.5 |  | 26 | 0 |
| analyst | 0 | 0 |  | 0 | 0 |
| dev | 0 | 0 |  | 0 | 0 |

---

## Notes written after the run (CR-45b, from the saved files; the table above is the script's, unchanged)

The bar of docs/v2/CV-1-PLAN.md was **not met**, for two reasons. The bar is not changed to fit.
1. **The 8 named skills: 2 of 8 as exact names.** The model gave 26 skills, none refused (0 "couldn't confirm"), but six of the eight came as longer items: "JavaScript and TypeScript basics", "SQL basics", "Git and GitHub", "CRM (HubSpot)". The words are all there and all in their lines. If a skill whose text holds the named skill as a whole word counted, all 8 would be found; the plan asked for the names, so the strict result stands. Fix proposed in docs/v2/DAY0B-PLAN.md (fix 2).
2. **The two invented CVs were refused with 429.** The run started at once after Day 0, and its three calls were made within about 4 seconds; the owner's CV was answered, the other two were refused by the service. That is a fault in our script (it did not wait for Groq's rate-limit headers), now fixed (test K7: the next call waits for the missing part of the minute). It is not a finding about the model. The three runs of the plan were therefore not fully run; a second CV-1, typed by the owner, is needed after the CV naming rule is decided.
What did pass: **no noise item is a skill** (Pick and pack, Medium, Hashnode, CSV export), languages are filled (5), the place is filled, and every one of the 44 items has its words in its lines. Tokens: 3,738 of 15,000; the owner's CV took 4.5 seconds.
