# CR-100: what one grouping pass costs

One AI pass groups the skills of ALL saved ads (docs/rounds/CR-100.md). It runs when the owner presses "Group the skills" on Market view, once for all ads. Made by `npm run market:group-cost` (no AI call, no network): the real instructions and the real prompt builder, with placeholders of the measured size.

| Saved ads | Skill requirements per ad | Requirements | Tokens in (estimate) | Tokens out (estimate) | Likely cost with Sonnet 5.5 | Most it can cost (whole 8,000-token answer) | Haiku 5.5, for comparison |
|---|---|---|---|---|---|---|---|
| 10 | 5 | 50 | 4,356 | 585 | $0.015 | $0.089 | $0.001 |
| 25 | 5 | 125 | 7,550 | 1,455 | $0.030 | $0.095 | $0.001 |
| 50 | 5 | 250 | 12,900 | 2,905 | $0.055 | $0.106 | $0.003 |
| 10 | 8 | 80 | 5,616 | 933 | $0.021 | $0.091 | $0.001 |
| 25 | 8 | 200 | 10,725 | 2,325 | $0.045 | $0.101 | $0.002 |
| 50 | 8 | 400 | 19,250 | 4,645 | $0.085 | $0.118 | $0.004 |

How to read it:

- A requirement is 96 characters (summary and the ad's words together): the average of Set 2's 61 skill requirements. Rows per ad: 5 is Set 2's average (61 over 11 ads that have any); 8 is a heavier ad, an assumption.
- Tokens are estimated on the careful side (3 characters a token). The answer is estimated at 6 groups for every 10 requirements. The real figures are likely lower; the paid run will give the real ones.
- "Most it can cost" is the whole 8,000-token answer limit used up. A Market view holds at most 30 ads today (MARKET_MAX_ADS), so the 50-ad rows are what it would cost if the limit were raised; the request itself takes up to 600 requirements.
- Every press of the button sends all saved ads again, so ten ads added one by one and grouped each time cost ten passes, not one.
- Model: Claude Sonnet 5.5 ($2 in, $10 out per million tokens). A cheaper model was not shown to be enough: that needs a paid comparison on the same ads, which is not part of this round. Haiku 5.5 would cost about a twentieth (last column) but its quality at this job is not known.
