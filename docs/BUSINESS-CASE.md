# Career Co-pilot: business case

DRAFT for the owner, 2026-12-05. Career Co-pilot is a portfolio project: nothing is for sale.

## 1. Who buys (assumed)

Job seekers who apply to many roles and want each application to fit, for example graduates and international students in Germany. An assumption: no user interviews were held.

## 2. What they do today, and why it hurts (assumed)

- They send one general CV everywhere, or rewrite it by hand for each ad, which takes long.
- They paste the CV and the ad into a chat window. The answer changes from try to try and can invent experience.
- They track applications from memory or a spreadsheet, and miss steps.
- Applying in a second language, they are unsure what an ad really asks for.

## 3. The offer

**Free,** as /plans lists it: a fit report with your CV line as proof; what to learn across your saved ads; CV bullets for an ad; the Interview pack.

**Complete bundle, €9 per ad (planned, nothing built):** a CV tailored to the ad; a cover letter in English or German; a short brief on the company; a mock interview; a hiring manager finder (likely hiring managers at the company, and a work email where a data provider has one); an application workflow (reminders, and follow-up emails drafted for you to send).

## 4. Competitors

Prices as the reviewer saw them on 2026-12-05.

| Product | Price | Source |
|---|---|---|
| Jobscan Premium | $49.95 a month, or $89.95 a quarter | Teal's comparison page, 13 January 2026, a competitor's page: https://tealhq.com/post/teal-vs-jobscan |
| Teal+ | $9 a week; Teal's free plan includes a job tracker | the same page |
| Huntr | Basic free (up to 100 jobs); Pro $40 a month, $90 a quarter or $160 for six months | https://help.huntr.co/en/articles/10714568-plan-types-and-pricing, 1 May 2026 |

**Why per ad and not a subscription:** people apply in bursts, pay only for an ad they care about, and have nothing to cancel. **This is a bet, not a finding.** It may earn less from a heavy applier. A job tracker is free elsewhere, so nobody would pay for the board.

## 5. What one ad costs in AI calls

Model openai/gpt-oss-120b on Groq: $0.33 per million input tokens and $0.71 per million output tokens since 1 December 2026 (source: https://pricingsaas.com/news/article/groq-raised-gpt-oss-120b-and-20b-token-prices, as in Pipefinch's business case). Today the project runs on the free tier.

Cost of a call = tokens in × 0.33 / 1,000,000 + tokens out × 0.71 / 1,000,000.

| Call | Tokens on record in this repository | Average per call, in / out | Cost |
|---|---|---|---|
| Reading the ad | 27,567 in, 20,694 out, 11 calls, 2026-11-15 (docs/PLAN-3.3.md) | 2,506 / 1,881 | $0.00216 |
| The check | 20,860 in, 12,434 out, 10 calls, 2026-12-04 (docs/PLAN-EVERY-CV.md, AM39) | 2,086 / 1,243 | $0.00157 |
| CV bullets | 18,544 in, 17,396 out, 17 calls, 2026-11-24 (docs/PLAN-8.3.md 0.35) | 1,091 / 1,023 | $0.00109 |
| Interview pack | 11,647 in, 10,750 out, 8 calls, 2026-12-05 (docs/PLAN-INTERVIEW-PACK.md section 15) | 1,456 / 1,344 | $0.00143 |
| **One ad, all four** | | **7,139 / 5,491** | **7,139 × 0.33 / 1,000,000 + 5,491 × 0.71 / 1,000,000 = about $0.0063** |

What these numbers do not cover:

- They come from test material; long texts cost more. Ad reading was measured before its settings were fixed.
- The read, the check and the bullets may be tried up to three times. If every try were charged, one ad would cost up to about $0.016.
- **Reading the CV is not on record as input and output.** It happens once per person, not per ad. Only a total is recorded: 7,110 tokens in 5 calls on small invented CVs, so at most about $0.001 a call. A long CV is read in parts; that cost is not on record.

**The bundle's items are not built, so their cost is unknown.** For the hiring manager finder, one email lookup costs about $0.0245 (Hunter Starter, $49 for 2,000 credits, hunter.io/pricing, seen 2026-12-05): about four times the AI calls of one ad, for each person looked up. **Payment fees: not checked,** nor taxes, nor whether the free hosting and AI tiers may be used to sell.

## 6. Risks

- **Other people's personal data.** The hiring manager finder would handle names and work emails of people who never used the product. GDPR applies, including the duty to inform a person whose data did not come from them (Article 14). **Not checked by a lawyer.**
- **Provider prices and terms change,** for the AI service and for any email data provider.
- **AI quality.** The Interview pack passed its test with 6 of 8, exactly the bar; many answer points only repeat the CV line, and some advice adds a promise or praise the CV does not show. Reading job ads missed its target (75 and 76 of 100 must-haves found, against 94).
- **Demand is unproven,** and free tools do parts of this.

## 7. What would show it works (proposals, not results)

The product has no analytics; measure by talking to people.

1. **The buyer exists (proposal):** of 10 interviewed graduates or international students looking for work in Germany, at least 6 sent 10 or more applications in the last month and name fitting each one as a main pain.
2. **It changes an application (proposal):** of 10 people who try it on their own CV and a real ad, at least 7 reach a fit report without help within 10 minutes, and at least 5 change something in that application because of it.
3. **Someone would pay (proposal):** of the same 10, at least 3 say they would pay €9 for one named ad after seeing the bundle. A spoken yes is weak evidence.
